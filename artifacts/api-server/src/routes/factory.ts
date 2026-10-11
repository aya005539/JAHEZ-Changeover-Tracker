import { Router } from 'express';
import { pool } from '@workspace/db';
import { identity, signedIn, managerOnly, sameSiteWrite } from './auth';
import { ObjectStorageService } from '../lib/objectStorage';

const router = Router();
const storage = new ObjectStorageService();
const mimeTypes = ['image/png', 'image/jpeg', 'image/webp'];
const MAX_SIZE = 2 * 1024 * 1024;
const phases = ['s1', 's2', 's3', 's5'];
export const defaults = { factoryName: '', logoPath: null, baselines: { s1: null, s2: null, s3: null, s5: null } };
export function validBaselines(b: any) {
  return b && typeof b === 'object' && phases.every(p => b[p] === null || (typeof b[p] === 'number' && Number.isFinite(b[p]) && b[p] >= 0 && b[p] <= 100000));
}
async function image(path: string) {
  const file = await storage.getObjectEntityFile(path);
  const [meta] = await file.getMetadata();
  if (!mimeTypes.includes(String(meta.contentType)) || Number(meta.size) > MAX_SIZE || Number(meta.size) <= 0) throw new Error('Invalid logo');
  const [bytes] = await file.download();
  const mime = meta.contentType!;
  const valid = mime === 'image/png' ? bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    : mime === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
    : bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (!valid) throw new Error('Unsupported logo bytes');
  return { bytes, mime };
}
// Factory logos are deliberately public brand assets, including older report logos.
router.get('/storage/objects/uploads/:id', async (req, res) => {
  if (!/^[a-f0-9-]{36}$/.test(String(req.params.id))) { res.sendStatus(404); return; }
  const path = `/objects/uploads/${req.params.id}`;
  try {
    const rows = await pool.query('SELECT ready FROM factory_logos WHERE path=$1', [path]);
    if (!rows.rows[0] || (!rows.rows[0].ready && identity(req)?.role !== 'admin')) { res.sendStatus(404); return; }
    const { bytes, mime } = await image(path);
    res.set({ 'Content-Type': mime, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'public, max-age=3600' }).send(bytes);
  } catch { res.status(404).json({ error: 'Logo unavailable' }); }
});
router.use(signedIn, sameSiteWrite);
router.get('/factory-settings', async (_req, res) => {
  try {
    const result = await pool.query("SELECT settings FROM factory_settings WHERE id='default'");
    res.json(result.rows[0]?.settings ?? defaults);
  } catch { res.status(503).json({ error: 'Factory settings unavailable' }); }
});
router.put('/factory-settings', managerOnly, async (req, res) => {
  const { factoryName, logoPath, baselines } = req.body ?? {};
  if (typeof factoryName !== 'string' || factoryName.length > 120 || !(logoPath === null || typeof logoPath === 'string') || !validBaselines(baselines)) {
    res.status(400).json({ error: 'Invalid factory settings' }); return;
  }
  try {
    if (logoPath) {
      const allowed = await pool.query('SELECT 1 FROM factory_logos WHERE path=$1', [logoPath]);
      if (!allowed.rowCount) { res.status(400).json({ error: 'Upload the logo first' }); return; }
      try { await image(logoPath); } catch { res.status(400).json({ error: 'Logo must be a valid PNG, JPEG or WebP up to 2 MiB' }); return; }
      await pool.query('UPDATE factory_logos SET ready=true WHERE path=$1', [logoPath]);
    }
    const settings = { factoryName: factoryName.trim(), logoPath, baselines: Object.fromEntries(phases.map(p => [p, baselines[p]])) };
    await pool.query("INSERT INTO factory_settings (id,settings) VALUES ('default',$1) ON CONFLICT (id) DO UPDATE SET settings=EXCLUDED.settings", [JSON.stringify(settings)]);
    res.json(settings);
  } catch { res.status(503).json({ error: 'Factory settings could not be saved' }); }
});
router.post('/storage/uploads/request-url', managerOnly, async (req, res) => {
  const { size, contentType, name } = req.body ?? {};
  if (typeof name !== 'string' || name.length > 255 || !Number.isInteger(size) || size <= 0 || size > MAX_SIZE || !mimeTypes.includes(contentType)) {
    res.status(400).json({ error: 'Choose PNG, JPEG or WebP up to 2 MiB' }); return;
  }
  try {
    const uploadURL = await storage.getObjectEntityUploadURL();
    const objectPath = storage.normalizeObjectEntityPath(uploadURL);
    await pool.query('INSERT INTO factory_logos(path) VALUES ($1)', [objectPath]);
    res.json({ uploadURL, objectPath });
  } catch { res.status(503).json({ error: 'Logo upload unavailable' }); }
});
export default router;
