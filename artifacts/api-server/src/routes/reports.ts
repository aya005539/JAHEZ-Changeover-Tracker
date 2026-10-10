import { Router } from 'express';
import { pool } from '@workspace/db';

const router = Router();
const object = (v: unknown): v is Record<string, any> => !!v && typeof v === 'object' && !Array.isArray(v);
const number = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const nullableNumber = (v: unknown) => v === null || number(v);
const text = (v: unknown): v is string => typeof v === 'string' && v.length <= 20000;
const labels = (v: unknown) => Array.isArray(v) && v.length <= 500 && v.every(x =>
  object(x) && text(x.id) && text(x.en) && text(x.ar));
function valid(v: unknown): v is Record<string, any> {
  if (!object(v) || !text(v.id) || !/^[a-zA-Z0-9_-]{1,100}$/.test(v.id)
    || !number(v.archivedAt) || !number(v.totalMinutes) || !object(v.run) || !object(v.config)) return false;
  const r = v.run, c = v.config;
  return r.id === v.id && number(r.startAt) && number(r.durationMin) && number(r.target) && number(r.leadMin)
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
    const snapshot = req.body;
    const inserted = await pool.query(
      'INSERT INTO saved_reports (id, snapshot) VALUES ($1,$2) ON CONFLICT (id) DO NOTHING RETURNING snapshot',
      [snapshot.id, JSON.stringify(snapshot)],
    );
    const saved = inserted.rows[0] ?? (await pool.query('SELECT snapshot FROM saved_reports WHERE id=$1', [snapshot.id])).rows[0];
    res.status(inserted.rowCount ? 201 : 200).json(saved.snapshot);
  } catch (error) {
    req.log.error({ err: error }, 'Archive save failed');
    res.status(503).json({ error: 'Could not save report. Active run must not be cleared.' });
  }
});
router.get('/reports', async (req, res) => {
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
router.get('/reports/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT snapshot FROM saved_reports WHERE id=$1', [req.params.id]);
    if (!result.rows[0]) { res.status(404).json({ error: 'Report not found' }); return; }
    res.json(result.rows[0].snapshot);
  } catch (error) {
    req.log.error({ err: error }, 'Archive read failed');
    res.status(503).json({ error: 'Archive unavailable' });
  }
});
export default router;
