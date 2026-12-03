/* templates.js - 스타일, 테마 색, 포인트 컬러로 테마 만들기, 템플릿 */
window.PM = window.PM || {};
(function (PM) {
  // 스타일: 테두리 두께, 테두리를 옅은 선(line)으로 쓸지, 둥글기, 여백, 그림자
  PM.STYLES = [
    { id: 'modern', name: '모던 심플', bw: 1, useLine: true, radius: 16, gap: 10, shadow: 0 },
    { id: 'bold',   name: '굵은 테두리 + 그림자', bw: 3, useLine: false, radius: 10, gap: 14, shadow: 5 },
    { id: 'flat',   name: '플랫', bw: 0, useLine: true, radius: 12, gap: 8, shadow: 0 }
  ];
  PM.style = id => PM.STYLES.find(s => s.id === id) || PM.STYLES[0];

  // bg 배경, fill 칸, fill2 이미지 칸, text 글자, accent 강조, on 강조 위 글자, border 진한 선, line 옅은 선
  PM.THEMES = [
    { id: 'bw',     name: '흑백',     bg: '#ffffff', fill: '#ffffff', fill2: '#e9e9e9', text: '#000000', accent: '#000000', on: '#ffffff', border: '#000000', line: '#d6d6d6' },
    { id: 'blue',   name: '파랑',     bg: '#e8f0ff', fill: '#ffffff', fill2: '#cfdcff', text: '#0b1d4d', accent: '#2a5bff', on: '#ffffff', border: '#0b1d4d', line: '#d0dcfa' },
    { id: 'yellow', name: '노랑',     bg: '#fff8d6', fill: '#fffdf0', fill2: '#ffe98a', text: '#2b2400', accent: '#f5c400', on: '#2b2400', border: '#2b2400', line: '#eee2a4' },
    { id: 'mint',   name: '민트',     bg: '#e3f7f1', fill: '#ffffff', fill2: '#bfeede', text: '#0d3b32', accent: '#1fb99a', on: '#062b24', border: '#0d3b32', line: '#cdeee4' },
    { id: 'mono',   name: '모노',     bg: '#f3f2ef', fill: '#ffffff', fill2: '#e4e2dd', text: '#141414', accent: '#141414', on: '#ffffff', border: '#141414', line: '#e2e0db' },
    { id: 'dusk',   name: '더스크',   bg: '#0f1015', fill: '#181a22', fill2: '#262838', text: '#e9e8f0', accent: '#c7b8ff', on: '#14121f', border: '#c7b8ff', line: '#2a2d38' },
    { id: 'sage',   name: '세이지',   bg: '#e7eae1', fill: '#f6f7f2', fill2: '#cfd6c6', text: '#1f2a22', accent: '#3c4a3e', on: '#f6f7f2', border: '#1f2a22', line: '#d3d8cb' },
    { id: 'cobalt', name: '코발트',   bg: '#f1eee8', fill: '#ffffff', fill2: '#dfe4ff', text: '#14161f', accent: '#2f4bff', on: '#ffffff', border: '#14161f', line: '#e4e0d8' },
    { id: 'blush',  name: '블러시',   bg: '#fbeff0', fill: '#ffffff', fill2: '#f6d6dc', text: '#3a1f28', accent: '#e4577a', on: '#ffffff', border: '#3a1f28', line: '#f0d9de' },
    { id: 'sand',   name: '샌드',     bg: '#f6efe4', fill: '#fffaf3', fill2: '#ecdcc4', text: '#2e2520', accent: '#d9693f', on: '#ffffff', border: '#2e2520', line: '#e8dccb' }
  ];
  // 'custom' 은 포인트 컬러로 만든 테마 (state.custom 에 저장)
  PM.theme = id => (id === 'custom' && PM.state.custom) || PM.THEMES.find(t => t.id === id) || (PM.state.userThemes || []).find(t => t.id === id);

  // 현재 테마 + 스타일을 모든 블록에 적용
  PM.applyLook = function () {
    const s = PM.state, t = PM.theme(s.theme) || PM.THEMES[0], st = PM.style(s.style);
    s.bg = t.bg; s.gap = st.gap; s.radius = st.radius; s.shadow = st.shadow;
    s.blocks.forEach(b => {
      const k = PM.TYPES[b.type].kind;
      b.bw = st.bw; b.border = st.useLine ? t.line : t.border; b.color = t.text;
      b.fill = (k === 'image' || k === 'color') ? t.fill2 : t.fill;
      if (b.type === 'text_l') { b.fill = t.accent; b.color = t.on; if (st.useLine) b.border = t.accent; }
    });
  };
  PM.applyTheme = function (t) { PM.state.theme = t.id; PM.applyLook(); };
  PM.applyStyle = function (id) { PM.state.style = id; PM.applyLook(); };

  /* ---------- 포인트 컬러로 테마 만들기 ---------- */
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const hex = a => '#' + a.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
  const mix = (a, b, t) => hex(rgb(a).map((v, i) => v + (rgb(b)[i] - v) * t));
  PM.mix = mix;
  const lum = h => { const [r, g, b] = rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };
  const sat = h => { const c = rgb(h); const mx = Math.max(...c), mn = Math.min(...c); return mx ? (mx - mn) / mx : 0; };

  // 컬러 블록들(페어면 두 블록 모두)의 포인트 컬러를 모음
  PM.pointColors = function () {
    const out = [];
    PM.state.blocks.filter(b => b.type === 'color').forEach(b => b.colors.slice(0, b.count).forEach(c => { if (!out.includes(c)) out.push(c); }));
    return out;
  };

  PM.themeFromColors = function (cols, dark) {
    cols = cols.filter(c => /^#[0-9a-f]{6}$/i.test(c));
    if (!cols.length) return null;
    const byLum = cols.slice().sort((a, b) => lum(a) - lum(b));
    const mid = cols.filter(c => lum(c) > 0.12 && lum(c) < 0.9);
    const accent = (mid.length ? mid : cols).slice().sort((a, b) => sat(b) - sat(a))[0];
    const soft = cols.filter(c => c !== accent && lum(c) < 0.95 && sat(c) > 0.12).sort((a, b) => lum(b) - lum(a));
    const second = soft[0] || accent;
    let ink = byLum[0];
    if (lum(ink) > 0.3) ink = mix(ink, '#000000', 0.65);
    const t = { id: 'custom', name: '포인트 컬러' };
    if (dark) {
      t.bg = mix(ink, '#000000', 0.7); t.fill = mix(ink, '#000000', 0.45); t.fill2 = mix(second, '#000000', 0.55);
      t.text = '#f1f0f4'; t.accent = mix(accent, '#ffffff', 0.25); t.border = t.accent; t.line = mix(t.fill, '#ffffff', 0.12);
    } else {
      t.bg = mix(second, '#ffffff', 0.86); t.fill = mix(t.bg, '#ffffff', 0.7); t.fill2 = mix(second, '#ffffff', 0.55);
      t.text = mix(ink, '#000000', 0.3); t.accent = accent; t.border = t.text; t.line = mix(t.text, t.bg, 0.84);
    }
    t.on = lum(t.accent) > 0.6 ? mix(ink, '#000000', 0.5) : '#ffffff';
    return t;
  };

  PM.useColorsAsTheme = function (dark) {
    const t = PM.themeFromColors(PM.pointColors(), dark);
    if (!t) { PM.toast('포인트 컬러 블록이 없습니다. 먼저 컬러 블록을 추가해 주세요.'); return; }
    PM.state.custom = t; PM.applyTheme(t);
    PM.renderAll(); PM.commit(); PM.toast('포인트 컬러로 전체 테마를 만들었습니다.');
  };

  // 블록 목록: [종류, x, y, 가로칸, 세로칸, 옵션]
  PM.TEMPLATES = [
    { id: 'basic', name: '기본 프로필', cols: 8, rows: 10, theme: 'bw', style: 'modern', blocks: [
      ['text_l', 0, 0, 8, 1, { text: '캐릭터 이름' }],
      ['img', 0, 1, 4, 4],
      ['text_m', 4, 1, 4, 2, { text: '나이 · 직업\n한 줄 소개', align: 'left' }],
      ['text_s', 4, 3, 4, 2, { text: '좋아하는 것, 싫어하는 것, 말버릇을 적어 주세요.', align: 'left' }],
      ['color', 0, 5, 4, 2],
      ['text_s', 4, 5, 4, 2, { text: '성격\n여기에 성격을 적어 주세요.', align: 'left' }],
      ['tl_h', 0, 7, 8, 3]
    ] },
    { id: 'pair', name: '페어 시트', cols: 12, rows: 9, theme: 'dusk', style: 'modern', blocks: [
      ['img', 0, 0, 4, 6],
      ['img', 8, 0, 4, 6],
      ['text_l', 4, 0, 4, 1, { text: 'A × B' }],
      ['text_s', 4, 1, 4, 3, { text: '두 사람의 관계를 적어 주세요.' }],
      ['color', 4, 4, 4, 2],
      ['text_s', 0, 6, 4, 1, { text: 'A 한 줄 소개' }],
      ['text_s', 8, 6, 4, 1, { text: 'B 한 줄 소개' }],
      ['tl_h', 0, 7, 12, 2]
    ] },
    { id: 'pairsq', name: '정사각 페어', cols: 10, rows: 10, theme: 'cobalt', style: 'bold', blocks: [
      ['text_l', 0, 0, 10, 1, { text: '우리 사이', align: 'left' }],
      ['img', 0, 1, 5, 5],
      ['img', 5, 1, 5, 5],
      ['text_s', 0, 6, 5, 2, { text: 'A  이름\n소개', align: 'left' }],
      ['text_s', 5, 6, 5, 2, { text: 'B  이름\n소개', align: 'left' }],
      ['tl_h', 0, 8, 10, 2]
    ] },
    { id: 'tall', name: '세로 카드', cols: 6, rows: 14, theme: 'sage', style: 'flat', blocks: [
      ['img', 0, 0, 6, 6],
      ['text_l', 0, 6, 6, 1, { text: '캐릭터 이름', align: 'left' }],
      ['text_m', 0, 7, 6, 1, { text: '한 줄 소개', align: 'left' }],
      ['color', 0, 8, 3, 2],
      ['text_s', 3, 8, 3, 2, { text: 'MBTI\nINFJ', align: 'left' }],
      ['tl_v', 0, 10, 6, 4]
    ] },
    { id: 'wide', name: '와이드 배너', cols: 14, rows: 6, theme: 'sand', style: 'bold', blocks: [
      ['img', 0, 0, 6, 4],
      ['color', 0, 4, 6, 2],
      ['text_l', 6, 0, 8, 1, { text: '캐릭터 이름', align: 'left' }],
      ['text_m', 6, 1, 8, 2, { text: '나이 · 직업', align: 'left' }],
      ['text_s', 6, 3, 8, 1, { text: '소개 한 줄', align: 'left' }],
      ['tl_h', 6, 4, 8, 2]
    ] }
  ];

  PM.makeTemplate = function (id, themeId, styleId) {
    const t = PM.TEMPLATES.find(x => x.id === id);
    const old = PM.state;
    PM.state = { cols: t.cols, rows: t.rows, bg: '#fff', theme: themeId || t.theme, style: styleId || t.style, blocks: [] };
    t.blocks.forEach(([type, x, y, w, h, o]) => {
      const b = PM.newBlock(type, x, y, w, h);
      Object.assign(b, o || {});
      if (type === 'text_l') { b.size = 16; b.bold = true; }
      PM.state.blocks.push(b);
    });
    PM.applyLook();
    const made = PM.fix(PM.state); PM.state = old;
    return made;
  };

  PM.demo = () => PM.makeTemplate('basic');
})(window.PM);
