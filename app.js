import * as THREE from 'three';

const $ = s => document.querySelector(s);
const J = f => fetch(f, { cache: 'no-cache' }).then(r => r.json());
const J0 = f => fetch(f, { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(() => null);
const cfg = await J('data/cau-hinh.json');
const MO = ['A', 'B', 'C', 'D'].filter(id => !(cfg.toa_khoa || []).includes(id));   // toà đã mở: mới tải dữ liệu căn
const [vien, mb0, bangHangArr, loaiCan, mbAB, ...canList] = await Promise.all([
  J('data/vien-toa.json'), J('data/mb.json'), J('data/bang-hang.json'), J('data/loai-can.json'),
  MO.some(id => 'AB'.includes(id)) ? J0('data/mb-AB.json') : null, ...MO.map(id => J0(`data/can-${id}.json`))
]);
const mb = Object.assign({}, mbAB || {}, mb0);
const CAN = {}; MO.forEach((id, i) => { if (canList[i] && mb[id]) CAN[id] = canList[i]; });
const bangHang = Object.fromEntries(bangHangArr.map(r => [r.code, r]));
// ---- tình trạng căn + dữ liệu từ Google Sheet (data/cau-hinh.json → nguon_du_lieu.google_sheet_csv)
const bo_dau = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const TT = { con: { t: 'Còn', c: '46,160,100' }, giu: { t: 'Giữ chỗ', c: '240,165,0' }, ban: { t: 'Đã bán', c: '150,150,150' }, none: { t: 'Chưa cập nhật', c: '200,200,200' } };
function ttKey(s) { const x = bo_dau(s); if (!x) return 'none'; if (/ban|coc|sold/.test(x)) return 'ban'; if (/giu|book|hold/.test(x)) return 'giu'; if (/con|trong|open|avail/.test(x)) return 'con'; return 'none'; }
const ttOf = r => ttKey(r && r.tinh_trang);
function parseCSV(txt) {
  const rows = []; let row = [], f = '', q = false;
  for (let i = 0; i < txt.length; i++) { const ch = txt[i];
    if (q) { if (ch === '"') { if (txt[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += ch; }
    else if (ch === '"') q = true; else if (ch === ',') { row.push(f); f = ''; }
    else if (ch === '\n') { row.push(f.replace(/\r$/, '')); rows.push(row); row = []; f = ''; } else f += ch; }
  if (f || row.length) { row.push(f); rows.push(row); } return rows;
}
const num = s => { const n = parseInt(String(s ?? '').replace(/[^0-9]/g, ''), 10); return isNaN(n) ? null : n; };
let nguonInfo = 'Dữ liệu trong file (chưa nối Google Sheet)';
async function napSheet() {
  const url = cfg.nguon_du_lieu && cfg.nguon_du_lieu.google_sheet_csv; if (!url) return false;
  try {
    const txt = await (await fetch(url + (url.includes('?') ? '&' : '?') + 't=' + Date.now(), { cache: 'no-store' })).text();
    let R = parseCSV(txt); const hi = Math.max(0, R.findIndex(r => r.some(c => bo_dau(c).startsWith('ma can')))); R = R.slice(hi); const H = R[0].map(bo_dau); const col = (...k) => H.findIndex(h => k.some(x => h.startsWith(x)));
    const cC = col('ma can'), cT = col('tinh trang'), cN = col('gia niem yet'), cD = col('gia tttd'), cG = col('gia tt gian'), cTa = col('tang'), cL = col('loai', 'truc'), cPn = col('so pn'), cV = col('view'), cH = col('huong'), cDt = col('thong thuy');
    if (cC < 0) throw new Error('Sheet thiếu cột "Mã căn"');
    let n = 0;
    for (const x of R.slice(1)) { const code = (x[cC] || '').trim(); if (!code) continue;
      let r = bangHang[code]; if (!r) { const p = code.split('/'); if (p.length !== 5) continue; r = { stt: bangHangArr.length + 1, code, toa: p[1].slice(1), tang: +p[2], loai: p[4], pn: '', view: '', huong: '', dt: 0, profile: null, ptg: null }; bangHang[code] = r; bangHangArr.push(r); }
      const set = (k, v) => { if (v !== null && v !== '' && v !== undefined) r[k] = v; };
      if (cT >= 0) r.tinh_trang = (x[cT] || '').trim();
      if (cN >= 0) set('gia_niem_yet', num(x[cN])); if (cD >= 0) set('gia_tttd', num(x[cD])); if (cG >= 0) set('gia_giang', num(x[cG]));
      if (cTa >= 0 && num(x[cTa])) set('tang', num(x[cTa])); if (cL >= 0) set('loai', (x[cL] || '').trim()); if (cPn >= 0) set('pn', (x[cPn] || '').trim());
      if (cV >= 0) set('view', (x[cV] || '').trim()); if (cH >= 0) set('huong', (x[cH] || '').trim());
      if (cDt >= 0) { const d = parseFloat(String(x[cDt]).replace(',', '.')); if (d) r.dt = d; }
      n++; }
    nguonInfo = `Google Sheet · ${n} căn · cập nhật ${new Date().toLocaleTimeString('vi-VN')}`; return true;
  } catch (e) { console.warn('Không đọc được Google Sheet:', e); nguonInfo = 'Không đọc được Google Sheet – đang dùng dữ liệu trong file'; return false; }
}
await napSheet();
const DAI_DIEN_HINH = Object.fromEntries(Object.entries(cfg.mat_bang_tang || {}).map(([id, v]) => [id, v.tang]));
const hasPlan = (id, f) => !!CAN[id] && !!DAI_DIEN_HINH[id] && f >= DAI_DIEN_HINH[id][0] && f <= DAI_DIEN_HINH[id][1] && !((cfg.mat_bang_tang[id].bo_qua || []).includes(f));
const CHUA_CONG_BO = cfg.toa_khoa || [];   // toà bị khoá: sửa trong data/cau-hinh.json

// ---------- cao độ sàn (SỐ TẠM, xem data/cau-hinh.json) ----------
const H = cfg.cao_tang_TAM;
function floorHeight(i) { // i: 1..N
  if (i === 1) return H.tang_1;
  if (i <= 4) return H.tang_2_4;
  if (i === 5) return H.tang_5;
  return H.tang_dien_hinh;
}
function elev(i) { let e = 0; for (let k = 1; k < i; k++) e += floorHeight(k); return e; } // cao độ sàn tầng i

// ---------- neo & căn chỉnh ----------
const MAC_DINH = { lng: cfg.ghim.lng, lat: cfg.ghim.lat, xoay: cfg.xoay_them_do };
let neo = Object.assign({}, MAC_DINH, JSON.parse(localStorage.getItem('lpp_neo') || '{}'));
const dMet = { lat: 111320, lng: () => 111320 * Math.cos(neo.lat * Math.PI / 180) };

// ---------- bản đồ (OpenFreeMap: dùng thương mại được, tự có dòng ghi nguồn) ----------
const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [neo.lng, neo.lat], zoom: 17.2, pitch: 60, bearing: 0, maxPitch: 85,
  canvasContextAttributes: { antialias: true }
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
window.__map = map;

// ---------- Three.js ----------
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera();
const group = new THREE.Group(); scene.add(group);
scene.add(new THREE.AmbientLight(0xffffff, 1.5));
const sun = new THREE.DirectionalLight(0xfff2d8, 1.5); sun.position.set(-150, 250, 120); scene.add(sun);

function fasadeTexture(tone) {
  const c = document.createElement('canvas'); c.width = 128; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = tone; g.fillRect(0, 0, 128, 96);
  // ô kính
  g.fillStyle = '#7f98ab'; g.fillRect(18, 14, 92, 56);
  g.fillStyle = '#a9c0d0'; g.fillRect(18, 14, 92, 18);
  g.strokeStyle = tone; g.lineWidth = 3; g.beginPath(); g.moveTo(64, 14); g.lineTo(64, 70); g.stroke();
  // sàn / lan can
  g.fillStyle = '#b9ad98'; g.fillRect(0, 84, 128, 12);
  g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(0, 84, 128, 2);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
const tones = { A: '#e6dccb', B: '#e2d6c2', C: '#e8dccb', D: '#dfd3bf' };
const MODULE = 3.6; // mét ngang mỗi ô kính
const towers = {};   // id -> {mesh, pts, n, hl}

for (const [id, t] of Object.entries(vien.towers).sort((a, b) => a[0].localeCompare(b[0]))) {
  const n = cfg.toa[id].so_tang;
  const P = t.pts; // [x(Đông), z(Nam)]
  const pos = [], uv = [], idx = [];
  let v = 0;
  for (let f = 1; f <= n; f++) {
    const y0 = elev(f), y1 = y0 + floorHeight(f);
    let run = 0;
    for (let k = 0; k < P.length; k++) {
      const a = P[k], b = P[(k + 1) % P.length];
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
      pos.push(a[0], y0, a[1], b[0], y0, b[1], b[0], y1, b[1], a[0], y1, a[1]);
      const u0 = run / MODULE, u1 = (run + L) / MODULE; run += L;
      uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
      idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  const wall = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: fasadeTexture(tones[id]), side: THREE.DoubleSide }));
  wall.userData = { id };
  group.add(wall);

  const shape = new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1])));
  // mái
  const roofG = new THREE.ShapeGeometry(shape); roofG.rotateX(-Math.PI / 2);
  const roof = new THREE.Mesh(roofG, new THREE.MeshLambertMaterial({ color: 0xbfb6a6, side: THREE.DoubleSide }));
  roof.position.y = elev(n + 1); roof.userData = { id, roof: true }; group.add(roof);
  // sàn tầng được chọn (vàng, trong suốt)
  const hlG = new THREE.ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false }); hlG.rotateX(-Math.PI / 2);
  const hl = new THREE.Mesh(hlG, new THREE.MeshBasicMaterial({ color: 0xffb400, transparent: true, opacity: .55, depthWrite: false }));
  hl.visible = false; group.add(hl);
  const ghost = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xb9c7d6, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
  ghost.visible = false; group.add(ghost);
  towers[id] = { wall, roof, hl, ghost, pts: P, n, center: t.center };
}

