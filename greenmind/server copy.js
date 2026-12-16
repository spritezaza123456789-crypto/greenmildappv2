const cluster = require('cluster'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const W = +process.env.WORKERS || 1; // WORKERS=2,4 -> หลาย process รับโหลดพร้อมกัน
if (W > 1 && cluster.isPrimary) { for (let i = 0; i < W; i++)cluster.fork(); cluster.on('exit', () => cluster.fork()) } else main();
function main() {
  const express = require('express'), { Pool } = require('pg'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken'), helmet = require('helmet'), compression = require('compression'), rateLimit = require('express-rate-limit');
  const PROD = process.env.NODE_ENV === 'production';
  if (!process.env.DATABASE_URL) { console.error('ต้องตั้งค่า DATABASE_URL (ดูไฟล์ .env.example)'); process.exit(1) }
  if (PROD && !process.env.JWT_SECRET) { console.error('ต้องตั้งค่า JWT_SECRET'); process.exit(1) }
  const SECRET = process.env.JWT_SECRET || 'dev-only-secret', DAILY = 20, CATS = ['plastic', 'can', 'paper', 'glass', 'organic', 'ewaste'];
  const url = process.env.DATABASE_URL.replace(/([?&])sslmode=[^&]*&?/, '$1').replace(/[?&]$/, '');
  const local = /@(localhost|127\.0\.0\.1)[:/]/.test(url);
  const pool = new Pool({ connectionString: url, max: +process.env.PG_POOL_MAX || 10, ssl: local ? false : { rejectUnauthorized: false }, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 });
  pool.on('error', e => console.error('pg pool error:', e.message));
  async function tx(fn) { const c = await pool.connect(); try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r } catch (e) { try { await c.query('ROLLBACK') } catch { } throw e } finally { c.release() } }
  const MISSIONS = [{ id: 'plastic', cat: 'plastic', goal: 3, bonus: 20, t: 'คัดแยกขวดพลาสติก' }, { id: 'can', cat: 'can', goal: 2, bonus: 20, t: 'คัดแยกกระป๋องโลหะ' }, { id: 'paper', cat: 'paper', goal: 2, bonus: 20, t: 'คัดแยกกระดาษ' }, { id: 'glass', cat: 'glass', goal: 1, bonus: 15, t: 'คัดแยกขวดแก้ว' }, { id: 'any', cat: null, goal: 5, bonus: 20, t: 'ถ่ายภาพขยะครบ 5 ชิ้น' }];
  const day = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10); // วันตามเวลาไทย
  const pub = u => ({ id: u.id, name: u.name, email: u.email, points: u.points, score: u.score, water: u.water, growth: u.growth, trees: u.trees, scans: u.scans, school: u.school || '', grade: u.grade || '', avatar_key: u.avatar_key || null });
  const COLS = 'id,name,email,points,score,water,growth,trees,scans,school,grade,avatar_key';
  const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
  const tok = id => jwt.sign({ uid: id }, SECRET, { expiresIn: '30d' });
  const getUser = async (c, uid, lock) => { const u = (await c.query('select ' + COLS + ' from users where id=$1' + (lock ? ' for update' : ''), [uid])).rows[0]; if (!u) throw { code: 401, msg: 'กรุณาเข้าสู่ระบบใหม่' }; return u };
  async function missionState(c, uid) {
    const d = day(), cnt = {}; let total = 0;
    for (const r of (await c.query('select cat,count(*)::int n from scans where uid=$1 and day=$2 group by cat', [uid, d])).rows) { cnt[r.cat] = r.n; total += r.n }
    const done = new Set((await c.query('select mid from done where uid=$1 and day=$2', [uid, d])).rows.map(r => r.mid));
    return MISSIONS.map(m => ({ id: m.id, t: m.t, cat: m.cat, goal: m.goal, bonus: m.bonus, n: Math.min(m.goal, m.cat ? cnt[m.cat] || 0 : total), done: done.has(m.id) }))
  }
  const state = async (c, uid) => ({ user: pub(await getUser(c, uid)), missions: await missionState(c, uid) });
  const doScan = (uid, cat, hash) => tx(async c => {
    await getUser(c, uid, true); const d = day();
    if ((await c.query('select count(*)::int n from scans where uid=$1 and day=$2', [uid, d])).rows[0].n >= DAILY) throw { code: 429, msg: `วันนี้สแกนครบ ${DAILY} ครั้งแล้ว พรุ่งนี้มาใหม่นะ` };
    if (hash && (await c.query('select 1 from scans where uid=$1 and hash=$2', [uid, hash])).rowCount) throw { code: 409, msg: 'รูปนี้เคยส่งแล้ว ลองถ่ายขยะชิ้นใหม่' };
    await c.query('insert into scans(uid,cat,hash,day) values($1,$2,$3,$4)', [uid, cat, hash, d]);
    let p = 10; const w = 5, bonus = [];
    for (const m of await missionState(c, uid)) if (!m.done && m.n >= m.goal) { const r = await c.query('insert into done(uid,mid,day) values($1,$2,$3) on conflict do nothing', [uid, m.id, d]); if (r.rowCount) { p += m.bonus; bonus.push({ t: m.t, b: m.bonus }) } }
    await c.query('update users set points=points+$1,score=score+$1,water=water+$2,scans=scans+1 where id=$3', [p, w, uid]);
    return { ...await state(c, uid), reward: { p: 10, w, bonus } }
  });
  const doWater = uid => tx(async c => {
    const u = await getUser(c, uid, true);
    if (u.growth >= 100) throw { code: 400, msg: 'ต้นไม้โตเต็มที่แล้ว ปลูกต้นใหม่ได้เลย' };
    if (u.water < 1) throw { code: 400, msg: 'น้ำไม่พอ สแกนขยะหรือแลกแต้มเพิ่มได้' };
    await c.query('update users set water=water-1,growth=least(100,growth+10) where id=$1', [uid]); return state(c, uid)
  });
  const doExchange = (uid, n) => tx(async c => {
    const u = await getUser(c, uid, true);
    if (u.points < n * 10) throw { code: 400, msg: 'แต้มไม่พอ (ต้องใช้ 10 แต้มต่อ 1 หยด)' };
    await c.query('update users set points=points-$1,water=water+$2 where id=$3', [n * 10, n, uid]); return state(c, uid)
  });
  const doPlant = uid => tx(async c => {
    if ((await getUser(c, uid, true)).growth < 100) throw { code: 400, msg: 'ต้นไม้ยังโตไม่เต็มที่' };
    await c.query('update users set growth=0,trees=trees+1,score=score+100 where id=$1', [uid]); return state(c, uid)
  });
  const auth = (q, s, n) => { try { q.uid = jwt.verify((q.headers.authorization || '').slice(7), SECRET).uid; n() } catch { s.status(401).json({ error: 'กรุณาเข้าสู่ระบบใหม่' }) } };
  const act = f => async (q, s) => { try { s.json(await f(q)) } catch (e) { if (typeof e.code === 'number') s.status(e.code).json({ error: e.msg }); else { console.error(e); s.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' }) } } };
  const app = express(); app.set('trust proxy', 1);
  const jSmall = express.json({ limit: '10kb' }), jBig = express.json({ limit: '120kb' }), jVerify = express.json({ limit: '1mb' });
 app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
    },
  },
}), compression(), (q, s, n) => (q.method === 'POST' && q.path === '/api/avatar' ? jBig : q.method === 'POST' && q.path === '/api/verify-trash' ? jVerify : jSmall)(q, s, n));
  app.get('/healthz', async (q, s) => { try { await pool.query('select 1'); s.json({ ok: true }) } catch { s.status(503).json({ ok: false }) } });
  app.use('/api', rateLimit({ windowMs: 60000, limit: 600 }));
  const lim = rateLimit({ windowMs: 15 * 60000, limit: 40, message: { error: 'ลองใหม่อีกครั้งในอีกสักครู่' } });
  app.post('/api/register', lim, async (q, s) => {
    const { name, email, password } = q.body || {};
    if (!name || !/^\S+@\S+\.\S+$/.test(email || '') || (password || '').length < 6) return s.status(400).json({ error: 'กรอกชื่อ อีเมล และรหัสผ่านอย่างน้อย 6 ตัวอักษร' });
    try {
      const h = await bcrypt.hash(String(password), 10);
      const r = await pool.query('insert into users(name,email,pw) values($1,$2,$3) returning id', [String(name).trim().slice(0, 30), email.toLowerCase(), h]); s.json({ token: tok(r.rows[0].id) })
    }
    catch (e) { if (e.code === '23505') return s.status(409).json({ error: 'อีเมลนี้สมัครสมาชิกแล้ว' }); console.error(e); s.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' }) }
  });
  app.post('/api/login', lim, async (q, s) => {
    const { email, password } = q.body || {};
    try {
      const u = (await pool.query('select id,pw from users where email=$1', [String(email || '').toLowerCase()])).rows[0];
      if (!u || !(await bcrypt.compare(String(password || ''), u.pw))) return s.status(400).json({ error: 'อีเมลหรือรหัสผ่านไม่ถูกต้อง' }); s.json({ token: tok(u.id) })
    }
    catch (e) { console.error(e); s.status(500).json({ error: 'เกิดข้อผิดพลาดในระบบ' }) }
  });
  app.get('/api/me', auth, act(q => state(pool, q.uid)));
  app.post('/api/scan', auth, act(q => {
    const { cat, hash } = q.body || {};
    if (!CATS.includes(cat)) throw { code: 400, msg: 'หมวดขยะไม่ถูกต้อง' };
    // TODO: เรียก AI จำแนกภาพที่นี่ ตอนนี้เชื่อหมวดที่ผู้ใช้ยืนยัน
    return doScan(q.uid, cat, typeof hash === 'string' ? hash.slice(0, 64) : null)
  }));
  async function verifyTrashWithGemini(base64Data, mimeType, expectedCat) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw { code: 500, msg: 'ยังไม่ได้ตั้งค่า GEMINI_API_KEY บนเซิร์ฟเวอร์' };

    const prompt = [
      'You are a strict trash verification classifier for GreenMind.',
      'Classify the main object into one of: plastic, can, paper, glass, organic, ewaste, or none.',
      'Reject screen captures, monitors, mobile screens, drawings/memes, or non-trash objects by setting is_valid=false.',
      `User selected category: ${expectedCat}.`,
      'Reply ONLY with JSON: {"is_valid":boolean,"detected_cat":"plastic|can|paper|glass|organic|ewaste|none","reason":"เหตุผลสั้นๆภาษาไทย"}'
    ].join('\n');

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const r = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [
            { text: prompt },
            { inlineData: { mimeType: mimeType || 'image/jpeg', data: base64Data } }
          ]
        }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
      })
    });

    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw { code: 502, msg: j.error?.message || 'เรียก Gemini ไม่สำเร็จ' };

    const txt = j.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
    try { return JSON.parse(txt) } catch { throw { code: 502, msg: 'อ่านผลลัพธ์จาก AI ไม่สำเร็จ' } }
  }

