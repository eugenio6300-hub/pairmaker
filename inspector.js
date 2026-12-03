/* inspector.js - 오른쪽 꾸미기 패널, 이미지 업로드, 포인트 컬러 추출 */
window.PM = window.PM || {};
(function (PM) {
  const $ = id => document.getElementById(id);

  function h(tag, attrs, kids) {
    const e = document.createElement(tag);
    Object.entries(attrs || {}).forEach(([k, v]) => {
      if (k === 'class') e.className = v;
      else if (k === 'text') e.textContent = v;
      else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
      else e[k] = v;
    });
    (kids || []).forEach(c => e.appendChild(c));
    return e;
  }
  const row = (label, ctrl) => h('label', { class: 'row' }, [h('span', { text: label }), ctrl]);
  const live = b => { PM.renderBlocks(); PM.commitSoon(); };

  function colorIn(b, key, label) {
    const i = h('input', { type: 'color', value: b[key] });
    i.addEventListener('input', () => { b[key] = i.value; live(b); });
    return row(label, i);
  }
  function rangeIn(b, key, label, min, max) {
    const i = h('input', { type: 'range', min, max, step: 1, value: b[key] });
    const out = h('output', { text: b[key] });
    i.addEventListener('input', () => { b[key] = +i.value; out.textContent = i.value; live(b); });
    return row(label, h('span', { class: 'rng' }, [i, out]));
  }
  function toggle(b, key, text, cls) {
    const t = h('button', { type: 'button', class: 'tg ' + (cls || '') + (b[key] ? ' on' : ''), text });
    t.addEventListener('click', () => { b[key] = !b[key]; t.classList.toggle('on', b[key]); live(b); });
    return t;
  }

  PM.renderInspector = function () {
    const box = $('inspector'); box.innerHTML = '';
    const b = PM.get(PM.sel);
    if (!b) {
      box.appendChild(h('h2', { text: '사용 방법' }));
      box.appendChild(h('ol', { class: 'help' }, [
        h('li', { text: '격자를 드래그해서 칸을 고릅니다.' }),
        h('li', { text: '나타난 목록에서 블록 종류를 고릅니다.' }),
        h('li', { text: '블록을 눌러 이 패널에서 꾸밉니다.' }),
        h('li', { text: '블록은 끌어서 옮기고, 오른쪽 아래 점으로 크기를 바꿉니다.' })
      ]));
      box.appendChild(h('p', { class: 'note', text: 'Ctrl+Z 실행 취소, Delete 블록 삭제. 이미지와 컬러 블록은 두 번 누르면(더블클릭·더블탭) 사진을 넣을 수 있습니다.' }));
      return;
    }
    const t = PM.TYPES[b.type];
    box.appendChild(h('h2', { text: t.label }));

    if (t.kind === 'text') {
      const ta = h('textarea', { value: b.text, rows: 4, placeholder: '텍스트를 입력하세요' });
      ta.addEventListener('input', () => { b.text = ta.value; live(b); });
      box.appendChild(ta);
      const al = h('div', { class: 'seg' }, ['left', 'center', 'right'].map((a, i) => {
        const bt = h('button', { type: 'button', class: b.align === a ? 'on' : '', text: ['왼쪽', '가운데', '오른쪽'][i] });
        bt.addEventListener('click', () => { b.align = a; al.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === bt)); live(b); });
        return bt;
      }));
      box.appendChild(al);
      box.appendChild(h('div', { class: 'tgs' }, [toggle(b, 'bold', 'B', 'b'), toggle(b, 'italic', 'I', 'i'), toggle(b, 'underline', 'U', 'u')]));
      box.appendChild(rangeIn(b, 'size', '글자 크기', 8, 72));
      box.appendChild(colorIn(b, 'color', '글자 색'));
      const hl = h('input', { type: 'color', value: b.hl || '#ffec99' });
      const on = h('input', { type: 'checkbox', checked: !!b.hl });
      const upd = () => { b.hl = on.checked ? hl.value : ''; live(b); };
      hl.addEventListener('input', upd); on.addEventListener('change', upd);
      box.appendChild(row('형광펜', h('span', { class: 'rng' }, [on, hl])));
    }

    if (t.kind === 'image' || t.kind === 'color') {
      box.appendChild(h('button', { type: 'button', class: 'btn', text: b.imgKey ? '이미지 바꾸기' : '이미지 올리기', onclick: () => PM.pickImage(b.id) }));
      if (b.imgKey) box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '이미지 지우기', onclick: () => { b.imgKey = null; PM.renderBlocks(); PM.renderInspector(); PM.commit(); } }));
    }

    if (t.kind === 'color') {
      const r = h('input', { type: 'range', min: 1, max: 8, step: 1, value: b.count });
      const out = h('output', { text: b.count });
      const chips = h('div', { class: 'chips' });
      const paint = () => { chips.innerHTML = ''; b.colors.slice(0, b.count).forEach(c => chips.appendChild(h('span', { class: 'chip', title: c }, [h('i', { style: 'background:' + c }), h('em', { text: c })]))); };
      r.addEventListener('input', async () => {
        b.count = +r.value; out.textContent = r.value;
        if (b.imgKey) b.colors = await PM.extractColors(PM.imgs[b.imgKey], b.count);
        else while (b.colors.length < b.count) b.colors.push(['#8ecae6', '#219ebc', '#ffb703'][b.colors.length % 3]);
        paint(); live(b);
      });
      box.appendChild(row('색 개수', h('span', { class: 'rng' }, [r, out])));
      paint(); box.appendChild(chips);
    }

    if (t.kind === 'timeline') {
      box.appendChild(colorIn(b, 'color', '글자 색'));
      const list = h('div', { class: 'tlist' });
      const draw = () => {
        list.innerHTML = '';
        b.items.forEach((it, i) => {
          const d = h('input', { value: it.d, placeholder: '날짜', class: 'sm' });
          const x = h('input', { value: it.t, placeholder: '내용' });
          d.addEventListener('input', () => { it.d = d.value; live(b); });
          x.addEventListener('input', () => { it.t = x.value; live(b); });
          const del = h('button', { type: 'button', class: 'x', text: '×', title: '항목 삭제', onclick: () => { if (b.items.length > 1) { b.items.splice(i, 1); draw(); live(b); PM.commit(); } } });
          list.appendChild(h('div', { class: 'tl-row' }, [d, x, del]));
        });
      };
      draw(); box.appendChild(list);
      box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '항목 추가', onclick: () => { if (b.items.length < 8) { b.items.push({ d: '', t: '' }); draw(); live(b); PM.commit(); } } }));
    }

    box.appendChild(h('hr'));
    box.appendChild(colorIn(b, 'border', '테두리 색'));
    box.appendChild(rangeIn(b, 'bw', '테두리 두께', 0, 8));
    box.appendChild(colorIn(b, 'fill', '칸 색'));
    box.appendChild(h('button', { type: 'button', class: 'btn danger', text: '이 블록 삭제', onclick: PM.deleteSel }));
  };

  PM.deleteSel = function () {
    if (!PM.sel) return;
    PM.state.blocks = PM.state.blocks.filter(b => b.id !== PM.sel);
    PM.sel = null; PM.renderBlocks(); PM.renderInspector(); PM.commit();
  };

  /* ---------- 이미지 업로드 ---------- */
  PM.pickImage = function (id) { PM.imgTarget = id; const f = $('file'); f.value = ''; f.click(); };

  PM.initFile = function () {
    $('file').addEventListener('change', e => {
      const file = e.target.files[0], b = PM.get(PM.imgTarget);
      if (!file || !b) return;
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = async () => {
          const s = Math.min(1, 900 / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          const url = c.toDataURL('image/jpeg', 0.86), key = PM.uid();
          PM.imgs[key] = url; b.imgKey = key;
          if (PM.TYPES[b.type].kind === 'color') b.colors = await PM.extractColors(url, b.count);
          PM.renderBlocks(); PM.renderInspector(); PM.commit();
        };
        im.src = rd.result;
      };
      rd.readAsDataURL(file);
    });
  };

  /* ---------- 포인트 컬러 추출 ---------- */
  PM.extractColors = function (url, n) {
    return new Promise(res => {
      const im = new Image();
      im.onload = () => {
        const c = document.createElement('canvas'); c.width = c.height = 48;
        const g = c.getContext('2d'); g.drawImage(im, 0, 0, 48, 48);
        const d = g.getImageData(0, 0, 48, 48).data, bins = {};
        for (let i = 0; i < d.length; i += 4) {
          if (d[i + 3] < 128) continue;
          const k = (d[i] >> 4) << 8 | (d[i + 1] >> 4) << 4 | (d[i + 2] >> 4);
          const o = bins[k] || (bins[k] = { n: 0, r: 0, g: 0, b: 0 });
          o.n++; o.r += d[i]; o.g += d[i + 1]; o.b += d[i + 2];
        }
        const all = Object.values(bins).sort((a, b) => b.n - a.n).map(o => [o.r / o.n, o.g / o.n, o.b / o.n]);
        const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        const out = [];
        for (const th of [60, 36, 18, 0]) {            // 비슷한 색을 걸러내고, 모자라면 기준을 낮춤
          for (const col of all) {
            if (out.length >= 8) break;
            if (!out.includes(col) && out.every(o => dist(o, col) > th)) out.push(col);
          }
          if (out.length >= n) break;
        }
        const hex = v => '#' + v.map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
        const list = out.map(hex);
        while (list.length < 8) list.push('#cccccc');
        res(list);
      };
      im.src = url;
    });
  };
})(window.PM);