// ---------- khối đế tầng 1–5 liền nhau (hình TẠM, cần đối chiếu mặt bằng tầng 5) ----------
{
  const P = vien.de.pts, top = elev(6);
  const c = document.createElement('canvas'); c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#efe9dd'; g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#f6c97a'; g.fillRect(6, 22, 116, 74);      // kính sáng đèn tầng đế
  g.fillStyle = '#d9a859'; g.fillRect(6, 22, 116, 14);
  g.fillStyle = '#efe9dd'; for (let x = 6; x < 122; x += 29) g.fillRect(x, 22, 4, 74);
  const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
  const pos = [], uv = [], idx = []; let v = 0, nA = 0;
  for (let k = 0; k < P.length; k++) {
    const a = P[k], b = P[(k + 1) % P.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
    pos.push(a[0], 0, a[1], b[0], 0, b[1], b[0], top, b[1], a[0], top, a[1]);
    uv.push(0, 0, L / 6, 0, L / 6, 1, 0, 1); idx.push(v, v + 1, v + 2, v, v + 2, v + 3); v += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx); geo.computeVertexNormals();
  group.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex, side: THREE.DoubleSide })));
  const sh = new THREE.Shape(P.map(p => new THREE.Vector2(p[0], -p[1])));
  const rg = new THREE.ShapeGeometry(sh); rg.rotateX(-Math.PI / 2);
  const deck = new THREE.Mesh(rg, new THREE.MeshLambertMaterial({ color: 0xa9bf9c, side: THREE.DoubleSide }));
  deck.position.y = top + 0.05; group.add(deck);
}