app.post('/api/verify-trash', auth, act(async q => {
    const { cat, image } = q.body || {};
    if (!CATS.includes(cat)) throw { code: 400, msg: 'หมวดขยะไม่ถูกต้อง' };

    const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(image || ''));
    if (!m) throw { code: 400, msg: 'ไม่พบรูปภาพหรือรูปแบบไม่รองรับ' };

    const mimeType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
    const base64Data = m[2];
    const buf = Buffer.from(base64Data, 'base64');
    if (buf.length < 200 || buf.length > 750000) throw { code: 400, msg: 'ขนาดรูปภาพไม่เหมาะสม' };

    const serverHash = crypto.createHash('sha256').update(buf).digest('hex');

    const dup = await pool.query('select 1 from scans where uid=$1 and hash=$2 limit 1', [q.uid, serverHash]);
    if (dup.rowCount) throw { code: 409, msg: 'รูปนี้เคยส่งแล้ว ลองถ่ายขยะชิ้นใหม่' };

    const ai = await verifyTrashWithGemini(base64Data, mimeType, cat);
    if (!ai.is_valid || ai.detected_cat === 'none') {
      throw { code: 400, msg: ai.reason || 'ไม่พบขยะที่ถูกต้องในภาพ หรือเป็นภาพหน้าจอ' };
    }
    if (ai.detected_cat !== cat) {
      throw { code: 400, msg: `AI ตรวจพบหมวด "${ai.detected_cat}" แต่คุณเลือก "${cat}"` };
    }

    return doScan(q.uid, cat, serverHash);
            }));

  app.post('/api/verify-trash', auth, act(async q => {
    const { cat, image } = q.body || {};
    if (!CATS.includes(cat)) throw { code: 400, msg: 'หมวดขยะไม่ถูกต้อง' };

    const m = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(String(image || ''));
    if (!m) throw { code: 400, msg: 'ไม่พบรูปภาพหรือรูปแบบไม่รองรับ' };

    const mimeType = m[1] === 'image/jpg' ? 'image/jpeg' : m[1];
    const base64Data = m[2];
    const buf = Buffer.from(base64Data, 'base64');
    if (buf.length < 200 || buf.length > 750000) throw { code: 400, msg: 'ขนาดรูปภาพไม่เหมาะสม' };

    const serverHash = crypto.createHash('sha256').update(buf).digest('hex');

    const dup = await pool.query('select 1 from scans where uid=$1 and hash=$2 limit 1', [q.uid, serverHash]);
    if (dup.rowCount) throw { code: 409, msg: 'รูปนี้เคยส่งแล้ว ลองถ่ายขยะชิ้นใหม่' };

    const ai = await verifyTrashWithGemini(base64Data, mimeType, cat);
    if (!ai.is_valid || ai.detected_cat === 'none') {
      throw { code: 400, msg: ai.reason || 'ไม่พบขยะที่ถูกต้องในภาพ หรือเป็นภาพหน้าจอ' };
    }
    if (ai.detected_cat !== cat) {
      throw { code: 400, msg: `AI ตรวจพบหมวด "${ai.detected_cat}" แต่คุณเลือก "${cat}"` };
    }

    return doScan(q.uid, cat, serverHash);
  }));
  app.post('/api/water', auth, act(q => doWater(q.uid)));
  app.post('/api/exchange', auth, act(q => doExchange(q.uid, Math.min(50, Math.max(1, parseInt((q.body || {}).n) || 1)))));
  app.post('/api/plant', auth, act(q => doPlant(q.uid)));
  app.post('/api/profile', auth, act(async q => {
    const b = q.body || {}, name = clean(b.name, 30);
    if (!name) throw { code: 400, msg: 'กรุณากรอกชื่อ' };
    await pool.query('update users set name=$1,school=$2,grade=$3 where id=$4', [name, clean(b.school, 60) || null, clean(b.grade, 20) || null, q.uid]); return state(pool, q.uid)
  }));
  app.post('/api/email', lim, auth, act(async q => {
    const { email, password } = q.body || {}, em = String(email || '').trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(em) || em.length > 120) throw { code: 400, msg: 'อีเมลไม่ถูกต้อง' };
    const u = (await pool.query('select pw from users where id=$1', [q.uid])).rows[0];
    if (!u || !(await bcrypt.compare(String(password || ''), u.pw))) throw { code: 400, msg: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' };
    try { await pool.query('update users set email=$1 where id=$2', [em, q.uid]) } catch (e) { if (e.code === '23505') throw { code: 409, msg: 'อีเมลนี้มีผู้ใช้แล้ว' }; throw e }
    return state(pool, q.uid)
  }));
  app.post('/api/password', lim, auth, act(async q => {
    const { current, next } = q.body || {};
    if (String(next || '').length < 6 || String(next).length > 100) throw { code: 400, msg: 'รหัสผ่านใหม่ต้องมี 6-100 ตัวอักษร' };
    const u = (await pool.query('select pw from users where id=$1', [q.uid])).rows[0];
    if (!u || !(await bcrypt.compare(String(current || ''), u.pw))) throw { code: 400, msg: 'รหัสผ่านปัจจุบันไม่ถูกต้อง' };
    await pool.query('update users set pw=$1 where id=$2', [await bcrypt.hash(String(next), 10), q.uid]); return state(pool, q.uid)
  }));
  app.post('/api/avatar', auth, act(async q => {
    const img = (q.body || {}).image;
    if (img === null) { await pool.query('update users set avatar=null,avatar_key=null where id=$1', [q.uid]); return state(pool, q.uid) }
    const m = /^data:image\/jpeg;base64,([A-Za-z0-9+/=]+)$/.exec(String(img || ''));
    if (!m) throw { code: 400, msg: 'รองรับเฉพาะรูป JPEG' };
    const buf = Buffer.from(m[1], 'base64');
    if (buf.length < 200 || buf.length > 60000 || buf[0] !== 0xFF || buf[1] !== 0xD8 || buf[2] !== 0xFF) throw { code: 400, msg: 'ไฟล์รูปไม่ถูกต้องหรือใหญ่เกินไป' };
    await pool.query('update users set avatar=$1,avatar_key=$2 where id=$3', [buf, crypto.randomBytes(16).toString('hex'), q.uid]); return state(pool, q.uid)
  }));
  app.get('/api/avatar/:key', async (q, s) => {
    if (!/^[a-f0-9]{32}$/.test(q.params.key)) return s.sendStatus(404);
    try {
      const r = await pool.query('select avatar from users where avatar_key=$1', [q.params.key]); if (!r.rows[0]) return s.sendStatus(404);
      s.set({ 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=31536000, immutable' }); s.send(r.rows[0].avatar)
    } catch (e) { console.error(e); s.sendStatus(500) }
  });
  let lbC = { t: 0, v: [] };
  app.get('/api/leaderboard', auth, act(async q => {
    if (Date.now() - lbC.t > 15000) lbC = { t: Date.now(), v: (await pool.query('select id,name,score,trees,school,avatar_key from users order by score desc, id asc limit 50')).rows };
    const me = await getUser(pool, q.uid), rank = (await pool.query('select count(*)::int+1 n from users where score>$1', [me.score])).rows[0].n;
    return { top: lbC.v.map(r => ({ ...r, me: r.id === q.uid })), me: { rank, score: me.score } }
  }));
  app.use(express.static(path.join(__dirname, 'public'), { maxAge: '1h', setHeaders: (r, p) => { if (p.endsWith('sw.js')) r.setHeader('Cache-Control', 'no-cache') } }));
  app.use((e, q, s, n) => s.status(400).json({ error: 'ข้อมูลไม่ถูกต้อง' }));
  (async () => {
    try {
      await tx(async c => { await c.query('select pg_advisory_xact_lock(424242)'); await c.query(fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8')) });
      app.listen(process.env.PORT || 3000, () => console.log('GreenMind พร้อมที่พอร์ต', process.env.PORT || 3000));
    } catch (e) { console.error('เชื่อมต่อฐานข้อมูลไม่สำเร็จ:', e.message); process.exit(1) }
  })();
}
