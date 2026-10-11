import { Router } from 'express';
import { pool } from '@workspace/db';
import { signedIn, managerOnly, sameSiteWrite } from './auth';

const router = Router();
router.use(signedIn, sameSiteWrite);
const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const nullableNumber = (v: unknown) => v === null || number(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 20000;
const labels = (v: unknown) => Array.isArray(v) && v.length <= 500 && v.every(x =>
  object(x) && text(x.id) && text(x.en) && text(x.ar));
function validPhaseMetadata(r: Record<string, any>) {
  const log = (v: unknown) => v === null || (object(v) && nullableNumber(v.start) && nullableNumber(v.end));
  if (r.phaseNotes !== undefined && (!object(r.phaseNotes) || !Object.values(r.phaseNotes).every(text))) return false;
  if (r.editHistory !== undefined && (!object(r.editHistory) || !Object.values(r.editHistory).every(list =>
    Array.isArray(list) && list.length <= 1000 && list.every(e => object(e) && number(e.at) && log(e.before) && log(e.after)
      && text(e.reason) && !!e.reason.trim() && text(e.by))))) return false;
  return true;
}
function valid(v: unknown): v is Record<string, any> {
  if (!object(v) || !text(v.id) || !/^[a-zA-Z0-9_-]{1,100}$/.test(v.id)
    || !number(v.archivedAt) || !number(v.totalMinutes) || !object(v.run) || !object(v.config)) return false;
  const r = v.run, c = v.config;
  return validPhaseMetadata(r) && r.id === v.id && number(r.startAt) && number(r.durationMin) && number(r.target) && number(r.leadMin)
    && nullableNumber(r.endedAt) && nullableNumber(r.readyAt)
    && [null, 'timer', 'override'].includes(r.endedBy)
    && Array.isArray(r.checked) && r.checked.every(text)
    && object(r.stageLogs) && Object.values(r.stageLogs).every(x => object(x) && nullableNumber(x.start) && nullableNumber(x.end))
    && Array.isArray(r.delays) && r.delays.length <= 10000 && r.delays.every(x => object(x) && text(x.id) && text(x.reason) && number(x.minutes))
    && Array.isArray(r.incidents) && r.incidents.length <= 10000 && r.incidents.every(x => object(x) && text(x.id)
      && ['breakage', 'injury', 'power'].includes(x.type) && number(x.at) && nullableNumber(x.durationMin) && nullableNumber(x.resolvedAt))
    && ['plastics', 'food', 'packaging', 'custom'].includes(c.industry) && text(c.customIndustry) && labels(c.stages) && labels(c.checklist)
    && (v.session === null || (object(v.session) && text(v.session.email) && ['admin', 'worker'].includes(v.session.role)));
}

// Shared demonstration archive: immutable snapshots, no update/delete endpoint.
router.post('/reports', async (req, res) => {
  if (!valid(req.body)) { res.status(400).json({ error: 'Invalid report snapshot' }); return; }
  try {
    const notes = await pool.query('SELECT action FROM management_followups WHERE run_id=$1', [req.body.id]);
    const snapshot = { ...req.body, id: req.body.id, session: res.locals.identity, run: { ...req.body.run, managementAction: notes.rows[0]?.action ?? '' } };
    const inserted = await pool.query(
      'INSERT INTO saved_reports (id, snapshot) VALUES ($1,$2) ON CONFLICT (id) DO NOTHING RETURNING snapshot',
      [snapshot.id, JSON.stringify(snapshot)],
    );
    // A retry must not become an archive-read bypass for an operator.
    if (!inserted.rowCount && res.locals.identity.role !== 'admin') {
      res.json({ id: snapshot.id, archived: true });
      return;
    }
    const saved = inserted.rows[0] ?? (await pool.query('SELECT snapshot FROM saved_reports WHERE id=$1', [snapshot.id])).rows[0];
    res.status(inserted.rowCount ? 201 : 200).json(saved.snapshot);
  } catch (error) {
    req.log.error({ err: error }, 'Archive save failed');
    res.status(503).json({ error: 'Could not save report. Active run must not be cleared.' });
  }
});
router.get('/reports', managerOnly, async (req, res) => {
  const page = Math.max(1, Math.min(1000000, Number.parseInt(String(req.query.page), 10) || 1));
  const pageSize = Math.max(1, Math.min(20, Number.parseInt(String(req.query.pageSize), 10) || 3));
  try {
    const result = await pool.query(`SELECT id, snapshot->'archivedAt' AS "archivedAt",
      snapshot->'totalMinutes' AS "totalMinutes", snapshot->'run'->'startAt' AS "startAt"
      FROM saved_reports ORDER BY created_at DESC, id DESC LIMIT $1 OFFSET $2`, [pageSize, (page - 1) * pageSize]);
    const count = await pool.query('SELECT count(*)::int AS total FROM saved_reports');
    res.json({ items: result.rows, total: count.rows[0].total, page, pageSize });
  } catch (error) {
    req.log.error({ err: error }, 'Archive list failed');
    res.status(503).json({ error: 'Archive unavailable' });
  }
});
router.get('/reports/:id', managerOnly, async (req, res) => {
  try {
    const result = await pool.query('SELECT snapshot FROM saved_reports WHERE id=$1', [req.params.id]);
    if (!result.rows[0]) { res.status(404).json({ error: 'Report not found' }); return; }
    const notes = await pool.query('SELECT action FROM management_followups WHERE run_id=$1', [req.params.id]);
    const snapshot = result.rows[0].snapshot;
    res.json({ ...snapshot, run: { ...snapshot.run, managementAction: notes.rows[0]?.action ?? snapshot.run.managementAction ?? '' } });
  } catch (error) {
    req.log.error({ err: error }, 'Archive read failed');
    res.status(503).json({ error: 'Archive unavailable' });
  }
});
router.get('/followups/:id', async (req, res) => {
  try {
    if (res.locals.identity.role !== 'admin') {
      const archived = await pool.query('SELECT 1 FROM saved_reports WHERE id=$1', [req.params.id]);
      if (archived.rowCount) { res.status(403).json({ error: 'Manager access required' }); return; }
    }
    const result = await pool.query('SELECT action FROM management_followups WHERE run_id=$1', [req.params.id]);
    res.json({ action: result.rows[0]?.action ?? '' });
  } catch { res.status(503).json({ error: 'Management follow-up unavailable' }); }
});
router.put('/followups/:id', managerOnly, async (req, res) => {
  if (!/^[a-zA-Z0-9_-]{1,100}$/.test(String(req.params.id)) || !text(req.body?.action)) {
    res.status(400).json({ error: 'Invalid management action' }); return;
  }
  try {
    const action = req.body.action.trim();
    await pool.query(`INSERT INTO management_followups (run_id,action,updated_by) VALUES ($1,$2,$3)
      ON CONFLICT (run_id) DO UPDATE SET action=EXCLUDED.action,updated_by=EXCLUDED.updated_by,updated_at=now()`,
    [req.params.id, action, res.locals.identity.email]);
    res.json({ action });
  } catch { res.status(503).json({ error: 'Could not save management follow-up' }); }
});
router.get('/diagnostic-history', async (req, res) => {
  try {
    // Expose only aggregate counts, not archived records, to operators.
    const result = await pool.query('SELECT snapshot FROM saved_reports WHERE id <> $1', [String(req.query.excludeId ?? '')]);
    const delays = new Map<string, number>();
    const incidents = new Map<string, number>();
    for (const { snapshot } of result.rows) {
      const reasons = new Set<string>((snapshot.run.delays ?? []).map((d: { reason: string }) => d.reason.toLowerCase().replace(/[\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim()));
      const types = new Set<string>((snapshot.run.incidents ?? []).map((i: { type: string }) => i.type));
      for (const reason of reasons) if (reason) delays.set(reason, (delays.get(reason) ?? 0) + 1);
      for (const type of types) incidents.set(type, (incidents.get(type) ?? 0) + 1);
    }
    res.json({ runCount: result.rows.length, delays: [...delays].map(([reason, runCount]) => ({ reason, runCount })), incidents: [...incidents].map(([type, runCount]) => ({ type, runCount })) });
  } catch { res.status(503).json({ error: 'Historical diagnostics unavailable' }); }
});
export default router;