// ---------- lớp custom MapLibre ----------
let renderer, mercOrigin, mscale;
function updateOrigin() {
  mercOrigin = maplibregl.MercatorCoordinate.fromLngLat([neo.lng, neo.lat], 0);
  mscale = mercOrigin.meterInMercatorCoordinateUnits();
  group.rotation.y = -neo.xoay * Math.PI / 180; // xoay thuận chiều kim đồng hồ khi nhìn từ trên
}
const layer = {
  id: 'toa-3d', type: 'custom', renderingMode: '3d',
  onAdd(m, gl) {
    renderer = new THREE.WebGLRenderer({ canvas: m.getCanvas(), context: gl, antialias: true });
    renderer.autoClear = false; renderer.localClippingEnabled = true; updateOrigin();
  },
  render(gl, args) {
    const m4 = new THREE.Matrix4().fromArray(args.defaultProjectionData ? args.defaultProjectionData.mainMatrix : args);
    const l = new THREE.Matrix4().makeTranslation(mercOrigin.x, mercOrigin.y, mercOrigin.z)
      .scale(new THREE.Vector3(mscale, -mscale, mscale))
      .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
    camera.projectionMatrix = m4.multiply(l);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    renderer.resetState(); renderer.render(scene, camera);
  }
};
map.on('load', () => map.addLayer(layer));

// ---------- góc nhìn dựng sẵn ----------
const bearing = { nam: 0, dong: -90, bac: 180, tay: 90 }; // bearing = hướng camera nhìn tới; nhìn TỪ Nam = nhìn về Bắc = 0
const views = {
  tong: { center: [neo.lng, neo.lat], zoom: 17.0, pitch: 58, bearing: -25 },
  nam: { zoom: 17.2, pitch: 62, bearing: bearing.nam },
  dong: { zoom: 17.2, pitch: 62, bearing: bearing.dong },
  bac: { zoom: 17.2, pitch: 62, bearing: bearing.bac },
  tay: { zoom: 17.2, pitch: 62, bearing: bearing.tay },
  tren: { zoom: 17.0, pitch: 0, bearing: 0 }
};
document.querySelectorAll('#views button').forEach(b => b.onclick = () => {
  const v = views[b.dataset.v];
  map.flyTo({ center: v.center || towerLngLat(cur || null) || [neo.lng, neo.lat], zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: 1400 });
});

// ---------- xoay 360° ----------
let orbit = null;
function stopOrbit() { if (orbit) { cancelAnimationFrame(orbit); orbit = null; $('#orb').classList.remove('on'); } }
function spin(d) { stopOrbit(); map.easeTo({ bearing: map.getBearing() + d, duration: 500 }); }
document.querySelector('#rl').onclick = () => spin(-45);
document.querySelector('#rr').onclick = () => spin(45);
document.querySelector('#orb').onclick = () => {
  if (orbit) return stopOrbit();
  $('#orb').classList.add('on');
  let last = performance.now();
  const tick = now => { map.setBearing(map.getBearing() + (now - last) * 0.012); last = now; orbit = requestAnimationFrame(tick); };
  orbit = requestAnimationFrame(tick);
};
map.on('mousedown', stopOrbit); map.on('touchstart', stopOrbit);
map.touchZoomRotate.enableRotation(); map.dragRotate.enable();

function towerLngLat(id) {
  if (!id) return null;
  const [x, z] = towers[id].center;
  return [neo.lng + x / dMet.lng(), neo.lat - z / dMet.lat];
}

