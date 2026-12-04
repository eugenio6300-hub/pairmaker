/* state.js - 상태, 블록 종류, 실행 취소, 저장 */
window.PM = window.PM || {};
(function (PM) {
  const KEY = 'pairtle-maker-proto-v1';

  // 블록 종류. size = 글자 기본 크기(칸 40px 기준)
  PM.TYPES = {
    img:    { label: '이미지', group: '이미지', kind: 'image' },
    text_l: { label: '큰 텍스트', group: '텍스트', size: 28, kind: 'text' },
    text_m: { label: '중간 텍스트', group: '텍스트', size: 18, kind: 'text' },
    text_s: { label: '작은 텍스트', group: '텍스트', size: 12, kind: 'text' },
    text_bubble: { label: '말풍선', group: '텍스트', size: 16, kind: 'text', bubble: true },
    tl_h:   { label: '타임라인 가로', group: '연표', kind: 'timeline' },
    tl_v:   { label: '타임라인 세로', group: '연표', kind: 'timeline' },
    color:  { label: '이미지 + 포인트 컬러', group: '컬러', kind: 'color' }
  };

  PM.MAX = 20;
  PM.state = { cols: 8, rows: 10, blocks: [], bg: '#ffffff', gap: 0, radius: 0, theme: 'mono', style: 'modern', shadow: 0, font: 'sys' };
  PM.palette = [];       // 최근에 쓴 색 (최대 16개)
  PM.imgs = {};          // 이미지 데이터는 스냅샷에서 빼서 따로 보관
  PM.sel = null;
  PM.hist = [];
  PM.hi = -1;

  PM.uid = () => 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

  PM.newBlock = function (type, x, y, w, h) {
    const t = PM.TYPES[type];
    const b = {
      id: PM.uid(), type, x, y, w, h,
      border: '#2b2b2b', bw: 2, fill: '#ffffff', color: '#222222', font: '', bs: PM.state.bs || 'solid'
    };
    if (t.kind === 'text') Object.assign(b, { text: '', align: 'center', valign: 'middle', bold: false, italic: false, underline: false, hl: '', size: t.size });
    if (t.bubble) b.tail = 'bl';
    if (t.kind === 'image') Object.assign(b, { imgKey: null, cap: '', capPos: 'br', capSize: 9, capColor: '#ffffff', capBg: true });
    if (t.kind === 'timeline') Object.assign(b, { items: [{ d: '2000', t: '태어남' }, { d: '2015', t: '여행 시작' }, { d: '2024', t: '지금' }] });
    if (t.kind === 'color') Object.assign(b, { cap: '', capPos: 'br', capSize: 9, capColor: '#ffffff', capBg: true, imgKey: null, split: 75, count: 5, colors: ['#e76f51', '#f4a261', '#e9c46a', '#2a9d8f', '#264653'] });
    return b;
  };

  // 예전 저장본에 없는 항목을 채움
  PM.fix = function (s) {
    (s.blocks || []).forEach(b => { if (/^img_[hvs]$/.test(b.type)) b.type = 'img'; });   // 예전 저장본: 가로/세로/정사각 이미지 → 이미지
    if (!s.bg) s.bg = '#ffffff';
    s.gap = s.gap || 0; s.radius = s.radius || 0; s.theme = s.theme || 'mono'; s.style = s.style || 'modern'; s.shadow = s.shadow || 0; s.font = s.font || 'sys';
    s.userThemes = s.userThemes || [];
    s.bgType = s.bgType || 'color'; s.bg2 = s.bg2 || '#cfd8ff'; if (s.bgAngle == null) s.bgAngle = 160;
    return s;
  };

  // 이미지 자르기 값(확대 z, 보이는 위치 x·y = 0~1), 타임라인 점 위치(%)
  PM.cropOf = b => Object.assign({ z: 1, x: 0.5, y: 0.5 }, b.crop || {});
  PM.tlPos = (b, i) => b.items[i].p != null ? b.items[i].p : (i + 0.5) / b.items.length * 100;

  PM.useColor = function (c) {
    c = String(c).toLowerCase();
    PM.palette = [c].concat(PM.palette.filter(x => x !== c)).slice(0, 16);
    try { localStorage.setItem(KEY + '-palette', JSON.stringify(PM.palette)); } catch (e) { }
  };

  PM.load = function (s) {
    const keep = PM.state && PM.state.userThemes;
    s = JSON.parse(JSON.stringify(s));
    if ((!s.userThemes || !s.userThemes.length) && keep) s.userThemes = keep;     // 템플릿·예시를 불러와도 내 테마는 남김
    PM.state = PM.fix(s);
    PM.sel = null;
  };

  PM.save = function () {
    try { localStorage.setItem(KEY, JSON.stringify({ state: PM.state, imgs: PM.imgs })); } catch (e) { /* 용량 초과 등은 무시 */ }
  };

  PM.restore = function () {
    try { PM.palette = JSON.parse(localStorage.getItem(KEY + '-palette') || '[]'); } catch (e) { }
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return false;
      const d = JSON.parse(raw);
      if (!d.state || !Array.isArray(d.state.blocks)) return false;
      PM.state = PM.fix(d.state); PM.imgs = d.imgs || {};
      return true;
    } catch (e) { return false; }
  };

  // 변경이 끝났을 때 호출: 스냅샷을 쌓고 저장
  PM.commit = function () {
    const s = JSON.stringify(PM.state);
    if (s === PM.hist[PM.hi]) return;
    PM.hist.length = PM.hi + 1;
    PM.hist.push(s);
    if (PM.hist.length > 80) PM.hist.shift();
    PM.hi = PM.hist.length - 1;
    PM.save();
  };

  let timer = null;
  PM.commitSoon = function () { clearTimeout(timer); timer = setTimeout(PM.commit, 500); };

  PM.undo = function () { PM.commit(); if (PM.hi > 0) { PM.hi--; step(); } };
  PM.redo = function () { if (PM.hi < PM.hist.length - 1) { PM.hi++; step(); } };
  function step() {
    PM.state = JSON.parse(PM.hist[PM.hi]);
    if (!PM.get(PM.sel)) PM.sel = null;
    PM.save(); PM.renderAll();
  }

  PM.get = id => PM.state.blocks.find(b => b.id === id);

  PM.toast = function (msg) {
    const el = document.getElementById('toast');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(PM._tt); PM._tt = setTimeout(() => el.classList.remove('on'), 2200);
  };
})(window.PM);
