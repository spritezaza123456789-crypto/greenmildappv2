const $ = s => document.querySelector(s), fmt = n => Number(n).toLocaleString('th-TH'), esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const S = { u: null, ms: [], tab: 'home', view: '', mode: 'login', err: '', cat: 'plastic', img: null, hash: null, lb: null, rw: null, st: null, noCam: false, busy: false, dip: null };
const T = { get: () => { try { return localStorage.getItem('gm_t') } catch { return null } }, set: v => { try { v ? localStorage.setItem('gm_t', v) : localStorage.removeItem('gm_t') } catch { } } };
const CATS = {
  plastic: ['ขวดน้ำพลาสติก (PET)', '♻ เป็นขยะรีไซเคิล', 'ล้างให้สะอาด ถอดฝาและฉลาก บีบให้แบน แล้วทิ้งลงถังสีเหลือง', 'ขวดพลาสติก'],
  can: ['กระป๋องโลหะ', '♻ เป็นขยะรีไซเคิล', 'เทของเหลวให้หมด ล้างน้ำ และบีบให้แบนก่อนทิ้ง', 'กระป๋อง'],
  paper: ['กระดาษ', '♻ เป็นขยะรีไซเคิล', 'เก็บให้แห้ง พับให้เรียบ และไม่ปนเศษอาหาร', 'กระดาษ'],
  glass: ['ขวดแก้ว', '♻ เป็นขยะรีไซเคิล', 'ล้างให้สะอาด ระวังของมีคม และแยกฝาออก', 'แก้ว'],
  organic: ['เศษอาหาร', '🌱 ย่อยสลายได้', 'ใส่ถังสีเขียว นำไปทำปุ๋ยหมักได้', 'เศษอาหาร'],
  ewaste: ['ขยะอิเล็กทรอนิกส์', '⚠ ขยะอันตราย', 'แยกส่งจุดรับขยะอันตราย ห้ามทิ้งรวมกับขยะทั่วไป', 'อิเล็กทรอนิกส์']
};
async function api(p, body) {
  const t = T.get(); const r = await fetch('/api/' + p, { method: body === undefined ? 'GET' : 'POST', headers: { 'Content-Type': 'application/json', ...(t ? { Authorization: 'Bearer ' + t } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({})); if (r.status === 401 && t) { T.set(null); S.u = null; render() } if (!r.ok) throw new Error(j.error || 'เกิดข้อผิดพลาด'); return j
}
const apply = r => { S.u = r.user; S.ms = r.missions };
function toast(t) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = t; $('#app').appendChild(d); setTimeout(() => d.remove(), 2400) }
const IC = { home: '<path d="M3 11l9-8 9 8M5 10v10h14V10"/>', clip: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>', rank: '<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 14v4M8 20h8"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>', scan: '<path d="M4 9V6a2 2 0 012-2h3M15 4h3a2 2 0 012 2v3M20 15v3a2 2 0 01-2 2h-3M9 20H6a2 2 0 01-2-2v-3"/><circle cx="12" cy="12" r="3.5"/>', chev: '<path d="M15 5l-7 7 7 7"/>', can: '<path d="M5 10h9v8a2 2 0 01-2 2H7a2 2 0 01-2-2zM14 12l5-3M5 10l2-3h5M3 8l2 2"/>', img: '<rect x="4" y="5" width="16" height="14" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M5 18l5-5 4 4 2-2 3 3"/>', leaf: '<path d="M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7"/>', check: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', bulb: '<path d="M9 18h6M10 21h4M12 3a6 6 0 00-4 10c1 1 1 2 1 3h6c0-1 0-2 1-3a6 6 0 00-4-10z"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19zM14 7l3 3"/>', trophy: '<path d="M8 4h8v6a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 14v4M8 20h8"/>', target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/>', cam: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>', info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5h.01"/>' };
const ic = (k, s = 24, st = '') => `<svg class="i${k === 'home' ? ' h' : ''}" style="width:${s}px;height:${s}px;${st}" viewBox="0 0 24 24" aria-hidden="true">${IC[k]}</svg>`;
const coin = s => `<span class="coin" style="width:${s}px;height:${s}px;border-width:${s > 20 ? 3 : 2}px"><svg viewBox="0 0 24 24" width="${s * .5}" height="${s * .5}" aria-hidden="true"><path d="M12 3c5 4 5 9 0 16-5-7-5-12 0-16z" fill="#fff"/></svg></span>`;
const AVU = k => k ? (k.startsWith('data:') ? k : '/api/avatar/' + k) : '';
const avatar = (u, s) => `<span class="avt" style="width:${s}px;height:${s}px">${u.avatar_key ? `<img src="${AVU(u.avatar_key)}" alt="" width="${s}" height="${s}">` : ic('user', Math.round(s * .55), 'color:#2f7d32')}</span>`;
const LOGO = s => `<svg viewBox="0 0 100 100" width="${s}" height="${s}" aria-hidden="true"><defs><linearGradient id="pg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8d52c"/><stop offset="1" stop-color="#2f8a34"/></linearGradient></defs><ellipse cx="20" cy="76" rx="13" ry="6" transform="rotate(14 20 76)" fill="#3bb3e0"/><ellipse cx="80" cy="76" rx="13" ry="6" transform="rotate(-14 80 76)" fill="#3bb3e0"/><path d="M50 90C28 70 18 56 18 40a32 32 0 0164 0c0 16-10 30-32 50z" fill="url(#pg)"/><path d="M50 90C40 80 26 68 22 54c10 4 18 4 28 14 10-10 18-10 28-14-4 14-18 26-28 36z" fill="#2f8a34" opacity=".75"/><path d="M50 22c-8 2-16 8-14 18 2 6 8 10 14 12 6-2 12-6 14-12 2-10-6-16-14-18z" fill="#fff"/><path d="M50 30v32M50 50l-8-8M50 46l7-8" stroke="#3a8f36" stroke-width="3" stroke-linecap="round" fill="none"/></svg>`;
const BRAND = `<span class="brand">GreenMind<svg viewBox="0 0 24 24" width="32" height="32" aria-hidden="true"><path d="M3 21C3 9 10 3 21 3c0 12-7 18-18 18z" fill="#7dc35a"/><path d="M3 21l11-11" stroke="#3b8a35" stroke-width="1.6"/></svg></span>`;
const SUN = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><circle cx="12" cy="12" r="5" fill="#f6c635"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M20 4l-2 2M6 18l-2 2" stroke="#f6c635" stroke-width="2" stroke-linecap="round"/></svg>';
const BELL = '<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M6 17V11a6 6 0 0112 0v6l2 2H4z" fill="#1d241c"/><path d="M10 21h4" stroke="#1d241c" stroke-width="2" stroke-linecap="round"/></svg>';
const lf = (x, y, a, rx, ry, c = '#6fae49') => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${a} ${x} ${y})" fill="${c}"/>`;
const BASE = '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3eef5"/><stop offset="1" stop-color="#f7f5e6"/></linearGradient><linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d2de88"/><stop offset="1" stop-color="#a9c565"/></linearGradient></defs><rect width="350" height="250" fill="url(#sk)"/><ellipse cx="270" cy="50" rx="46" ry="14" fill="#fff" opacity=".7"/><ellipse cx="60" cy="90" rx="40" ry="11" fill="#fff" opacity=".6"/><path d="M0 170c30-40 60-50 90-30 30-30 70-30 100-5 30-25 70-20 100 5 25-12 45 0 60 15v95H0z" fill="#b6dcc0"/><path d="M0 190c40-30 80-25 120-5 50-20 90-15 130 5 40-12 70 0 100 10v55H0z" fill="#8fc596"/><circle cx="40" cy="200" r="16" fill="#7fb585"/><circle cx="312" cy="198" r="18" fill="#7fb585"/><path d="M0 215c60-18 120-16 175-8 60-10 120-8 175 8v35H0z" fill="url(#gr)"/><ellipse cx="175" cy="232" rx="62" ry="13" fill="#5a3f2e"/><ellipse cx="175" cy="229" rx="50" ry="9" fill="#6b4a36"/>';
const SPR = lf(161, 198, -35, 16, 8) + lf(190, 193, 35, 16, 8, '#86c25a') + '<path d="M175 228v-34" stroke="#5f8f3a" stroke-width="4" stroke-linecap="round"/>';
const SAP = '<g stroke="#6a8f3a" stroke-width="4" stroke-linecap="round" fill="none"><path d="M175 228V76"/><path d="M175 172L136 150M175 150l40-22M175 122L142 102M175 110l36-22"/></g>' + lf(124, 146, -30, 24, 11) + lf(226, 124, 30, 24, 11, '#86c25a') + lf(130, 98, -35, 22, 10, '#86c25a') + lf(222, 84, 35, 22, 10) + lf(175, 60, 0, 13, 26, '#86c25a') + lf(150, 192, -40, 18, 8) + lf(200, 186, 40, 18, 8, '#86c25a') + lf(160, 125, -60, 12, 6) + lf(192, 100, 50, 12, 6);
const BIG = '<path d="M158 232c8-30 6-62 0-96h34c-6 34-8 66 0 96z" fill="#7a5a3a"/><path d="M175 150l-38-30M175 140l40-34" stroke="#7a5a3a" stroke-width="9" stroke-linecap="round"/><circle cx="118" cy="112" r="46" fill="#3f7f2e"/><circle cx="234" cy="110" r="48" fill="#3f7f2e"/><circle cx="175" cy="86" r="62" fill="#4f9438"/><circle cx="140" cy="76" r="40" fill="#5ca641"/><circle cx="212" cy="74" r="40" fill="#5ca641"/><circle cx="175" cy="132" r="44" fill="#4a8d35"/><circle cx="160" cy="62" r="22" fill="#78bb53" opacity=".7"/><circle cx="214" cy="92" r="20" fill="#78bb53" opacity=".6"/>';
const stage = g => g < 1 ? 0 : g < 25 ? 1 : g < 50 ? 2 : g < 75 ? 3 : g < 100 ? 4 : 5, SN = ['ต้นอ่อน', 'ต้นอ่อน', 'กล้าไม้', 'ต้นกล้าแข็งแรง', 'ต้นไม้เล็ก', 'ต้นไม้ใหญ่'];
const scene = g => `<svg class="sc" viewBox="0 0 350 250" preserveAspectRatio="xMidYMax slice" role="img" aria-label="ต้นไม้ ${SN[stage(g)]} โต ${g}%">${BASE}${g >= 100 ? BIG : g >= 40 ? SAP : SPR}</svg>`;
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'สวัสดีตอนเช้า' : h < 17 ? 'สวัสดีตอนบ่าย' : 'สวัสดีตอนเย็น' };
const KID = `<svg viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="32" fill="#cfe6c5"/><path d="M8 64c2-14 12-18 24-18s22 4 24 18z" fill="#2f7d32"/><circle cx="32" cy="30" r="14" fill="#f2c9a0"/><path d="M17 28c0-12 8-16 15-16s15 4 15 16c-4-6-10-8-15-8s-11 2-15 8z" fill="#2a2018"/><circle cx="27" cy="31" r="1.6" fill="#2a2018"/><circle cx="37" cy="31" r="1.6" fill="#2a2018"/><path d="M28 37q4 3 8 0" stroke="#a5583c" stroke-width="1.6" fill="none"/></svg>`;
const lv = u => 1 + Math.floor(u.score / 100);
const splash = () => `<div class="spl"><div class="lg">${LOGO(120)}</div>${BRAND}</div>`;
function authV() {
  const reg = S.mode === 'reg'; return `<div class="auth"><div class="lg">${LOGO(80)}</div>${BRAND}<p>คัดแยกขยะ สะสมแต้ม ปลูกต้นไม้ให้โต</p>
<form id="af">${reg ? '<input id="n" aria-label="ชื่อเล่น" placeholder="ชื่อเล่น" maxlength="30" required>' : ''}<input id="e" type="email" aria-label="อีเมล" placeholder="อีเมล" autocomplete="email" required><input id="p" type="password" aria-label="รหัสผ่าน" placeholder="รหัสผ่าน (6 ตัวอักษรขึ้นไป)" minlength="6" autocomplete="${reg ? 'new-password' : 'current-password'}" required>
<div class="err" role="alert">${esc(S.err)}</div><button class="btn" style="margin-top:0;font-size:17px">${reg ? 'สมัครสมาชิก' : 'เข้าสู่ระบบ'}</button></form><button class="lk" data-a="mode">${reg ? 'มีบัญชีแล้ว? เข้าสู่ระบบ' : 'ยังไม่มีบัญชี? สมัครสมาชิก'}</button></div>`
}
function home() {
  const u = S.u, g = u.growth; return `<div class="row"><div style="flex:1"><div class="row" style="gap:6px;font-size:17px">${greet()} ${SUN}</div><h2 style="font-size:28px;font-weight:700;line-height:1.15">${esc(u.name)}</h2></div><button aria-label="ไปที่เควส" data-a="tab" data-v="missions" style="width:44px;height:44px">${BELL}</button></div>
<div style="background:var(--g);border-radius:14px;padding:12px 16px;margin-top:10px;color:#fff"><div style="font-size:14px">แต้มของคุณ</div><div class="row" style="gap:10px">${coin(34)}<b style="font-size:38px;font-weight:600">${fmt(u.points)}</b></div></div>
<div class="cd tc">${scene(g)}<div class="tx"><b style="font-size:16px">ต้นไม้ของคุณ</b><div style="font-weight:700;font-size:15px;margin-top:6px">ระดับ <span style="color:var(--g)">${stage(g)}</span></div><div style="font-size:13px;color:var(--mut);margin-top:2px">${SN[stage(g)]}</div></div>
<div class="wp"><div class="row" style="justify-content:space-between"><b style="font-size:14px">น้ำที่มีอยู่</b><span class="row" style="gap:4px;font-weight:600;font-size:14px"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M12 3c4 5 6 8 6 11a6 6 0 01-12 0c0-3 2-6 6-11z" fill="#4aa3e8"/></svg>${g}%</span></div>
<div class="bar w" style="margin:8px 0 6px;height:9px" role="progressbar" aria-valuenow="${g}" aria-valuemin="0" aria-valuemax="100"><i style="width:${g}%"></i></div><div style="text-align:${g >= 100 ? 'center' : g > 0 ? 'right' : 'center'};font-size:11px;color:var(--mut)">${g >= 100 ? 'ยอดเยี่ยม! คุณทำให้โลกนี้น่าอยู่ขึ้นแล้ว' : g > 0 ? `อีก ${100 - g}% เติบโตเป็นต้นไม้ใหญ่ · น้ำเหลือ ${u.water} หยด` : `รดน้ำเพื่อให้ต้นไม้เติบโต · น้ำเหลือ ${u.water} หยด`}</div></div></div>
${g >= 100 ? `<div class="cd row" style="padding:12px 14px;margin-top:12px;gap:12px"><svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true"><ellipse cx="24" cy="40" rx="16" ry="5" fill="#6b4a36"/><path d="M24 40V26" stroke="#5f8f3a" stroke-width="3" stroke-linecap="round"/><ellipse cx="16" cy="24" rx="9" ry="5" transform="rotate(-30 16 24)" fill="#6fae49"/><ellipse cx="32" cy="20" rx="9" ry="5" transform="rotate(30 32 20)" fill="#86c25a"/></svg><div style="flex:1"><b style="color:var(--g);font-size:15px">เริ่มต้นปลูกต้นใหม่</b><div class="m" style="font-size:12px">เพื่อปลูกป่าแห่งจิตสำนึก</div></div><button class="sm" data-a="plant">ปลูกต้นไม้</button></div>` : `<button class="btn" data-a="water" ${u.water < 1 ? 'disabled' : ''}>${ic('can', 26)} รดน้ำต้นไม้</button>`}
<div class="cd row" style="padding:12px 14px;margin-top:12px;gap:12px"><div style="flex:1"><b style="font-size:14px">แลกน้ำ</b><div class="m" style="font-size:12px">10 แต้ม = 1 หยด</div></div><button class="sm" data-a="ex" ${u.points < 10 ? 'disabled' : ''}>แลก 10 แต้ม</button></div>`
}
const MI = { plastic: '<path d="M16 4h8v5l4 5v22H12V14l4-5z" fill="#cfe8fa" stroke="#2b7fd0" stroke-width="2"/><rect x="16" y="3" width="8" height="4" fill="#2b7fd0"/>', can: '<rect x="11" y="6" width="18" height="28" rx="4" fill="#d9dde0" stroke="#6b7a82" stroke-width="2"/><path d="M11 13h18M11 27h18" stroke="#6b7a82" stroke-width="2"/>', paper: '<path d="M10 4h14l8 8v24H10z" fill="#fff" stroke="#8a6a3a" stroke-width="2"/><path d="M24 4v8h8M15 20h12M15 26h12" stroke="#8a6a3a" stroke-width="2" fill="none"/>', glass: '<path d="M16 4h8v8c4 2 6 5 6 9v15H10V21c0-4 2-7 6-9z" fill="#cfe9d3" stroke="#3f8f5a" stroke-width="2"/>', any: '<path d="M9 14h22l2 22H7z" fill="#2f7d32"/><path d="M14 14v-3a6 6 0 0112 0v3" stroke="#2f7d32" stroke-width="3" fill="none"/><path d="M15 25l5-5 5 5z" fill="#fff"/>' };
const left = () => { const n = new Date(Date.now() + 7 * 36e5), s = 86400 - (n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds()); return [s / 3600 | 0, (s % 3600) / 60 | 0, s % 60].map(x => String(x).padStart(2, '0')).join(':') };
function missions() {
  const u = S.u, l = lv(u), p = u.score % 100; return `<div class="row" style="height:30px"><span style="width:30px">${ic('chev', 24)}</span></div>
<div class="cd row" style="padding:10px 12px;gap:12px;margin-top:6px">${u.avatar_key ? avatar(u, 64) : KID}
<div style="flex:1;min-width:0"><b style="font-size:16px">${esc(u.name)}</b><div><span style="background:var(--g);color:#fff;border-radius:6px;font-size:10px;padding:1px 8px">Lv.${l}</span></div><div class="m" style="margin-top:4px">แต้มรวม</div><div class="row" style="gap:4px;font-weight:700;font-size:18px;color:var(--g)">${fmt(u.score)} ${ic('leaf', 16, 'color:#2f7d32')}</div></div>
<div style="width:104px;text-align:right;font-size:10px"><div>ไปยัง Lv.${l + 1}</div><div style="margin-bottom:4px">${p} / 100</div><div class="bar"><i style="width:${p}%"></i></div></div></div>
<div class="cd tabs"><span class="on">ทั้งหมด</span><span>รายวัน</span><span>รายสัปดาห์</span></div>
<div class="row" style="justify-content:space-between;margin:12px 2px 6px"><b class="row" style="gap:5px;font-size:13px">${ic('target', 16, 'color:#2f7d32')} เควสรายวัน</b><span style="font-size:10px;color:var(--g);font-weight:600">รีเซ็ตใน <span id="cd">${left()}</span></span></div>
${S.ms.map(m => `<div class="cd mr"><div class="mt"><svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">${MI[m.cat || 'any']}</svg></div><div style="flex:1;min-width:0"><b style="font-size:12.5px">${m.t}</b><div style="font-size:10px;color:var(--mut)">ทำให้ครบ ${m.goal} ชิ้น</div><div class="row" style="gap:8px;margin-top:4px"><div class="bar" style="flex:1;height:6px"><i style="width:${m.n / m.goal * 100}%"></i></div><span style="font-size:10px;color:var(--mut);width:26px;text-align:right">${m.n}/${m.goal}</span></div></div>${m.done ? '<span class="pl">รับแล้ว ✓</span>' : `<div style="text-align:center;width:48px"><div class="row" style="gap:3px;font-weight:700;font-size:14px;color:var(--g);justify-content:center">+${m.bonus}${coin(14)}</div><div style="font-size:10px;color:var(--g)">แต้ม</div></div>`}</div>`).join('')}
<div class="row" style="background:linear-gradient(90deg,#2f6f2a,#4f8f3a);color:#fff;border-radius:10px;min-height:42px;padding:6px 12px;gap:10px;margin-top:8px">${ic('trophy', 24, 'color:#f6c635')}<div style="font-size:11px"><b>ทำเควสให้สำเร็จ</b><div style="font-size:9px;opacity:.9">เพื่อรับแต้มและปลดล็อกรางวัลพิเศษ!</div></div></div>`
}
const pod = (cx, cy, r, c, n, e, mc) => { const x = e || { name: '—', score: 0 }; return `<div class="c" style="left:${cx - 52}px;top:${cy + r - 18}px;width:104px;padding-top:${r - 4}px;height:${r + 36}px"><b style="font-size:12px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 4px">${esc(x.name)}</b><div style="font-size:17px;font-weight:600;color:var(--g)">${fmt(x.score)}</div><div class="m" style="font-size:10px">แต้ม</div></div><div class="a" style="left:${cx - r}px;top:${cy - r}px;width:${2 * r}px;height:${2 * r}px">${x.avatar_key ? `<img src="${AVU(x.avatar_key)}" alt="" style="width:100%;height:100%;object-fit:cover">` : ic('user', r)}</div><svg viewBox="0 0 24 16" width="30" height="20" style="position:absolute;left:${cx - 15}px;top:${cy - r - 22}px" aria-hidden="true"><path d="M2 14L1 4l6 5 5-8 5 8 6-5-1 10z" fill="${c}"/></svg><div class="md" style="left:${cx - 11}px;top:${cy + r - 8}px;background:${mc}">${n}</div>` };
function rank() {
  if (!S.lb) return '<div class="m" style="padding:40px;text-align:center">กำลังโหลดอันดับ…</div>'; const t = S.lb.top, W = 358;
  return `<div class="row" style="justify-content:center;height:30px"><b style="font-size:18px">ตารางจัดอันดับ</b></div>
<div class="row" style="background:var(--mint);border-radius:12px;min-height:58px;padding:0 12px;gap:12px;margin-top:10px"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true"><path d="M10 6h20v12a10 10 0 01-20 0z" fill="#f4c430"/><path d="M18 28h4v6h-4zM12 36h16v3H12z" fill="#e0a916"/><path d="M20 10l2 4 4 .5-3 3 1 4-4-2-4 2 1-4-3-3 4-.5z" fill="#fff"/></svg><div><b style="font-size:12px">จัดอันดับผู้มีแต้มสูงสุด</b><div class="m" style="font-size:10px">อัปเดตทุก 15 วินาที</div></div></div>
<div class="pod" style="width:${W}px;margin-left:auto;margin-right:auto">${pod(W / 2, 70, 44, '#f4c430', 1, t[0], '#e8b020')}${pod(66, 92, 34, '#b9bec4', 2, t[1], '#9aa0a6')}${pod(W - 62, 96, 32, '#cd9a6a', 3, t[2], '#c08a55')}</div>
<div style="margin-top:8px">${t.slice(3, 10).map((r, i) => `<div class="lr ${r.me ? 'me' : ''}"><b style="width:22px;font-weight:500">${i + 4}</b>${avatar(r, 34)}<span style="flex:1">${esc(r.name)}${r.me ? ' (คุณ)' : ''}</span><em>${fmt(r.score)} <small style="font-weight:400;font-size:10px;color:var(--mut)">แต้ม</small></em></div>`).join('')}</div>
<div class="row" style="background:var(--mint);border-radius:14px;min-height:68px;padding:0 14px;gap:12px;margin-top:10px"><span style="width:46px;height:46px;border-radius:50%;background:var(--g);color:#fff;display:grid;place-items:center">${ic('user', 26)}</span><div><div style="font-size:9px;color:var(--mut)">อันดับของคุณ</div><b style="font-size:22px;font-weight:500;color:var(--g)">${S.lb.me.rank}</b></div><b style="flex:1;font-size:13px;padding-left:14px">คุณ</b><span style="font-weight:600;color:var(--g)">${fmt(S.lb.me.score)} <small style="font-weight:400;font-size:10px;color:var(--mut)">แต้ม</small></span></div>`
}
function me() {
  const u = S.u, ios = /iphone|ipad/i.test(navigator.userAgent), sa = matchMedia('(display-mode: standalone)').matches || navigator.standalone, p = u.score % 100;
  return `<div class="row" style="justify-content:center;height:30px"><b style="font-size:18px">โปรไฟล์</b></div>
<div style="text-align:center;margin-top:14px"><div style="position:relative;display:inline-block">${avatar(u, 96)}<button class="camb" data-a="pickpic" aria-label="เปลี่ยนรูปโปรไฟล์">${ic('cam', 16)}</button></div><input id="pic" type="file" accept="image/*" hidden>
<h2 style="font-size:22px;margin-top:8px">${esc(u.name)}</h2><div class="m">${esc(u.email)}</div>${u.school || u.grade ? `<div class="m" style="margin-top:2px">${esc([u.school, u.grade].filter(Boolean).join(' · '))}</div>` : ''}
<div style="margin:10px auto 0;max-width:220px"><span style="background:var(--g);color:#fff;border-radius:6px;font-size:11px;padding:1px 8px">Lv.${lv(u)}</span><div class="bar" style="margin:6px 0 2px"><i style="width:${p}%"></i></div><div class="m">${p} / 100 แต้มสู่เลเวลถัดไป</div></div>
${u.avatar_key ? '<button class="lk" style="font-size:12px;margin-top:4px" data-a="delpic">ลบรูปโปรไฟล์</button>' : ''}</div>
<div class="m" style="text-align:center;margin-top:6px">ชื่อและรูปโปรไฟล์จะแสดงในตารางอันดับ</div>
<div class="cd" style="display:grid;grid-template-columns:repeat(3,1fr);text-align:center;padding:14px;margin-top:12px"><div><b style="display:block;font-size:22px;color:var(--g)">${u.scans}</b><span class="m">สแกน</span></div><div><b style="display:block;font-size:22px;color:var(--g)">${u.trees}</b><span class="m">ต้นไม้ที่ปลูก</span></div><div><b style="display:block;font-size:22px;color:var(--g)">${fmt(u.score)}</b><span class="m">คะแนนรวม</span></div></div>
<button class="cd row" data-a="edit" style="width:100%;padding:14px;margin-top:12px;gap:12px;text-align:left">${ic('user', 20, 'color:#2f7d32')}<b style="flex:1;font-size:14px;font-weight:500">ข้อมูลส่วนตัว</b>${ic('chev', 18, 'transform:rotate(180deg)')}</button>
${sa ? '' : S.dip ? '<button class="btn" data-a="inst" style="font-size:16px">📲 เพิ่มทางลัดบนหน้าจอโฮม</button>' : `<div class="cd row" style="padding:12px 14px;margin-top:12px;gap:12px"><span style="font-size:26px">📲</span><div><b style="font-size:14px">${ios ? 'เพิ่มทางลัดบน iPhone' : 'เพิ่มทางลัดบนหน้าจอ'}</b><div class="m" style="font-size:12px">${ios ? 'แตะปุ่มแชร์ (⬆) ใน Safari แล้วเลือก “เพิ่มลงในหน้าจอโฮม”' : 'เปิดเมนูเบราว์เซอร์ (⋮) แล้วเลือก “ติดตั้งแอป” หรือ “เพิ่มลงในหน้าจอหลัก”'}</div></div></div>`}
<button class="btn o" style="margin-top:12px;height:48px;color:var(--g);font-weight:600;width:100%" data-a="out">ออกจากระบบ</button>`}
function editV() {
  const u = S.u, f = (id, l, v, ex = '') => `<label class="fl" for="${id}">${l}</label><input class="in" id="${id}" value="${esc(v)}" ${ex}>`, sv = (a, t) => `<button class="btn" data-a="${a}" style="height:46px;font-size:16px">${t}</button>`;
  return `<div class="scr"><div class="row" style="height:40px"><button data-a="back2" aria-label="กลับ" style="width:40px;height:40px">${ic('chev', 26)}</button><b style="flex:1;text-align:center;font-size:18px;margin-right:40px">ข้อมูลส่วนตัว</b></div>
<div class="cd" style="padding:14px;margin-top:8px"><b style="font-size:15px">ข้อมูลทั่วไป</b>${f('f-name', 'ชื่อเล่น (แสดงในตารางอันดับ)', u.name, 'maxlength="30" autocomplete="nickname"')}${f('f-school', 'โรงเรียน (ไม่บังคับ)', u.school || '', 'maxlength="60"')}${f('f-grade', 'ระดับชั้น (ไม่บังคับ)', u.grade || '', 'maxlength="20"')}${sv('saveprof', 'บันทึก')}</div>
<div class="cd" style="padding:14px;margin-top:12px"><b style="font-size:15px">เปลี่ยนอีเมล</b><div class="m" style="margin-top:2px">อีเมลปัจจุบัน: ${esc(u.email)}</div>${f('f-email', 'อีเมลใหม่', '', 'type="email" autocomplete="email"')}${f('f-pw', 'รหัสผ่านปัจจุบัน (เพื่อยืนยัน)', '', 'type="password" autocomplete="current-password"')}${sv('saveemail', 'เปลี่ยนอีเมล')}</div>
<div class="cd" style="padding:14px;margin-top:12px"><b style="font-size:15px">เปลี่ยนรหัสผ่าน</b>${f('f-cur', 'รหัสผ่านปัจจุบัน', '', 'type="password" autocomplete="current-password"')}${f('f-new', 'รหัสผ่านใหม่ (6 ตัวอักษรขึ้นไป)', '', 'type="password" minlength="6" autocomplete="new-password"')}${sv('savepw', 'เปลี่ยนรหัสผ่าน')}</div></div>`
}
function cam() {
  const c = CATS[S.cat], q = S.ms.find(m => !m.done) || S.ms[0];
  return `<div class="cam" ${S.img ? `style="background-image:url(${S.img})"` : ''}>${S.img ? '' : S.noCam ? '<div class="bg0"></div>' : '<video id="vid" autoplay playsinline muted></video>'}
<div class="ct"><button data-a="back" aria-label="กลับ">${ic('chev', 26)}</button><b>ถ่ายขยะ ${ic('leaf', 18, 'color:#7ccf5a')}</b><span style="width:44px"></span></div>
${q ? `<div class="qb"><span>เควสปัจจุบัน: ${q.t}</span><span>${q.n}/${q.goal} ชิ้น</span></div>` : ''}
<div class="fr"><i></i><i></i><i></i><i></i><div class="hint">${ic('bulb', 14)} ถ่ายให้ชัดเจนและมีขยะอยู่ในกรอบ</div></div>
${S.noCam && !S.img ? '<div style="position:absolute;left:10%;right:10%;top:44%;text-align:center;font-size:13px">เปิดกล้องไม่ได้ (ต้องอนุญาตกล้องและใช้ผ่าน HTTPS)<br>เลือกรูปจากเครื่องแทนได้เลย</div>' : ''}
${S.img ? `<div class="sh"><div class="t"><span class="mt" style="width:40px"><svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${MI[S.cat]}</svg></span><div><b style="font-size:17px">${c[0]}</b><div style="color:var(--g);font-size:13px">${c[1]}</div></div></div>
<h4>${ic('pen', 15)} รายละเอียดกิจกรรม</h4><p>${c[2]}</p><div class="chips" role="group" aria-label="เปลี่ยนหมวดขยะ">${Object.entries(CATS).map(([k, v]) => `<button class="${k === S.cat ? 'on' : ''}" data-a="cat" data-v="${k}">${v[3]}</button>`).join('')}</div></div>
<div class="ctl"><button class="cb" data-a="retake" aria-label="ถ่ายใหม่">${ic('x', 24)}</button><button class="ck" data-a="ok" aria-label="ยืนยัน" ${S.busy ? 'disabled' : ''}>${S.busy ? '…' : ic('check', 38, 'stroke-width:3.5')}</button><span style="width:52px"></span></div>`
      : `<div class="ctl"><label class="cb" for="gal" aria-label="เลือกรูป" style="background:#ffffff40;color:#fff">${ic('img', 24)}</label><button class="shut" data-a="shot" aria-label="ถ่ายภาพ" ${S.noCam ? 'disabled' : ''}></button><span style="width:52px"></span></div>`}
<input id="gal" type="file" accept="image/*" capture="environment" hidden></div>`}
function okV() {
  const r = S.rw || { p: 10, w: 5, bonus: [] }, cols = ['#2b9bd8', '#f4c430', '#ef6c5b', '#4aae4a', '#a56cd6', '#ff9a3c'];
  const cf = [[28, 150, 6, 16, 50], [70, 120, 5, 14, -30], [52, 215, 6, 14, 40], [26, 262, 8, 8, 45], [120, 100, 4, 12, 20], [262, 112, 5, 14, -60], [318, 136, 8, 8, 45], [342, 92, 6, 14, 50], [300, 200, 6, 14, -40], [338, 236, 6, 16, 60], [240, 230, 6, 6, 45], [358, 180, 4, 12, 20]].map(([x, y, w, h, a], i) => `<i class="cf" style="left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:${cols[i % 6]};transform:rotate(${a}deg)"></i>`).join('');
  const rw = (svg, v, t) => `<div class="rw"><svg viewBox="0 0 48 48" width="50" height="50" aria-hidden="true">${svg}</svg><div><b>${v}</b><span>${t}</span></div></div>`;
  return `<div class="ok">${cf}<div class="row" style="justify-content:center;position:relative"><b style="font-size:17px">ทำเควสเสร็จสิ้น</b></div><div class="ring"><b>${ic('check', 70, 'stroke-width:3.5')}</b></div>
<h2>ทำเควสเสร็จสิ้นแล้ว</h2><div style="color:var(--g);font-size:13px;margin-top:6px">ขอบคุณที่ร่วมเป็นส่วนหนึ่งในการใส่ใจสิ่งแวดล้อม</div><div style="font-size:13px;margin-top:16px">คุณได้รับ</div>
${rw('<circle cx="24" cy="24" r="20" fill="#e8c23a"/><circle cx="24" cy="24" r="15" fill="#f4d95a"/><path d="M24 12c6 4 6 12 0 22-6-10-6-18 0-22z" fill="#4f9438"/>', '+' + r.p, 'Green Point')}${rw('<path d="M10 18h20v14a4 4 0 01-4 4H14a4 4 0 01-4-4zM30 22l8-5M10 18l4-5h10" fill="#9aa7a0" stroke="#7b8a82" stroke-width="2"/><path d="M8 28l-4 6M13 30l-3 7" stroke="#6ab0ea" stroke-width="2" stroke-linecap="round"/>', '+' + r.w, 'ฝักบัวรดน้ำต้นไม้')}
${r.bonus.map(b => `<div class="rw"><span style="font-size:30px">🎯</span><div><b>+${b.b}</b><span>โบนัสเควส: ${b.t}</span></div></div>`).join('')}
<div class="two"><button class="o" data-a="done" data-v="missions">ดูเควสอื่น</button><button class="g" data-a="done" data-v="home">กลับหน้าหลัก</button></div></div>`}
const nav = () => { const b = (k, ik, l) => `<button class="nv ${S.tab === k ? 'on' : ''}" data-a="tab" data-v="${k}">${ic(ik)}<span>${l}</span></button>`; return `<nav class="nav">${b('home', 'home', 'หน้าแรก')}${b('missions', 'clip', 'ภารกิจ')}<button class="cm" data-a="cam" aria-label="ถ่ายขยะ">${ic('scan', 32)}</button>${b('rank', 'rank', 'อันดับ')}${b('user', 'user', 'โปรไฟล์')}</nav>` };
const VIEW = { home, missions, rank, me: me };
function render() {
  const a = $('#app'); if (!S.u) { a.innerHTML = authV(); return }
  if (S.view === 'cam') { a.innerHTML = cam(); const v = $('#vid'); if (v && S.st) v.srcObject = S.st; return }
  if (S.view === 'ok') { a.innerHTML = okV(); return }
  if (S.view === 'edit') { a.innerHTML = editV(); return }
  const k = S.tab === 'user' ? 'me' : S.tab; a.innerHTML = `<div class="scr">${VIEW[k]()}</div>${nav()}`
}
async function openCam() {
  S.view = 'cam'; S.img = null; S.noCam = false; render();
  try { S.st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); const v = $('#vid'); if (v) v.srcObject = S.st } catch { S.noCam = true; render() }
}
const stopCam = () => { S.st && S.st.getTracks().forEach(t => t.stop()); S.st = null };
async function grab(src, w, h) {
  const k = Math.min(1, 512 / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k)); c.getContext('2d').drawImage(src, 0, 0, c.width, c.height);
  S.img = c.toDataURL('image/jpeg', .72); stopCam();
  const t = document.createElement('canvas'); t.width = t.height = 8; const x = t.getContext('2d'); x.drawImage(c, 0, 0, 8, 8); const d = x.getImageData(0, 0, 8, 8).data; let s = ''; for (let i = 0; i < d.length; i += 4)s += String.fromCharCode(65 + ((d[i] + d[i + 1] + d[i + 2]) / 48 | 0));
  try { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(S.img)); S.hash = [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('') } catch { S.hash = s }
  render()
}
async function act(p, b, msg) { try { apply(await api(p, b || {})); render(); if (msg) toast(msg) } catch (e) { toast(e.message) } }
async function loadLb() { try { S.lb = await api('leaderboard'); if (S.tab === 'rank' && !S.view) render() } catch (e) { toast(e.message) } }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, v = b.dataset.v;
  switch (a) {
    case 'mode': S.mode = S.mode === 'reg' ? 'login' : 'reg'; S.err = ''; render(); break;
    case 'tab': S.tab = v; render(); if (v === 'rank') loadLb(); break;
    case 'cam': openCam(); break;
    case 'back': stopCam(); S.view = ''; render(); break;
    case 'shot': { const v = $('#vid'); if (v && v.videoWidth) grab(v, v.videoWidth, v.videoHeight); break }
    case 'retake': openCam(); break;
    case 'cat': S.cat = v; render(); break;
    case 'ok': {
      if (S.busy || !S.img) break;
      S.busy = true;
      render();
      try {
        const r = await api('verify-trash', {
          cat: S.cat,
          image: S.img,
          hash: S.hash
        });
        apply(r);
        S.rw = r.reward;
        S.view = 'ok';
      } catch (er) {
        toast(er.message);
      }
      S.busy = false;
      render();
      break;
    }
    case 'water': act('water', {}, '💧 รดน้ำแล้ว!'); break;
    case 'ex': act('exchange', { n: 1 }, 'แลกน้ำ 1 หยดแล้ว'); break;
    case 'plant': act('plant', {}, 'ปลูกต้นใหม่แล้ว 🌱'); break;
    case 'done': S.view = ''; S.tab = v; S.img = null; render(); break;
    case 'inst': if (S.dip) { S.dip.prompt(); S.dip = null; render() } break;
    case 'pickpic': $('#pic') && $('#pic').click(); break;
    case 'delpic': act('avatar', { image: null }, 'ลบรูปโปรไฟล์แล้ว'); break;
    case 'edit': S.view = 'edit'; render(); break;
    case 'back2': S.view = ''; render(); break;
    case 'saveprof': act('profile', { name: $('#f-name').value, school: $('#f-school').value, grade: $('#f-grade').value }, 'บันทึกข้อมูลแล้ว'); break;
    case 'saveemail': await act('email', { email: $('#f-email').value, password: $('#f-pw').value }, 'เปลี่ยนอีเมลแล้ว'); break;
    case 'savepw': await act('password', { current: $('#f-cur').value, next: $('#f-new').value }, 'เปลี่ยนรหัสผ่านแล้ว'); break;
    case 'out': T.set(null); S.u = null; S.mode = 'login'; S.tab = 'home'; render(); break
  }
});
document.addEventListener('submit', async e => {
  if (e.target.id !== 'af') return; e.preventDefault();
  try {
    const body = { email: $('#e').value, password: $('#p').value }; if (S.mode === 'reg') body.name = $('#n').value;
    const r = await api(S.mode === 'reg' ? 'register' : 'login', body); T.set(r.token); S.err = ''; apply(await api('me')); S.tab = 'home'; render()
  } catch (er) { S.err = er.message; render() }
});
async function pickAvatar(file) {
  try {
    const im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file) });
    const s = Math.min(im.width, im.height), c = document.createElement('canvas'); c.width = c.height = 192; c.getContext('2d').drawImage(im, (im.width - s) / 2, (im.height - s) / 2, s, s, 0, 0, 192, 192);
    apply(await api('avatar', { image: c.toDataURL('image/jpeg', .82) })); render(); toast('เปลี่ยนรูปโปรไฟล์แล้ว')
  } catch (e) { toast(e.message || 'ใช้รูปนี้ไม่ได้') }
}
document.addEventListener('change', e => { if (e.target.id === 'pic' && e.target.files[0]) { pickAvatar(e.target.files[0]); return } if (e.target.id !== 'gal' || !e.target.files[0]) return; const im = new Image(); im.onload = () => grab(im, im.width, im.height); im.src = URL.createObjectURL(e.target.files[0]) });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.dip = e; if (S.u && S.tab === 'user' && !S.view) render() });
setInterval(() => { const c = $('#cd'); if (c) c.textContent = left() }, 1000);
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => { }));
(async () => {
  $('#app').innerHTML = splash(); const t0 = Date.now();
  if (T.get()) { try { apply(await api('me')) } catch { } }
  setTimeout(render, Math.max(0, 900 - (Date.now() - t0)))
})();