// ---------- chọn toà / tầng ----------
let cur = null, floor = 1;
const tb = $('#towers');
for (const id of Object.keys(towers)) {
  const b = document.createElement('button'); b.textContent = id; if (CHUA_CONG_BO.includes(id)) { b.classList.add('lock'); b.title = 'Chưa công bố'; } b.onclick = () => selectTower(id, true); tb.appendChild(b);
}
function selectTower(id, fly) {
  if (CHUA_CONG_BO.includes(id)) return toast('Toà ' + id + ' chưa công bố – tạm thời chưa xem chi tiết');
  cur = id; if (planMode && !hasPlan(id, floor)) exitPlan(); const T = towers[id];
  [...tb.children].forEach(b => b.classList.toggle('on', b.textContent === id));
  const s = $('#floor'); s.disabled = false; s.max = T.n; if (floor > T.n) floor = T.n; s.value = floor;
  $('#tname').textContent = 'Toà ' + id;
  $('#tmeta').textContent = T.n + ' tầng · ' + cfg.toa[id].so_can + ' căn';
  setFloor(floor);
  if (fly) map.flyTo({ center: towerLngLat(id), zoom: 17.5, pitch: 60, bearing: map.getBearing(), duration: 1200 });
}
function setFloor(f) {
  if (!cur) return;
  const T = towers[cur]; floor = Math.max(1, Math.min(T.n, f)); $('#floor').value = floor;
  for (const [id, t] of Object.entries(towers)) t.hl.visible = (id === cur);
  T.hl.position.y = elev(floor); T.hl.scale.y = floorHeight(floor) + 0.05;
  $('#fmeta').innerHTML = `<b>Tầng ${floor}</b> · sàn cao ${elev(floor).toFixed(1)} m (số tạm)` +
    (DAI_DIEN_HINH[cur] && !hasPlan(cur, floor) ? '<br><small>Tầng này chưa có mặt bằng trong tài liệu</small>' : '');
  updatePlan();
  map.triggerRepaint();
}
$('#floor').oninput = e => setFloor(+e.target.value);
$('#up').onclick = () => setFloor(floor + 1);
$('#dn').onclick = () => setFloor(floor - 1);

// ---------- mặt bằng tầng + căn hộ ----------
let planMode = false, selUnit = null;
const planGroup = new THREE.Group(); group.add(planGroup);
const unitMeshes = [], planMeshes = {};
const texLoader = new THREE.TextureLoader();
for (const id of Object.keys(CAN)) {
  const [tl, tr, br, bl] = mb[id].corners;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([tl[0], 0, tl[1], tr[0], 0, tr[1], br[0], 0, br[1], bl[0], 0, bl[1]], 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 1, 0, 0, 0], 2));
  g.setIndex([0, 2, 1, 0, 3, 2]);
  const tex = texLoader.load(mb[id].file, () => map.triggerRepaint()); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, transparent: true, side: THREE.DoubleSide }));
  m.visible = false; planGroup.add(m); planMeshes[id] = m;
  for (const u of CAN[id]) {
    const sh = new THREE.Shape(u.pts.map(p => new THREE.Vector2(p[0], -p[1])));
    const ug = new THREE.ShapeGeometry(sh); ug.rotateX(-Math.PI / 2);
    const um = new THREE.Mesh(ug, new THREE.MeshBasicMaterial({ color: 0xffb400, transparent: true, opacity: 0.0, depthWrite: false, side: THREE.DoubleSide }));
    um.visible = false; um.userData = { tw: id, unit: u.unit, type: u.type, pts: u.pts };
    planGroup.add(um); unitMeshes.push(um);
  }
}
const clip = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0);
const clipUp = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function updatePlan() {
  const btn = $('#planbtn');
  btn.hidden = !(cur && DAI_DIEN_HINH[cur] && hasPlan(cur, floor));
  btn.textContent = 'Xem mặt bằng tầng ' + floor;
}
// ---- cửa sổ mặt bằng 2D: bấm tầng là ra mặt bằng tầng đó
function openPlan(keep) { if (!cur || !hasPlan(cur, floor)) return; if (keep !== true) { selUnit = null; $('#card').hidden = true; } $('#plan').hidden = false; renderPlan(); }
function renderPlan() {
  const [tl, tr, br, bl] = mb[cur].corners, e1 = [tr[0] - tl[0], tr[1] - tl[1]], e2 = [bl[0] - tl[0], bl[1] - tl[1]];
  const L1 = Math.hypot(...e1), L2 = Math.hypot(...e2), S = 20;
  $('#ptitle').textContent = `Toà ${cur} · Tầng ${floor}`;
  const img = $('#pimg'); if (!img.src.endsWith(mb[cur].file)) img.src = mb[cur].file;
  const svg = $('#psvg'); svg.setAttribute('viewBox', `0 0 ${L1 * S} ${L2 * S}`); svg.setAttribute('preserveAspectRatio', 'none');
  svg.innerHTML = ''; const cnt = {};
  for (const u of unitMeshes.filter(m => m.userData.tw === cur)) {
    const pts = u.userData.pts.map(p => { const d = [p[0] - tl[0], p[1] - tl[1]]; return [((d[0] * e1[0] + d[1] * e1[1]) / (L1 * L1)) * L1 * S, ((d[0] * e2[0] + d[1] * e2[1]) / (L2 * L2)) * L2 * S].join(','); }).join(' ');
    const pg = document.createElementNS('http://www.w3.org/2000/svg', 'polygon'); pg.setAttribute('points', pts);
    const rowU = bangHang[unitCode(u.userData)], k = ttOf(rowU); cnt[k] = (cnt[k] || 0) + 1;
    pg.style.fill = `rgba(${TT[k].c},${k === 'none' ? 0.18 : 0.42})`; pg.style.stroke = `rgba(${TT[k].c},.9)`;
    pg.style.strokeWidth = u === selUnit ? 5 : 2;
    if (u === selUnit) pg.classList.add('sel');
    pg.onclick = () => { selUnit = u; renderPlan(); showCard(); };
    svg.appendChild(pg);
  }
  $('#legend').innerHTML = ['con', 'giu', 'ban', 'none'].map(k => `<span><i style="background:rgba(${TT[k].c},.8)"></i>${TT[k].t}${cnt[k] ? ' (' + cnt[k] + ')' : ''}</span>`).join('') + `<small>${nguonInfo}</small>`;
  if (selUnit && selUnit.userData.tw === cur) showCard(); else { selUnit = null; $('#card').hidden = true; }
}
function stepFloor(d) {
  let f = floor + d; const T = towers[cur];
  while (f >= 1 && f <= T.n && !hasPlan(cur, f)) f += d;
  if (f < 1 || f > T.n) return toast('Không còn tầng có mặt bằng theo hướng này');
  setFloor(f); renderPlan();
}
$('#pdn').onclick = () => stepFloor(-1); $('#pup').onclick = () => stepFloor(1);
$('#pclose').onclick = () => { $('#plan').hidden = true; };
function exitPlan() { planMode = false; selUnit = null; updatePlan(); }
$('#planbtn').onclick = () => openPlan();

