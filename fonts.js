/* fonts.js - 글꼴 목록. 글꼴을 추가하려면 아래 PM.FONTS 배열에 한 줄을 더하면 됩니다.
 *
 *  { id: '고유이름', name: '화면에 보일 이름', css: '"CSS 글꼴 이름", 대체글꼴', google: '구글폰트 주소 조각' }
 *    google: https://fonts.google.com 에서 글꼴을 고르면 나오는 family= 뒤의 값
 *            (예: 'Nanum+Myeongjo:wght@400;700')
 *  직접 올린 글꼴 파일을 쓸 때는 google 대신  file: 'fonts/내글꼴.woff2'  를 적습니다.
 *  굵은 글씨(B)를 쓰려면 400과 700 두께를 모두 불러오는 글꼴이 좋습니다.
 */
window.PM = window.PM || {};
(function (PM) {
  PM.FONTS = [
    { id: 'sys', name: '기본', css: '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif' },
    { id: 'nanum-myeongjo', name: '나눔명조', css: '"Nanum Myeongjo",serif', google: 'Nanum+Myeongjo:wght@400;700' },
    { id: 'gowun-dodum', name: '고운돋움', css: '"Gowun Dodum",sans-serif', google: 'Gowun+Dodum' },
    { id: 'black-han', name: '블랙 한 산스', css: '"Black Han Sans",sans-serif', google: 'Black+Han+Sans' },
    { id: 'jua', name: '주아', css: '"Jua",sans-serif', google: 'Jua' }
  ];

  PM.font = id => PM.FONTS.find(f => f.id === id) || PM.FONTS[0];
  PM.fontCss = id => PM.font(id).css;

  const loaded = {};
  // 글꼴 파일을 불러오고(한 번만), 다 불러오면 화면을 다시 그림
  PM.useFont = function (id) {
    const f = PM.font(id);
    if (loaded[f.id]) return loaded[f.id];
    let wait = Promise.resolve();
    if (f.google) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f.google + '&display=swap';
      wait = new Promise(res => { l.onload = res; l.onerror = res; });
      document.head.appendChild(l);
    }
    if (f.file) {
      const fam = f.css.split(',')[0].replace(/["']/g, '');
      const st = document.createElement('style');
      st.textContent = `@font-face{font-family:"${fam}";src:url("${f.file}");font-display:swap}`;
      document.head.appendChild(st);
    }
    const first = f.css.split(',')[0];
    loaded[f.id] = wait.then(() => Promise.all([document.fonts.load('400 16px ' + first), document.fonts.load('700 16px ' + first)]))
      .catch(() => { }).then(() => { if (PM.renderBlocks) PM.renderBlocks(); });
    return loaded[f.id];
  };

  // 지금 쓰는 글꼴을 모두 불러옴 (저장 이미지를 만들기 전에도 호출)
  PM.useFonts = function () {
    const ids = new Set([PM.state.font || 'sys']);
    PM.state.blocks.forEach(b => { if (b.font) ids.add(b.font); });
    return Promise.all([...ids].map(PM.useFont));
  };
})(window.PM);
