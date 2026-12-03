/* rich.js - 텍스트 일부만 굵게/형광펜 (선택한 글자 범위 서식) */
window.PM = window.PM || {};
(function (PM) {
  // b.runs = [{a, e, bold?, hl?}]  글자 번호 a 이상 e 미만에 서식. 겹치지 않음.
  PM.styleArr = function (b) {
    const n = (b.text || '').length, arr = new Array(n).fill(null);
    (b.runs || []).forEach(r => { for (let i = Math.max(0, r.a); i < Math.min(n, r.e); i++) arr[i] = { bold: !!r.bold, hl: r.hl || '' }; });
    return arr;
  };

  function pack(b, arr) {
    const runs = []; let cur = null;
    arr.forEach((s, i) => {
      const on = s && (s.bold || s.hl);
      if (on && cur && cur.bold === s.bold && cur.hl === s.hl && cur.e === i) cur.e = i + 1;
      else if (on) { cur = { a: i, e: i + 1, bold: s.bold, hl: s.hl }; runs.push(cur); }
      else cur = null;
    });
    b.runs = runs.map(r => { const o = { a: r.a, e: r.e }; if (r.bold) o.bold = true; if (r.hl) o.hl = r.hl; return o; });
  }

  // 선택 범위에 굵게(key='bold') 또는 형광펜(key='hl', val=색) 적용. 이미 전부 적용돼 있으면 해제.
  PM.toggleFmt = function (b, a, e, key, val) {
    const arr = PM.styleArr(b);
    let all = true;
    for (let i = a; i < e; i++) { const s = arr[i]; if (!(s && (key === 'bold' ? s.bold : s.hl === val))) { all = false; break; } }
    for (let i = a; i < e; i++) {
      const s = arr[i] || { bold: false, hl: '' };
      if (key === 'bold') s.bold = !all; else s.hl = all ? '' : val;
      arr[i] = s;
    }
    pack(b, arr);
  };

  PM.clearFmt = function (b, a, e) {
    const arr = PM.styleArr(b);
    for (let i = a; i < e; i++) arr[i] = null;
    pack(b, arr);
  };

  // 글을 고치면 서식 범위를 따라 이동 (앞·뒤가 같은 부분을 기준으로 바뀐 구간만 계산)
  PM.adjustRuns = function (b, oldT, newT) {
    if (!b.runs || !b.runs.length || oldT === newT) return;
    let p = 0; const ml = Math.min(oldT.length, newT.length);
    while (p < ml && oldT[p] === newT[p]) p++;
    let s = 0;
    while (s < ml - p && oldT[oldT.length - 1 - s] === newT[newT.length - 1 - s]) s++;
    const remEnd = oldT.length - s, ins = newT.length - s - p, delta = newT.length - oldT.length;
    const mapA = x => x <= p ? x : x >= remEnd ? x + delta : p;
    const mapE = x => x <= p ? x : x >= remEnd ? x + delta : p + ins;
    b.runs = b.runs.map(r => Object.assign({}, r, { a: mapA(r.a), e: mapE(r.e) })).filter(r => r.e > r.a);
  };
})(window.PM);