// hướng & điểm đứng ban công (theo cạnh ngoài gần tâm căn nhất)
const inPoly = (p, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { if (((P[i][1] > p[1]) !== (P[j][1] > p[1])) && (p[0] < (P[j][0] - P[i][0]) * (p[1] - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c; } return c; };
function outward(tw, pts) {
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cz = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const P = towers[tw].pts; let best = null;
  for (let i = 0; i < P.length; i++) {
    const a = P[i], b = P[(i + 1) % P.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 3) continue;
    const t = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cz - a[1]) * dz) / (L * L)));
    const qx = a[0] + t * dx, qz = a[1] + t * dz, d = Math.hypot(cx - qx, cz - qz);
    if (!best || d < best.d) best = { d, qx, qz, nx: -dz / L, nz: dx / L };
  }
  if (inPoly([best.qx + best.nx * .5, best.qz + best.nz * .5], P)) { best.nx = -best.nx; best.nz = -best.nz; }
  return { ...best, cx, cz };
}
function rot(x, z) { const th = -neo.xoay * Math.PI / 180; return [x * Math.cos(th) + z * Math.sin(th), -x * Math.sin(th) + z * Math.cos(th)]; }
const toLL = (x, z) => { const [xr, zr] = rot(x, z); return [neo.lng + xr / dMet.lng(), neo.lat - zr / dMet.lat]; };
const bearingOf = (nx, nz) => { const [e, zr] = rot(nx, nz); return (Math.atan2(e, -zr) * 180 / Math.PI + 360) % 360; };
const HUONG = ['Bắc', 'Đông Bắc', 'Đông', 'Đông Nam', 'Nam', 'Tây Nam', 'Tây', 'Tây Bắc'];
const tenHuong = b => HUONG[Math.round(b / 45) % 8];
window.__outward = (tw, unit) => { const u = unitMeshes.find(m => m.userData.tw === tw && m.userData.unit === unit).userData; return tenHuong(bearingOf(...(o => [o.nx, o.nz])(outward(tw, u.pts)))); };

window.__pickUnit = (tw, unit) => { selUnit = unitMeshes.find(m => m.userData.tw === tw && m.userData.unit === unit); renderPlan(); };
function unitCode(u) { const n = u.unit.length === 1 ? '0' + u.unit : u.unit; return `PP/T${u.tw}/${floor}/${n}/${u.type.split(' ')[0]}`; }
const row0 = code => bangHang[code] || {};
function showCard() {
  const u = selUnit.userData, code = unitCode(u), row = bangHang[code], lc = loaiCan[u.type] || { pn: row0(code).pn || '—', dt: row0(code).dt || NaN };
  const o = outward(u.tw, u.pts), hg = tenHuong(bearingOf(o.nx, o.nz));
  $('#ccode').innerHTML = code + ` <span class="badge" style="background:rgba(${TT[ttOf(row)].c},.9)">${TT[ttOf(row)].t}</span>`;
  $('#cinfo').innerHTML = `<span>Loại căn</span><b>${u.type}</b><span>Phòng</span><b>${lc.pn}</b><span>Thông thủy</span><b>${isNaN(lc.dt) ? '—' : lc.dt.toFixed(2) + ' m²'}</b>` +
    `<span>Hướng</span><b>${row ? row.huong : hg + ' (ước tính theo mặt bằng)'}</b>` + (row ? `<span>View</span><b>${row.view}</b>` : '');
  $('#cimg').style.display = lc.layout ? '' : 'none'; if (lc.layout) $('#cimg').src = lc.layout; $('#card').hidden = false;
}
$('#cclose').onclick = () => { selUnit = null; renderPlan(); };
$('#cimg').onclick = () => window.open($('#cimg').src, '_blank');

