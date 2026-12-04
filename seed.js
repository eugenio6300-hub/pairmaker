/* seed.js - 디자인 시드: 디자인을 짧은 코드/링크로 공유하고, 남이 준 코드를 안전하게 불러오기.
 * 이미지는 담지 않습니다(이미지 칸은 비어 있는 상태로 불러옴). 서버 없이 동작합니다. */
window.PM = window.PM || {};
(function (PM) {
  const MAXTXT = 300000;        // 풀었을 때 최대 크기(글자 수)
  const HEX = /^#[0-9a-fA-F]{3,8}$/;
  const num = (v, lo, hi, d) => { v = +v; return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : d; };
  const col = (v, d) => (typeof v === 'string' && HEX.test(v)) ? v : d;
  const str = (v, n, d) => typeof v === 'string' ? v.slice(0, n) : (d == null ? '' : d);
  const one = (v, list, d) => list.indexOf(v) >= 0 ? v : d;

  /* ---------- 글자 <-> 코드 ---------- */
  const b64 = bytes => { let s = ''; for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  const unb64 = t => { t = t.replace(/-/g, '+').replace(/_/g, '/'); while (t.length % 4) t += '='; const s = atob(t), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  async function pipe(bytes, stream) {
    const w = stream.writable.getWriter(); w.write(bytes); w.close();
    const r = stream.readable.getReader(), out = []; let n = 0;
    for (;;) { const { done, value } = await r.read(); if (done) break; n += value.length; if (n > MAXTXT * 3) throw new Error('too big'); out.push(value); }
    const all = new Uint8Array(n); let o = 0; out.forEach(c => { all.set(c, o); o += c.length; }); return all;
  }

  /* ---------- 내보내기: 이미지를 뺀 디자인 ---------- */
  PM.seedClean = function () {
    const s = JSON.parse(JSON.stringify(PM.state));
    s.blocks.forEach(b => { if ('imgKey' in b) b.imgKey = null; delete b.crop; });
    s.bgImg = null; if (s.bgType === 'image') s.bgType = 'color';
    return s;
  };
  PM.seedEncode = async function () {
    const json = JSON.stringify(PM.seedClean()), bytes = new TextEncoder().encode(json);
    if (typeof CompressionStream === 'function') return 'PM1.' + b64(await pipe(bytes, new CompressionStream('deflate-raw')));
    return 'PM0.' + b64(bytes);
  };
  PM.seedLink = code => location.href.split('#')[0] + '#seed=' + code;

  /* ---------- 불러오기: 코드 -> 검사 -> 상태 ---------- */
  PM.seedDecode = async function (code) {
    code = String(code || '').trim();
    const m = code.match(/seed=([^&\s]+)/); if (m) code = m[1];          // 링크를 통째로 붙여도 됨
    code = code.replace(/\s+/g, '');
    let bytes;
    if (code.indexOf('PM1.') === 0) {
      if (typeof DecompressionStream !== 'function') throw new Error('이 브라우저는 압축된 시드를 풀 수 없어요.');
      bytes = await pipe(unb64(code.slice(4)), new DecompressionStream('deflate-raw'));
    } else if (code.indexOf('PM0.') === 0) bytes = unb64(code.slice(4));
    else throw new Error('시드 코드가 아니에요.');
    const raw = JSON.parse(new TextDecoder().decode(bytes));
    return PM.seedSanitize(raw);
  };

  const THEME_KEYS = ['bg', 'fill', 'fill2', 'text', 'accent', 'on', 'border', 'line'];
  function cleanTheme(t, id) {
    if (!t || typeof t !== 'object') return null;
    const o = { id: id || str(t.id, 40, 'u'), name: str(t.name, 20, '테마') };
    for (const k of THEME_KEYS) { o[k] = col(t[k], null); if (!o[k]) return null; }
    return o;
  }
  const ALIGN = ['left', 'center', 'right'], VALIGN = ['top', 'middle', 'bottom'];

  PM.seedSanitize = function (r) {
    if (!r || typeof r !== 'object' || !Array.isArray(r.blocks)) throw new Error('디자인 내용이 아니에요.');
    const fonts = PM.FONTS.map(f => f.id), bsList = PM.BORDERS.map(b => b.id), tails = PM.TAILS.map(t => t[0]);
    const base = PM.fix({});
    const s = {
      cols: Math.round(num(r.cols, 1, 20, 8)), rows: Math.round(num(r.rows, 1, 20, 10)),
      bg: col(r.bg, '#ffffff'), bg2: col(r.bg2, '#cfd8ff'), bgType: one(r.bgType, ['color', 'gradient'], 'color'), bgAngle: num(r.bgAngle, 0, 360, 160), bgImg: null,
      gap: num(r.gap, 0, 40, 0), radius: num(r.radius, 0, 60, 0), shadow: num(r.shadow, 0, 20, 0), shadowColor: col(r.shadowColor, ''),
      style: one(r.style, PM.STYLES.map(x => x.id), 'modern'), font: one(r.font, fonts, 'sys'), bs: one(r.bs, bsList, 'solid'),
      userThemes: [], blocks: []
    };
    (Array.isArray(r.userThemes) ? r.userThemes : []).slice(0, 12).forEach(t => { const c = cleanTheme(t); if (c) s.userThemes.push(c); });
    const cu = cleanTheme(r.custom, 'custom'); if (cu) s.custom = cu;
    const tid = str(r.theme, 40, 'mono');
    s.theme = (tid === 'custom' && s.custom) || PM.THEMES.some(t => t.id === tid) || s.userThemes.some(t => t.id === tid) ? tid : 'mono';

    const old = PM.state; PM.state = Object.assign({}, base, { bs: s.bs });       // newBlock 기본값 용
    try {
      r.blocks.slice(0, 200).forEach(x => {
        if (!x || !PM.TYPES[x.type]) return;
        const t = PM.TYPES[x.type];
        const w = Math.round(num(x.w, 1, s.cols, 1)), h = Math.round(num(x.h, 1, s.rows, 1));
        const px = Math.round(num(x.x, 0, s.cols - w, 0)), py = Math.round(num(x.y, 0, s.rows - h, 0));
        const b = PM.newBlock(x.type, px, py, w, h);
        b.border = col(x.border, b.border); b.fill = col(x.fill, b.fill); b.color = col(x.color, b.color);
        b.bw = num(x.bw, 0, 8, 2); b.font = one(x.font, fonts, ''); b.bs = one(x.bs, bsList, 'solid');
        if (t.kind === 'text') {
          b.text = str(x.text, 2000); b.align = one(x.align, ALIGN, 'center'); b.valign = one(x.valign, VALIGN, 'middle');
          b.bold = !!x.bold; b.italic = !!x.italic; b.underline = !!x.underline; b.hl = col(x.hl, '');
          b.size = num(x.size, 6, 120, t.size); b.ls = num(x.ls, -5, 40, 0); b.lh = num(x.lh, 60, 300, 140);
          if (Array.isArray(x.runs)) b.runs = x.runs.slice(0, 200).filter(q => q && isFinite(q.a) && isFinite(q.e) && q.e > q.a).map(q => {
            const o = { a: Math.max(0, Math.floor(q.a)), e: Math.min(b.text.length, Math.floor(q.e)) };
            if (q.bold) o.bold = true; if (q.hl) o.hl = col(q.hl, ''); return o;
          });
          if (t.bubble) b.tail = one(x.tail, tails, 'bl');
        }
        if (t.kind === 'image' || t.kind === 'color') {
          b.cap = str(x.cap, 60); b.capPos = one(x.capPos, ['tl', 'tr', 'bl', 'br'], 'br'); b.capSize = num(x.capSize, 6, 20, 9);
          b.capColor = col(x.capColor, '#ffffff'); b.capBg = x.capBg !== false; b.imgKey = null;
        }
        if (t.kind === 'color') {
          b.split = num(x.split, 10, 95, 75);
          const cs = (Array.isArray(x.colors) ? x.colors : []).slice(0, 6).map(c => col(c, null)).filter(Boolean);
          if (cs.length) { b.colors = cs; b.count = Math.min(cs.length, Math.max(1, Math.round(num(x.count, 1, 6, cs.length)))); }
        }
        if (t.kind === 'timeline') {
          const it = (Array.isArray(x.items) ? x.items : []).slice(0, 30).filter(q => q && typeof q === 'object').map(q => {
            const o = { d: str(q.d, 40), t: str(q.t, 200) }; if (q.p != null && isFinite(q.p)) o.p = num(q.p, 0, 100, 50); return o;
          });
          if (it.length) b.items = it;
          ['dsz', 'tsz', 'tgap', 'lw', 'dw', 'ls', 'lh'].forEach(k => { if (x[k] != null && isFinite(x[k])) b[k] = num(x[k], -10, 200, 0); });
        }
        s.blocks.push(b);
      });
    } finally { PM.state = old; }
    return s;
  };

  /* ---------- 적용 ---------- */
  PM.seedApply = function (s) {
    PM.imgs = {};
    PM.load(s);
    if (PM.useFonts) PM.useFonts();
    PM.renderAll(); PM.commit();
  };
})(window.PM);
