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
  const row = (label, ctrl) => h('div', { class: 'row' }, [h('span', { text: label }), ctrl]);
  const live = () => { PM.layout(); PM.renderBlocks(); PM.commitSoon(); };

  // 팔레트 줄: 현재 테마 색 + 최근에 쓴 색
  function swatchColors() {
    const t = PM.theme(PM.state.theme) || PM.THEMES[0];
    const th = [t.accent, t.border, t.text, t.fill, t.fill2, t.bg];
    return { th: th.filter((c, i) => th.indexOf(c) === i), recent: PM.palette };
  }

  function colorIn(obj, key, label) {
    const i = h('input', { type: 'color', value: obj[key] });
    const strip = h('div', { class: 'sw', hidden: true });
    const paint = () => {
      strip.innerHTML = '';
      const { th, recent } = swatchColors();
      const add = c => strip.appendChild(h('button', {
        type: 'button', class: 'sq', title: c, style: 'background:' + c,
        onclick: () => { obj[key] = c; i.value = c; live(); PM.useColor(c); PM.commit(); }
      }));
      th.forEach(add);
      if (recent.length) { strip.appendChild(h('span', { class: 'sep' })); recent.forEach(add); }
    };
    const tgl = h('button', { type: 'button', class: 'sw-t', text: '팔레트', onclick: () => { if (strip.hidden) paint(); strip.hidden = !strip.hidden; } });
    i.addEventListener('input', () => { obj[key] = i.value; live(); });
    i.addEventListener('change', () => { PM.useColor(i.value); PM.commit(); });
    return h('div', null, [row(label, h('span', { class: 'rng' }, [tgl, i])), strip]);
  }
  function rangeIn(obj, key, label, min, max, step) {
    const i = h('input', { type: 'range', min, max, step: step || 1, value: obj[key] });
    const out = h('output', { text: obj[key] });
    i.addEventListener('input', () => { obj[key] = +i.value; out.textContent = i.value; live(); });
    return row(label, h('span', { class: 'rng' }, [i, out]));
  }
  // 자간·행간 (텍스트 블록과 타임라인 공통)
  function spacingIn(box, b, defLh) {
    if (b.ls == null) b.ls = 0; if (!b.lh) b.lh = defLh;
    box.appendChild(rangeIn(b, 'ls', '자간', -3, 20, 0.5));
    box.appendChild(rangeIn(b, 'lh', '행간 (%)', 80, 250, 5));
  }
  // 글꼴 고르기. inherit=true 이면 맨 위에 '전체 설정 따르기' 항목을 둠
  function fontIn(obj, key, label, inherit) {
    const sel = h('select', { class: 'fsel' });
    if (inherit) sel.appendChild(h('option', { value: '', text: '전체 설정 따르기' }));
    PM.FONTS.forEach(f => sel.appendChild(h('option', { value: f.id, text: f.name })));
    sel.value = obj[key] || (inherit ? '' : 'sys');
    sel.addEventListener('change', () => { obj[key] = sel.value; PM.useFont(sel.value || PM.state.font).then(() => { PM.renderBlocks(); }); live(); PM.commit(); });
    return row(label, sel);
  }
  function toggle(b, key, text, cls) {
    const t = h('button', { type: 'button', class: 'tg ' + (cls || '') + (b[key] ? ' on' : ''), text });
    t.addEventListener('click', () => { b[key] = !b[key]; t.classList.toggle('on', b[key]); live(); });
    return t;
  }


  // 테두리 디자인 미리보기 칸
  function bsThumb(id) {
    const w = 52, hh = 32, T = h('span', { class: 'bsthumb' });
    const it = id === 'none' ? [] : id === 'soft' ? [] : PM.decoItems(id === 'solid' ? 'dashed' : id, w, hh, 5, 1.5, '#222', 40);
    const NS = 'http://www.w3.org/2000/svg', sv = document.createElementNS(NS, 'svg');
    sv.setAttribute('width', w); sv.setAttribute('height', hh); sv.setAttribute('viewBox', `0 0 ${w} ${hh}`);
    if (id === 'solid') { const p = document.createElementNS(NS, 'path'); p.setAttribute('d', PM.rrd(1, 1, w - 2, hh - 2, 5)); p.setAttribute('fill', 'none'); p.setAttribute('stroke', '#222'); p.setAttribute('stroke-width', 1.5); sv.appendChild(p); }
    else it.forEach((o, i) => {
      const p = document.createElementNS(NS, 'path'); p.setAttribute('d', o.d);
      if (o.fill) p.setAttribute('fill', o.fill); else { p.setAttribute('fill', 'none'); p.setAttribute('stroke', o.stroke); p.setAttribute('stroke-width', o.sw); if (o.dash) p.setAttribute('stroke-dasharray', o.dash.join(' ')); }
      if (o.alpha !== 1) p.setAttribute('opacity', o.alpha);
      if (o.clip) { const cp = document.createElementNS(NS, 'clipPath'), q = document.createElementNS(NS, 'path'); cp.id = 'th' + id + i; q.setAttribute('d', o.clip); cp.appendChild(q); sv.appendChild(cp); p.setAttribute('clip-path', `url(#th${id}${i})`); }
      sv.appendChild(p);
    });
    if (id === 'soft') T.style.boxShadow = '0 3px 8px rgba(0,0,0,.2)';
    T.appendChild(sv); return T;
  }
  // 테두리 디자인 고르기. onPick(id) 로 적용
  function borderPicker(cur, onPick) {
    const g = h('div', { class: 'bsgrid' });
    PM.BORDERS.forEach(o => g.appendChild(h('button', { type: 'button', class: cur === o.id ? 'on' : '', onclick: () => onPick(o.id) }, [bsThumb(o.id), h('span', { text: o.name })])));
    return g;
  }

  // 글자 크기: 지금 화면에서 실제로 보이는 크기(px)를 알려 줌
  PM.updateRealPx = function () {
    const e = $('realpx'), b = PM.get(PM.sel);
    if (!e || !b || b.size == null) return;
    const f = v => (v * PM.vs).toFixed(1) + 'px';
    e.textContent = '지금 화면에서 글자 약 ' + f(b.size) + ' · 자간 약 ' + f(b.ls || 0) + ' · 줄 간격 약 ' + f(b.size * (b.lh || 135) / 100) + '로 보여요. 확대·축소해도 페어틀 안의 비율은 그대로예요.';
  };

  PM.renderInspector = function () {
    const box = $('inspector'); box.innerHTML = '';
    const b = PM.get(PM.sel);
    if (!b) { globalPanel(box); return; }
    const t = PM.TYPES[b.type];
    box.appendChild(h('h2', { text: t.label }));

    if (t.kind === 'text') {
      const ta = h('textarea', { value: b.text, rows: 4, placeholder: '텍스트를 입력하세요' });
      ta.addEventListener('input', () => { PM.adjustRuns(b, b.text, ta.value); b.text = ta.value; live(); });
      box.appendChild(ta);
      if (t.bubble) {
        box.appendChild(h('div', { class: 'lbl', text: '말풍선 꼬리 위치' }));
        box.appendChild(h('div', { class: 'tails' }, PM.TAILS.map(([id, nm]) => h('button', { type: 'button', class: (b.tail || 'bl') === id ? 'on' : '', text: nm, onclick: () => { b.tail = id; PM.renderBlocks(); PM.renderInspector(); PM.commit(); } }))));
      }
      // 선택한 글자만 굵게 / 형광펜
      box.appendChild(h('div', { class: 'lbl', text: '선택한 글자만 꾸미기 (위 글상자에서 글자를 드래그해 고르세요)' }));
      const hlc = h('input', { type: 'color', value: PM.hlColor || '#ffec99' });
      hlc.addEventListener('input', () => { PM.hlColor = hlc.value; });
      const sel = () => { const a = ta.selectionStart, e = ta.selectionEnd; if (a === e) { PM.toast('먼저 글상자에서 꾸밀 글자를 드래그해 선택하세요.'); return null; } return [a, e]; };
      const keep = (fn) => () => { const r = sel(); if (!r) return; fn(r[0], r[1]); live(); PM.commit(); ta.setSelectionRange(r[0], r[1]); };
      const nofocus = e => e.preventDefault();
      box.appendChild(h('div', { class: 'tgs' }, [
        h('button', { type: 'button', class: 'tg wide', text: '굵게', title: '선택한 글자만 굵게 (다시 누르면 해제)', onmousedown: nofocus, onclick: keep((a, e) => PM.toggleFmt(b, a, e, 'bold')) }),
        h('button', { type: 'button', class: 'tg wide', text: '형광펜', title: '선택한 글자에만 형광펜 (다시 누르면 해제)', onmousedown: nofocus, onclick: keep((a, e) => PM.toggleFmt(b, a, e, 'hl', hlc.value)) }),
        hlc,
        h('button', { type: 'button', class: 'tg wide', text: '지우기', title: '선택한 글자의 굵게·형광펜 해제', onmousedown: nofocus, onclick: keep((a, e) => PM.clearFmt(b, a, e)) })
      ]));
      const al = h('div', { class: 'seg' }, ['left', 'center', 'right'].map((a, i) => {
        const bt = h('button', { type: 'button', class: b.align === a ? 'on' : '', text: ['왼쪽', '가운데', '오른쪽'][i] });
        bt.addEventListener('click', () => { b.align = a; al.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === bt)); live(); });
        return bt;
      }));
      box.appendChild(h('div', { class: 'lbl', text: '가로 정렬' }));
      box.appendChild(al);
      box.appendChild(h('div', { class: 'lbl', text: '세로 정렬' }));
      const va = h('div', { class: 'seg' }, ['top', 'middle', 'bottom'].map((a, i) => {
        const bt = h('button', { type: 'button', class: (b.valign || 'middle') === a ? 'on' : '', text: ['위', '가운데', '아래'][i] });
        bt.addEventListener('click', () => { b.valign = a; va.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === bt)); live(); });
        return bt;
      }));
      box.appendChild(va);
      box.appendChild(h('div', { class: 'tgs' }, [toggle(b, 'bold', 'B', 'b'), toggle(b, 'italic', 'I', 'i'), toggle(b, 'underline', 'U', 'u')]));
      box.appendChild(fontIn(b, 'font', '글꼴', true));
      box.appendChild(rangeIn(b, 'size', '글자 크기', 8, 72));
      spacingIn(box, b, 135);
      box.appendChild(h('p', { class: 'note', id: 'realpx' }));
      PM.updateRealPx();
      box.appendChild(colorIn(b, 'color', '글자 색'));
      const hl = h('input', { type: 'color', value: b.hl || '#ffec99' });   // 블록 전체 형광펜
      const on = h('input', { type: 'checkbox', checked: !!b.hl });
      const upd = () => { b.hl = on.checked ? hl.value : ''; live(); };
      hl.addEventListener('input', upd); on.addEventListener('change', upd);
      box.appendChild(row('전체 형광펜', h('span', { class: 'rng' }, [on, hl])));
    }

    if (t.kind === 'image' || t.kind === 'color') {
      box.appendChild(h('button', { type: 'button', class: 'btn', text: b.imgKey ? '이미지 바꾸기' : '이미지 올리기', onclick: () => PM.pickImage(b.id) }));
      if (b.imgKey) box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '이미지 자르기 · 위치 조정', onclick: () => PM.cropModal(b) }));
      if (b.imgKey) box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '이미지 지우기', onclick: () => { b.imgKey = null; PM.renderBlocks(); PM.renderInspector(); PM.commit(); } }));
    }

    if (t.kind === 'image' || t.kind === 'color') {
      box.appendChild(h('div', { class: 'lbl', text: '구석 글자 (커미션 출처 등)' }));
      const ci = h('input', { type: 'text', value: b.cap || '', placeholder: '예: commission by @name' });
      ci.addEventListener('input', () => { b.cap = ci.value; live(); });
      ci.addEventListener('change', () => PM.commit());
      box.appendChild(ci);
      if (b.cap) {
        const pos = [['tl', '↖'], ['tr', '↗'], ['bl', '↙'], ['br', '↘']];
        box.appendChild(row('위치', h('span', { class: 'tgs' }, pos.map(([id, ic]) => h('button', { type: 'button', class: 'tg' + ((b.capPos || 'br') === id ? ' on' : ''), text: ic, onclick: () => { b.capPos = id; PM.renderBlocks(); PM.renderInspector(); PM.commit(); } })))));
        box.appendChild(rangeIn(b, 'capSize', '글자 크기', 6, 20));
        box.appendChild(colorIn(b, 'capColor', '글자 색'));
        const bgc = h('input', { type: 'checkbox', checked: b.capBg !== false });
        bgc.addEventListener('change', () => { b.capBg = bgc.checked; live(); PM.commit(); });
        box.appendChild(row('반투명 배경', bgc));
      }
    }

    if (t.kind === 'color') {
      if (!b.split) b.split = 75;
      box.appendChild(rangeIn(b, 'split', '이미지 영역 크기 (%)', 20, 90));
      const r = h('input', { type: 'range', min: 1, max: 8, step: 1, value: b.count });
      const out = h('output', { text: b.count });
      const chips = h('div', { class: 'chips' });
      const paint = () => {
        chips.innerHTML = '';
        b.colors.slice(0, b.count).forEach((c, i) => {
          const ci = h('input', { type: 'color', value: c, title: '눌러서 색 직접 고르기' });
          const em = h('em', { text: c });
          ci.addEventListener('input', () => { b.colors[i] = ci.value; em.textContent = ci.value; live(); });
          ci.addEventListener('change', () => { PM.useColor(ci.value); PM.commit(); });
          chips.appendChild(h('label', { class: 'chip' }, [ci, em]));
        });
      };
      r.addEventListener('input', () => {
        b.count = +r.value; out.textContent = r.value;
        while (b.colors.length < b.count) b.colors.push(['#8ecae6', '#219ebc', '#ffb703'][b.colors.length % 3]);
        paint(); live();
      });
      box.appendChild(row('색 개수', h('span', { class: 'rng' }, [r, out])));
      paint(); box.appendChild(chips);
      box.appendChild(h('p', { class: 'note', text: '동그라미를 눌러 색을 직접 고를 수 있습니다.' }));
      if (b.imgKey) box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '이미지에서 색 다시 뽑기', onclick: async () => { b.colors = await PM.extractColors(PM.imgs[b.imgKey], b.count); PM.renderBlocks(); PM.renderInspector(); PM.commit(); } }));
      box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '이 색들로 전체 테마 만들기', onclick: () => PM.useColorsAsTheme(false) }));
    }

    if (t.kind === 'timeline') {
      box.appendChild(fontIn(b, 'font', '글꼴', true));
      if (!b.dsz) b.dsz = 12; if (!b.tsz) b.tsz = 11;
      box.appendChild(rangeIn(b, 'dsz', '날짜 글자 크기', 6, 40));
      box.appendChild(rangeIn(b, 'tsz', '내용 글자 크기', 6, 40));
      if (b.tgap == null) b.tgap = 9;
      box.appendChild(rangeIn(b, 'tgap', '노드와 글자 간격', 0, 40));
      spacingIn(box, b, 130);
      if (!b.lw) b.lw = 2; if (!b.dw) b.dw = 2;
      box.appendChild(rangeIn(b, 'lw', '선 굵기', 1, 12));
      box.appendChild(rangeIn(b, 'dw', '노드 테두리 굵기', 1, 8));
      box.appendChild(colorIn(b, 'color', '글자 색'));
      const list = h('div', { class: 'tlist' });
      const draw = () => {
        list.innerHTML = '';
        b.items.forEach((it, i) => {
          const d = h('input', { value: it.d, placeholder: '날짜', class: 'sm' });
          const x = h('input', { value: it.t, placeholder: '내용' });
          d.addEventListener('input', () => { it.d = d.value; live(); });
          x.addEventListener('input', () => { it.t = x.value; live(); });
          const del = h('button', { type: 'button', class: 'x', text: '×', title: '항목 삭제', onclick: () => { if (b.items.length > 1) { b.items.splice(i, 1); draw(); live(); PM.commit(); } } });
          const pr = h('input', { type: 'range', min: 3, max: 97, step: 1, value: Math.round(PM.tlPos(b, i)) });
          pr.addEventListener('input', () => { it.p = +pr.value; live(); });
          const pos = h('div', { class: 'pos' }, [h('span', { text: b.type === 'tl_h' ? '← 위치 →' : '↑ 위치 ↓' }), pr]);
          list.appendChild(h('div', { class: 'tl-row' }, [d, x, del, pos]));
        });
      };
      const addNode = () => { if (b.items.length >= 16) { PM.toast('노드는 최대 16개까지 추가할 수 있습니다.'); return; } const ps = b.items.filter(it => it.p != null).map(it => it.p); b.items.push(ps.length ? { d: '', t: '', p: Math.min(96, (Math.max(...ps) + 100) / 2) } : { d: '', t: '' }); draw(); live(); PM.commit(); };
      box.appendChild(h('button', { type: 'button', class: 'btn', text: '＋ 노드 추가', onclick: addNode }));
      draw(); box.appendChild(list);
      box.appendChild(h('p', { class: 'note', text: '블록을 선택한 상태에서 점을 끌어 위치를 옮길 수도 있습니다.' }));
      box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '점 간격 균등하게', onclick: () => { b.items.forEach(it => delete it.p); draw(); live(); PM.commit(); } }));
      box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '노드 추가 (최대 16개)', onclick: addNode }));
    }

    box.appendChild(h('hr'));
    if (!t.bubble) {
      box.appendChild(h('div', { class: 'lbl', text: '테두리 디자인' }));
      box.appendChild(borderPicker(b.bs || 'solid', id => { b.bs = id; PM.state.bs = id; PM.renderBlocks(); PM.renderInspector(); PM.commit(); }));
    }
    box.appendChild(colorIn(b, 'border', '테두리 색'));
    box.appendChild(rangeIn(b, 'bw', '테두리 두께', 0, 8));
    box.appendChild(colorIn(b, 'fill', '칸 색'));
    box.appendChild(h('button', { type: 'button', class: 'btn danger', text: '이 블록 삭제', onclick: PM.deleteSel }));
  };

  /* 아무 블록도 고르지 않았을 때: 전체 설정 */
  function globalPanel(box) {
    const S = PM.state;
    box.appendChild(h('h2', { text: '전체 설정' }));
    const redraw = () => { PM.renderAll(); PM.commit(); };

    box.appendChild(h('h3', { text: '전체 둥글기' }));
    box.appendChild(rangeIn(S, 'radius', '블록 모서리 둥글기', 0, 40));

    box.appendChild(h('h3', { text: '글꼴' }));
    box.appendChild(fontIn(S, 'font', '전체 글꼴', false));

    box.appendChild(h('h3', { text: '스타일' }));
    const sg = h('div', { class: 'styles' });
    PM.STYLES.forEach(st => {
      const r = st.radius / 2, sh = st.shadow / 1.5;
      const demo = h('span', { class: 'sdemo' }, [0, 1].map(() => h('i', { style: `border:${st.bw ? Math.max(1, st.bw - 0.5) : 0}px solid ${st.useLine ? '#d5d3ce' : '#141414'};border-radius:${r}px;box-shadow:${sh ? `${sh}px ${sh}px 0 #141414` : 'none'}` })));
      sg.appendChild(h('button', { type: 'button', class: 'theme' + (S.style === st.id ? ' on' : ''), onclick: () => { PM.applyStyle(st.id); redraw(); } }, [demo, h('em', { text: st.name })]));
    });
    box.appendChild(sg);

    box.appendChild(h('h3', { text: '테마 색' }));
    const tg = h('div', { class: 'themes' });
    const list = PM.THEMES.concat(S.custom ? [S.custom] : [], S.userThemes || []);
    list.forEach(t => {
      const b = h('button', { type: 'button', class: 'theme' + (S.theme === t.id ? ' on' : ''), title: t.name, onclick: () => { PM.applyTheme(t); redraw(); } },
        [h('span', { class: 'tp', style: `background:${t.bg};border-color:${t.line}` }, [h('i', { style: 'background:' + t.accent }), h('i', { style: 'background:' + t.fill2 }), h('i', { style: 'background:' + t.text })]), h('em', { text: t.name })]);
      if ((S.userThemes || []).includes(t)) {
        const x = h('span', { class: 'tdel', text: '×', title: '이 테마 삭제' });
        x.addEventListener('click', e => { e.stopPropagation(); S.userThemes = S.userThemes.filter(u => u.id !== t.id); PM.renderAll(); PM.commit(); });
        const w = h('div', { class: 'twrap' }, [b, x]); tg.appendChild(w);
      } else tg.appendChild(b);
    });
    box.appendChild(tg);
    box.appendChild(h('p', { class: 'note', text: '스타일과 테마를 누르면 모든 블록에 한 번에 적용됩니다.' }));

    box.appendChild(customTheme());

    const pc = PM.pointColors();
    const pcRow = h('div', { class: 'pcrow' }, pc.slice(0, 10).map(c => h('i', { style: 'background:' + c })));
    box.appendChild(h('div', { class: 'pcbox' }, [
      h('strong', { text: '포인트 컬러로 전체 테마 만들기' }),
      pc.length ? pcRow : h('p', { class: 'note', text: '컬러 블록을 추가하면 그 색으로 테마를 만들 수 있습니다. 페어라면 두 블록의 색을 함께 씁니다.' }),
      h('div', { class: 'bar' }, [
        h('button', { type: 'button', class: 'btn', text: '밝게 만들기', disabled: !pc.length, onclick: () => PM.useColorsAsTheme(false) }),
        h('button', { type: 'button', class: 'btn ghost', text: '어둡게 만들기', disabled: !pc.length, onclick: () => PM.useColorsAsTheme(true) })
      ])
    ]));

    box.appendChild(h('h3', { text: '세부 조절' }));
    box.appendChild(h('h3', { text: '배경' }));
    const bgs = h('div', { class: 'seg' }, [['color', '단색'], ['grad', '그라데이션'], ['image', '이미지']].map(([k, label]) => {
      const bt = h('button', { type: 'button', class: (S.bgType || 'color') === k ? 'on' : '', text: label });
      bt.addEventListener('click', () => { S.bgType = k; PM.renderAll(); PM.commit(); });
      return bt;
    }));
    box.appendChild(bgs);
    if (S.bgType === 'grad') {
      box.appendChild(colorIn(S, 'bg', '시작 색'));
      box.appendChild(colorIn(S, 'bg2', '끝 색'));
      box.appendChild(rangeIn(S, 'bgAngle', '방향 (도)', 0, 360));
    } else if (S.bgType === 'image') {
      box.appendChild(h('button', { type: 'button', class: 'btn', text: S.bgImg ? '배경 이미지 바꾸기' : '배경 이미지 올리기', onclick: () => PM.pickImage('__bg') }));
      if (S.bgImg) box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '배경 이미지 지우기', onclick: () => { S.bgImg = null; PM.renderAll(); PM.commit(); } }));
      box.appendChild(h('p', { class: 'note', text: '이미지는 페어틀 크기에 맞춰 가득 채워지고, 넘치는 부분은 잘립니다. 화면의 격자 선은 저장한 PNG에는 나오지 않습니다.' }));
    } else box.appendChild(colorIn(S, 'bg', '배경 색'));
    box.appendChild(h('h3', { text: '블록 테두리 디자인' }));
    box.appendChild(h('p', { class: 'note', text: '누르면 지금 있는 모든 블록과 앞으로 만들 블록에 적용돼요. 블록마다 따로 고르려면 블록을 선택하세요.' }));
    box.appendChild(borderPicker(S.bs || 'solid', id => { S.bs = id; S.blocks.forEach(x => { if (!PM.TYPES[x.type].bubble) x.bs = id; }); PM.renderAll(); PM.renderInspector(); PM.commit(); }));
    box.appendChild(rangeIn(S, 'gap', '블록 사이 여백', 0, 20));
    box.appendChild(rangeIn(S, 'shadow', '그림자', 0, 10));
    const sc = h('input', { type: 'color', value: S.shadowColor || '#141414' });
    const follow = h('button', { type: 'button', class: 'sw-t', text: S.shadowColor ? '테두리 색 따르기' : '테두리 색 따르는 중', onclick: () => { S.shadowColor = ''; PM.renderAll(); PM.commit(); } });
    sc.addEventListener('input', () => { S.shadowColor = sc.value; PM.renderBlocks(); PM.commitSoon(); });
    sc.addEventListener('change', () => { PM.useColor(sc.value); PM.commit(); PM.renderInspector(); });
    box.appendChild(row('그림자 색', h('span', { class: 'rng' }, [follow, sc])));

    box.appendChild(h('h3', { text: '템플릿' }));
    const tp = h('div', { class: 'tpls' });
    PM.TEMPLATES.forEach(t => {
      const th = PM.theme(t.theme), W = 64, sc = W / Math.max(t.cols, t.rows);
      const prev = h('span', { class: 'mini', style: `width:${t.cols * sc}px;height:${t.rows * sc}px;background:${th.bg}` },
        t.blocks.map(([ty, x, y, w, hh]) => h('i', { style: `left:${x * sc + 1}px;top:${y * sc + 1}px;width:${w * sc - 2}px;height:${hh * sc - 2}px;background:${ty === 'text_l' ? th.accent : th.fill2};border-color:${PM.style(t.style).useLine ? th.line : th.border}` })));
      tp.appendChild(h('button', { type: 'button', class: 'tpl', title: t.name, onclick: () => { PM.load(PM.makeTemplate(t.id)); PM.renderAll(); PM.commit(); PM.toast('템플릿을 적용했습니다. 되돌리려면 실행 취소를 누르세요.'); } },
        [h('span', { class: 'mini-wrap' }, [prev]), h('em', { text: t.name })]));
    });
    box.appendChild(tp);

    box.appendChild(h('h3', { text: '사용 방법' }));
    box.appendChild(h('ol', { class: 'help' }, [
      h('li', { text: '격자를 드래그해서 칸을 고릅니다.' }),
      h('li', { text: '나타난 목록에서 블록 종류를 고릅니다.' }),
      h('li', { text: '블록을 눌러 이 패널에서 꾸밉니다.' }),
      h('li', { text: '블록은 끌어서 옮기고, 오른쪽 아래 점으로 크기를 바꿉니다.' })
    ]));
    box.appendChild(h('p', { class: 'note', text: 'Ctrl+Z 실행 취소, Delete 블록 삭제. 이미지와 컬러 블록은 두 번 누르면(더블클릭·더블탭) 사진을 넣을 수 있습니다.' }));
    box.appendChild(h('button', { type: 'button', class: 'btn ghost', text: '최근 색 비우기', onclick: () => { PM.palette = []; try { localStorage.removeItem('pairtle-maker-proto-v1-palette'); } catch (e) { } PM.toast('최근 색을 비웠습니다.'); } }));
  }

  // 테마 색 직접 지정
  function customTheme() {
    const S = PM.state, cur = PM.theme(S.theme) || PM.THEMES[0];
    const d = Object.assign({}, cur);
    const fields = [['bg', '배경'], ['fill', '칸 색'], ['fill2', '이미지 칸'], ['accent', '강조(큰 글씨 칸)'], ['on', '강조 위 글자'], ['text', '글자'], ['border', '진한 테두리']];
    const grid = h('div', { class: 'cthm' }, fields.map(([k, label]) => {
      const i = h('input', { type: 'color', value: d[k] });
      i.addEventListener('input', () => { d[k] = i.value; });
      return h('label', null, [h('span', { text: label }), i]);
    }));
    const nm = h('input', { type: 'text', placeholder: '내 테마 이름', maxLength: 12, class: 'tname' });
    const mk = () => Object.assign({}, d, { line: PM.mix(d.border, d.bg, 0.84) });
    return h('div', { class: 'pcbox' }, [
      h('strong', { text: '내 테마 만들기' }), grid,
      h('div', { class: 'bar' }, [nm, h('button', { type: 'button', class: 'btn', text: '내 테마로 저장', onclick: () => {
        const name = nm.value.trim() || '내 테마 ' + ((S.userThemes || []).length + 1);
        const old = (S.userThemes || []).find(u => u.name === name);
        const t = Object.assign(mk(), { id: old ? old.id : 'u' + PM.uid(), name });
        S.userThemes = (S.userThemes || []).filter(u => u !== old).concat([t]);
        PM.applyTheme(t); PM.renderAll(); PM.commit(); PM.toast('"' + name + '" 테마를 저장하고 적용했습니다.');
      } })]),
      h('button', { type: 'button', class: 'btn ghost', text: '저장 없이 전체 적용', onclick: () => {
        const t = Object.assign(mk(), { id: 'custom', name: '직접 지정' });
        S.custom = t; PM.applyTheme(t); PM.renderAll(); PM.commit(); PM.toast('직접 고른 색을 전체에 적용했습니다.');
      } }),
      h('p', { class: 'note', text: '지금 테마의 색에서 시작합니다. 이름을 붙여 저장하면 위 "테마 색" 목록에 남고, × 로 지울 수 있습니다. 적용하면 모든 블록 색이 바뀝니다.' })
    ]);
  }

  PM.deleteSel = function () {
    if (!PM.sel) return;
    PM.state.blocks = PM.state.blocks.filter(b => b.id !== PM.sel);
    PM.sel = null; PM.renderBlocks(); PM.renderInspector(); PM.commit();
  };

  /* ---------- 이미지 업로드 ---------- */
  PM.pickImage = function (id) { PM.imgTarget = id; const f = $('file'); f.value = ''; f.click(); };

  PM.initFile = function () {
    $('file').addEventListener('change', e => {
      const isBg = PM.imgTarget === '__bg';
      const file = e.target.files[0], b = isBg ? PM.state : PM.get(PM.imgTarget);
      if (!file || !b) return;
      const rd = new FileReader();
      rd.onload = () => {
        const im = new Image();
        im.onload = async () => {
          const s = Math.min(1, (isBg ? 1400 : 900) / Math.max(im.width, im.height));
          const c = document.createElement('canvas');
          c.width = Math.round(im.width * s); c.height = Math.round(im.height * s);
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          const url = c.toDataURL('image/jpeg', 0.86), key = PM.uid();
          PM.imgs[key] = url;
          if (isBg) { b.bgImg = key; b.bgType = 'image'; PM.renderAll(); PM.commit(); return; }
          b.imgKey = key;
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