// ---------- view ban công (minh hoạ) ----------
let saved = null;
$('#balc').onclick = () => {
  const u = selUnit.userData, o = outward(u.tw, u.pts), y = elev(floor) + 1.6;
  const eye = toLL(o.qx + o.nx * 0.8, o.qz + o.nz * 0.8), bR = bearingOf(o.nx, o.nz) * Math.PI / 180;
  const tgt = [eye[0] + Math.sin(bR) * 220 / dMet.lng(), eye[1] + Math.cos(bR) * 220 / dMet.lat];
  saved = { center: map.getCenter(), zoom: map.getZoom(), pitch: map.getPitch(), bearing: map.getBearing() };
  $('#plan').hidden = true; $('#bh').hidden = true; document.body.classList.remove('bh-open'); $('#panel').style.display = 'none'; $('#views').style.display = 'none'; $('#rot').style.display = 'none'; $('#exitview').hidden = false;
  toast('Hình minh hoạ: nhà xung quanh là khối từ dữ liệu bản đồ, chưa phải ảnh thật');
  // đặt camera đúng tầm mắt: đứng ở 'eye' cao y mét, nhìn ra ngoài theo hướng bR
  const maxP = 84 * Math.PI / 180, D = Math.min(300, y * Math.tan(maxP)), p = Math.atan(D / y), d = Math.hypot(D, y);
  const H = map.getCanvas().clientHeight, mpp0 = 78271.517 * Math.cos(eye[1] * Math.PI / 180);
  const z = Math.log2(1.5 * H * mpp0 / d);
  const ctr = [eye[0] + Math.sin(bR) * D / dMet.lng(), eye[1] + Math.cos(bR) * D / dMet.lat];
  map.stop(); map.jumpTo({ center: ctr, zoom: z, pitch: p * 180 / Math.PI, bearing: bR * 180 / Math.PI });
};
$('#exitview').onclick = () => {
  $('#panel').style.display = ''; $('#views').style.display = ''; $('#rot').style.display = ''; $('#exitview').hidden = true;
  if (saved) map.jumpTo(saved);
};
let tt; function toast(m) { const e = $('#toast'); e.textContent = m; e.hidden = false; clearTimeout(tt); tt = setTimeout(() => e.hidden = true, 3500); }

// bấm vào bản đồ
const ray = new THREE.Raycaster();
function rayFrom(e) {
  const c = map.getCanvas(), x = e.point.x / c.clientWidth * 2 - 1, y = -(e.point.y / c.clientHeight) * 2 + 1;
  const inv = camera.projectionMatrixInverse;
  const a = new THREE.Vector3(x, y, -1).applyMatrix4(inv), b = new THREE.Vector3(x, y, 1).applyMatrix4(inv);
  ray.set(a, b.sub(a).normalize()); ray.far = 1e6; scene.updateMatrixWorld(true);
}
map.on('click', e => {
  if (!renderer) return;
  rayFrom(e);
  if (planMode) {
    const hit = ray.intersectObjects(unitMeshes.filter(m => m.visible), false)[0];
    if (hit) { selUnit = hit.object; updatePlan(); return; }
  }
  if (planMode) return;
  const hit = ray.intersectObjects([...Object.values(towers).flatMap(t => [t.wall, t.roof])], false)[0];
  if (!hit) return;
  const id = hit.object.userData.id, yy = hit.point.y;
  if (CHUA_CONG_BO.includes(id)) return toast('Toà ' + id + ' chưa công bố – tạm thời chưa xem chi tiết');
  let f = 1; while (f < towers[id].n && elev(f + 1) <= yy) f++;
  const now = performance.now(), dup = lastTap && now - lastTap.t < 400 && lastTap.id === id;   // bấm đúp
  floor = dup ? lastTap.f : f; selectTower(id, false);
  if (dup) { lastTap = null; $('#tip').hidden = true; if (hasPlan(id, floor)) openPlan(); else toast('Tầng ' + floor + ' chưa có mặt bằng trong tài liệu'); return; }
  lastTap = { t: now, id, f };
  const tip = $('#tip'); tip.innerHTML = `<b>Toà ${id} · Tầng ${floor}</b><br><small>${hasPlan(id, floor) ? 'Bấm đúp để xem mặt bằng' : 'Chưa có mặt bằng tầng này'}</small>`;
  tip.style.left = e.point.x + 'px'; tip.style.top = e.point.y + 'px'; tip.hidden = false;
  clearTimeout(tipT); tipT = setTimeout(() => tip.hidden = true, 3000);
});
let lastTap = null, tipT;
map.doubleClickZoom.disable();

