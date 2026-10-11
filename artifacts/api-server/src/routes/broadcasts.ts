import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { pool } from '@workspace/db';
import { signedIn, managerOnly, sameSiteWrite } from './auth';
const router = Router();
router.use(signedIn, sameSiteWrite);
router.get('/broadcasts', async (req, res) => {
  const page = Math.max(1, Math.min(1000000, parseInt(String(req.query.page)) || 1));
  const pageSize = Math.max(1, Math.min(20, parseInt(String(req.query.pageSize)) || 3));
  try {
    const user = res.locals.identity.email;
    const { rows } = await pool.query(`SELECT b.id,b.body AS text, (EXTRACT(EPOCH FROM b.created_at)*1000)::float8 AS "createdAt", (r.message_id IS NOT NULL) AS read
      FROM broadcasts b LEFT JOIN broadcast_reads r ON r.message_id=b.id AND r.recipient=$1
      ORDER BY b.created_at DESC,b.id DESC LIMIT $2 OFFSET $3`, [user, pageSize, (page - 1) * pageSize]);
    const count = await pool.query(`SELECT count(*)::int AS total, count(*) FILTER (WHERE r.message_id IS NULL)::int AS unread
      FROM broadcasts b LEFT JOIN broadcast_reads r ON r.message_id=b.id AND r.recipient=$1`, [user]);
    res.json({ items: rows, ...count.rows[0], page, pageSize });
  } catch { res.status(503).json({ error: 'Broadcasts unavailable' }); }
});
router.post('/broadcasts', managerOnly, async (req, res) => {
  const text = req.body?.text;
  if (typeof text !== 'string' || !text.trim() || text.length > 1000) { res.status(400).json({ error: 'Announcement must contain 1–1000 characters' }); return; }
  try {
    const { rows } = await pool.query(`INSERT INTO broadcasts(id,body,created_by) VALUES($1,$2,$3)
      RETURNING id,body AS text,(EXTRACT(EPOCH FROM created_at)*1000)::float8 AS "createdAt"`, [randomUUID(), text.trim(), res.locals.identity.email]);
    res.status(201).json({ ...rows[0], read: false });
  } catch { res.status(503).json({ error: 'Broadcast was not sent' }); }
});
router.put('/broadcasts/:id/read', async (req, res) => {
  try {
    const exists = await pool.query('SELECT 1 FROM broadcasts WHERE id=$1', [req.params.id]);
    if (!exists.rowCount) { res.sendStatus(404); return; }
    await pool.query('INSERT INTO broadcast_reads(message_id,recipient) VALUES($1,$2) ON CONFLICT DO NOTHING', [req.params.id, res.locals.identity.email]);
    res.json({ ok: true });
  } catch { res.status(503).json({ error: 'Could not mark message read' }); }
});
export default router;