// ---------- căn chỉnh vị trí ----------
function luuNeo() {
  localStorage.setItem('lpp_neo', JSON.stringify(neo)); updateOrigin(); map.triggerRepaint();
  $('#calout').textContent = `"ghim": { "lat": ${neo.lat.toFixed(7)}, "lng": ${neo.lng.toFixed(7)} },\n"xoay_them_do": ${neo.xoay}`;
}
$('#calbtn').onclick = () => { const c = $('#cal'); c.hidden = !c.hidden; luuNeo(); };
document.querySelectorAll('#cal [data-d]').forEach(b => b.onclick = () => {
  const [dx, dy] = b.dataset.d.split(',').map(Number), st = +$('#step').value;
  neo.lng += dx * st / dMet.lng(); neo.lat -= dy * st / dMet.lat; luuNeo();
});
document.querySelectorAll('#cal [data-r]').forEach(b => b.onclick = () => { neo.xoay += +b.dataset.r * (+$('#step').value > 5 ? 2 : 0.5); luuNeo(); });
$('#calreset').onclick = () => { localStorage.removeItem('lpp_neo'); neo = Object.assign({}, MAC_DINH); luuNeo(); };

// ---------- bảng hàng (cột phải): bấm dòng → hiện vị trí căn trên toà + thông tin ----------
const fmt = n => n.toLocaleString('vi-VN');
const COLS = [['code', 'Mã căn/Unit'], ['tinh_trang', 'Tình trạng'], ['toa', 'Tòa'], ['tang', 'Tầng'], ['loai', 'Loại căn'], ['pn', 'Số PN'], ['view', 'View'], ['huong', 'Hướng'],
  ['dt', 'Thông thủy (m²)'], ['gia_niem_yet', 'Giá niêm yết (gồm VAT, chưa KPBT)'], ['gia_tttd', 'Giá TTTĐ (gồm VAT, chưa KPBT)'], ['gia_giang', 'Giá TT Giãn (gồm VAT, chưa KPBT)'], ['profile', 'Profile'], ['ptg', 'PTG']];
let sortK = 'stt', sortD = 1, selRow = null, marker = null;
const linkCell = (r, k) => r[k] ? `<a href="${r[k]}" target="_blank" onclick="event.stopPropagation()">Mở</a>` : '<span style="color:#aaa">chưa có</span>';
function renderTable() {
  const q = $('#bhq').value.trim().toLowerCase(), tw = $('#bht').value;
  let rows = bangHangArr.filter(r => (!tw || r.toa === tw) && (!$('#bhs').value || ttOf(r) === $('#bhs').value) && (!q || [r.code, r.view, r.huong, r.loai, r.pn].join(' ').toLowerCase().includes(q)));
  rows.sort((a, b) => (a[sortK] > b[sortK] ? 1 : a[sortK] < b[sortK] ? -1 : 0) * sortD);
  $('#bhcount').textContent = rows.length + '/' + bangHangArr.length + ' căn';
  $('#bhtable thead').innerHTML = '<tr>' + COLS.map(([k, n]) => `<th data-k="${k}">${n}</th>`).join('') + '</tr>';
  $('#bhtable tbody').innerHTML = rows.map(r => `<tr data-c="${r.code}" class="${selRow === r.code ? 'sel' : ''}"><td>${r.code}</td><td><span class="badge" style="background:rgba(${TT[ttOf(r)].c},.9)">${TT[ttOf(r)].t}</span></td><td>${r.toa}</td><td>${r.tang}</td><td>${r.loai}</td><td>${r.pn}</td><td>${r.view}</td><td>${r.huong}</td>` +
    `<td class="num">${r.dt.toFixed(2)}</td><td class="num">${fmt(r.gia_niem_yet)}</td><td class="num">${fmt(r.gia_tttd)}</td><td class="num">${fmt(r.gia_giang)}</td><td>${linkCell(r, 'profile')}</td><td>${linkCell(r, 'ptg')}</td></tr>`).join('');
  document.querySelectorAll('#bhtable th').forEach(th => th.onclick = () => { const k = th.dataset.k; sortD = (sortK === k) ? -sortD : 1; sortK = k; renderTable(); });
  document.querySelectorAll('#bhtable tbody tr').forEach(tr => tr.onclick = () => selectRow(bangHang[tr.dataset.c]));
}
const padBH = () => innerWidth > 760 ? { right: Math.min(660, innerWidth), top: 0, bottom: 0, left: 0 } : { bottom: innerHeight * 0.64, top: 0, left: 0, right: 0 };
function clearMarker() { if (marker) { group.remove(marker); marker.geometry.dispose(); marker = null; } }
function placeMarker(um, f) {
  clearMarker();
  const P = um.userData.pts, cx = P.reduce((s, p) => s + p[0], 0) / P.length, cz = P.reduce((s, p) => s + p[1], 0) / P.length;
  const sh = new THREE.Shape(P.map(p => new THREE.Vector2(cx + (p[0] - cx) * 1.02, -(cz + (p[1] - cz) * 1.02))));
  const g = new THREE.ExtrudeGeometry(sh, { depth: floorHeight(f), bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  marker = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0xe53935, transparent: true, opacity: 0.6, depthTest: false }));
  marker.renderOrder = 10; marker.position.y = elev(f);
  const ed = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0xffe082, depthTest: false })); ed.renderOrder = 11; marker.add(ed);
  group.add(marker); map.triggerRepaint();
}
function selectRow(r) {
  selRow = r.code; const [, tw, f, u] = r.code.split('/'), unit = u.replace(/^0/, '');
  floor = +f; cur = null;
  const lockedT = CHUA_CONG_BO.includes(tw.slice(1)) || !CAN[tw.slice(1)];
  if (!lockedT) selectTower(tw.slice(1), false); else { clearMarker(); toast('Toà ' + tw.slice(1) + ' chưa mở xem 3D – chỉ hiện thông tin bảng hàng'); }
  selUnit = unitMeshes.find(m => m.userData.tw === tw.slice(1) && m.userData.unit === unit);
  if (selUnit && !lockedT) placeMarker(selUnit, floor);
  if (!lockedT) map.flyTo({ center: towerLngLat(cur), zoom: 17.3, pitch: 55, padding: padBH(), duration: 1200 });
  renderTable(); document.querySelector('#bhtable tr.sel')?.scrollIntoView({ block: 'nearest' });
  const lc = loaiCan[r.loai] || {};
  $('#bhdetail').hidden = false;
  $('#bhdetail').innerHTML = `<h4>${r.code} <span class="badge" style="background:rgba(${TT[ttOf(r)].c},.9)">${TT[ttOf(r)].t}</span></h4><div class="g"><span>Toà / Tầng</span><b>${r.toa} · tầng ${r.tang}${+f !== r.tang ? ' <small style="color:#c33">(mã căn ghi tầng ' + f + ')</small>' : ''}</b>` +
    `<span>Loại căn</span><b>${r.loai} · ${r.pn}</b><span>View · Hướng</span><b>${r.view} · ${r.huong}</b><span>Thông thủy</span><b>${r.dt.toFixed(2)} m²</b>` +
    `<span>Giá niêm yết</span><b>${fmt(r.gia_niem_yet)} đ</b><span>Giá TTTĐ</span><b>${fmt(r.gia_tttd)} đ</b><span>Giá TT Giãn</span><b>${fmt(r.gia_giang)} đ</b></div>` +
    `<div style="font-size:11px;color:#888;margin-top:2px">Giá gồm VAT, chưa KPBT</div>` +
    `<div class="links">${r.profile ? `<a href="${r.profile}" target="_blank">📄 Profile</a>` : '<em>Profile: chưa có</em>'}${r.ptg ? `<a href="${r.ptg}" target="_blank">🧮 Phiếu tính giá</a>` : `<em>Phiếu tính giá: chưa có file</em>`}</div>` +
    `<div class="acts"><button id="dplan">Xem mặt bằng tầng</button><button id="dbal">Xem từ ban công (minh hoạ)</button></div>` + (lc.layout ? `<img src="${lc.layout}" alt="Layout">` : '');
  $('#dplan').onclick = () => openPlan(true); $('#dbal').onclick = () => $('#balc').click();
}
function openBH() { $('#bh').hidden = false; document.body.classList.add('bh-open'); renderTable(); }
function closeBH() { $('#bh').hidden = true; document.body.classList.remove('bh-open'); clearMarker(); map.easeTo({ padding: { top: 0, bottom: 0, left: 0, right: 0 }, duration: 600 }); }
$('#bhbtn').onclick = openBH; $('#bhclose').onclick = closeBH;
$('#bht').innerHTML = '<option value="">Tất cả toà</option>' + [...new Set(bangHangArr.map(r => r.toa))].sort().map(x => `<option>${x}</option>`).join('');
$('#bhs').onchange = renderTable;
$('#bhq').oninput = renderTable; $('#bht').onchange = renderTable;

// ---------- điều khiển bằng chuột: kéo trái = xoay/nghiêng, kéo phải = di chuyển, lăn = zoom ----------
{
  const cont = map.getCanvasContainer();
  let mode = null, lx = 0, ly = 0;
  cont.addEventListener('contextmenu', e => e.preventDefault());
  cont.addEventListener('mousedown', e => {
    if (e.ctrlKey || e.metaKey) return;                       // giữ nguyên thao tác mặc định của bản đồ
    if (e.button === 0 && !e.shiftKey) { mode = 'rot'; map.dragPan.disable(); }
    else if (e.button === 2 || (e.button === 0 && e.shiftKey)) { mode = 'pan'; map.dragRotate.disable(); map.dragPan.disable(); }
    else return;
    lx = e.clientX; ly = e.clientY; stopOrbit();
  }, true);
  window.addEventListener('mousemove', e => {
    if (!mode) return;
    const dx = e.clientX - lx, dy = e.clientY - ly; lx = e.clientX; ly = e.clientY;
    if (mode === 'rot') map.jumpTo({ bearing: map.getBearing() - dx * 0.4, pitch: Math.max(0, Math.min(85, map.getPitch() - dy * 0.3)) });
    else map.panBy([-dx, -dy], { animate: false });
  });
  window.addEventListener('mouseup', () => { if (!mode) return; mode = null; map.dragPan.enable(); map.dragRotate.enable(); });
  map.scrollZoom.enable(); map.scrollZoom.setWheelZoomRate(1 / 250);
}

// tự làm mới từ Google Sheet
if (cfg.nguon_du_lieu && cfg.nguon_du_lieu.google_sheet_csv) setInterval(async () => {
  if (await napSheet()) { if (!$('#bh').hidden) renderTable(); if (!$('#plan').hidden) renderPlan(); }
}, (cfg.nguon_du_lieu.lam_moi_giay || 300) * 1000);
