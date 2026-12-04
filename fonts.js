/* fonts.js - 글꼴 목록.
 *
 * 글꼴 파일 묶음은 PM.FACES 에, 화면에 보일 글꼴 목록은 PM.FONTS 에 적습니다.
 *
 *  PM.FACES.이름 = { family: 'CSS 글꼴 이름', faces: [ { w: 굵기, url: '파일 주소', fmt: 'woff2', style: 'italic'(선택) } ] }
 *  PM.FONTS 한 줄  = { id: '고유이름', name: '목록에 보일 이름', css: '"CSS 글꼴 이름",대체글꼴', face: 'FACES 이름',
 *                      r: 보통 글씨 굵기, b: 굵게(B) 눌렀을 때 굵기 }
 *  구글 폰트는 face 대신  google: 'Noto+Sans+KR:wght@400;700'  를 적습니다.
 *  같은 글꼴의 얇음/굵음처럼 굵기만 다른 항목은 face 를 같게 하고 r, b 만 바꿔서 여러 줄로 적으면 됩니다.
 *  (눈누 글꼴은 각 글꼴 페이지의 사용 허가 범위를 확인한 것만 넣어 주세요.)
 */
window.PM = window.PM || {};
(function (PM) {
  const NN = 'https://cdn.jsdelivr.net/gh/';
  PM.FACES = {
    sweet: { family: 'Sweet', faces: [
      { w: 300, url: NN + 'projectnoonnu/noonfonts_2304-2@1.0/SUITE-Light.woff2', fmt: 'woff2' },
      { w: 500, url: NN + 'projectnoonnu/noonfonts_2304-2@1.0/SUITE-Medium.woff2', fmt: 'woff2' },
      { w: 800, url: NN + 'projectnoonnu/noonfonts_2304-2@1.0/SUITE-ExtraBold.woff2', fmt: 'woff2' }] },
    bithumb: { family: 'BithumbGothicOriginal', faces: [
      { w: 700, style: 'italic', url: NN + 'Project-Noonnu/2610082345@original/original/Bithumb Gothic Original.woff2', fmt: 'woff2' }] },
    hwalgong: { family: 'HsHwalgongGulim', faces: [
      { w: 300, url: NN + 'Project-Noonnu/2611111643@hs/hs/HSHwalgongGulim-SemiLight.woff2', fmt: 'woff2' },
      { w: 700, url: NN + 'Project-Noonnu/2611111643@hs/hs/HSHwalgongGulim-Bold.woff2', fmt: 'woff2' }] },
    mona12: { family: 'Mona12', faces: [
      { w: 400, url: NN + 'Project-Noonnu/2611030023@color-1792-1712/color-1792-1712/Mona12.woff2', fmt: 'woff2' },
      { w: 700, url: NN + 'Project-Noonnu/2611030026@color-1792-1713/color-1792-1713/Mona12.woff2', fmt: 'woff2' }] },
    d2coding: { family: 'D2Coding', faces: [
      { w: 400, url: NN + 'Project-Noonnu/2611121616@d2coding/d2coding/D2Coding-Ver1.4.0-20261003.woff2', fmt: 'woff2' },
      { w: 700, url: NN + 'Project-Noonnu/2611121616@d2coding/d2coding/D2CodingBold-Ver1.4.0-20261003.woff2', fmt: 'woff2' }] },
    pyeongchang: { family: 'PyeongchangPeace', faces: [
      { w: 300, url: NN + 'projectnoonnu/noonfonts_2206-02@1.0/PyeongChangPeace-Light.woff2', fmt: 'woff2' },
      { w: 700, url: NN + 'projectnoonnu/noonfonts_2206-02@1.0/PyeongChangPeace-Bold.woff2', fmt: 'woff2' }] },
    starrysky: { family: 'SchoolSafetyStarrySky', faces: [
      { w: 300, url: NN + 'projectnoonnu/2408-5@1.0/HakgyoansimByeolbichhaneulTTF-L.woff2', fmt: 'woff2' },
      { w: 700, url: NN + 'projectnoonnu/2408-5@1.0/HakgyoansimByeolbichhaneulTTF-B.woff2', fmt: 'woff2' }] },
    yoonchowoosan: { family: 'YoonChoWooSan', faces: [
      { w: 400, url: NN + 'projectnoonnu/2408@1.0/YoonChildfundkoreaManSeh.woff2', fmt: 'woff2' }] },
    chosun: { family: 'ChosunIlboMyungjo', faces: [
      { w: 400, url: NN + 'projectnoonnu/noonfonts_one@1.0/Chosunilbo_myungjo.woff', fmt: 'woff' }] },
    stella: { family: 'Stella', stretch: '75%', faces: [
      { w: 400, url: NN + 'Project-Noonnu/2608201622@stellar-serif/stellar-serif/Stellar_Serif_Bold_Condensed.woff2', fmt: 'woff2' }] },
    pretendard: { family: 'PretendardNN', faces: [
      { w: 300, url: NN + 'projectnoonnu/pretendard@1.0/Pretendard-Light.woff2', fmt: 'woff2' },
      { w: 400, url: NN + 'projectnoonnu/pretendard@1.0/Pretendard-Regular.woff2', fmt: 'woff2' },
      { w: 500, url: NN + 'projectnoonnu/pretendard@1.0/Pretendard-Medium.woff2', fmt: 'woff2' },
      { w: 700, url: NN + 'projectnoonnu/pretendard@1.0/Pretendard-Bold.woff2', fmt: 'woff2' },
      { w: 800, url: NN + 'projectnoonnu/pretendard@1.0/Pretendard-ExtraBold.woff2', fmt: 'woff2' }] }
  };

  const SANS = ',sans-serif', SERIF = ',serif';
  PM.FONTS = [
    { id: 'sys', name: '기본', css: '"Pretendard","Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif' },
    { id: 'pretendard-l', name: '프리텐다드 (얇음)', css: '"PretendardNN"' + SANS, face: 'pretendard', r: 300, b: 500 },
    { id: 'pretendard-m', name: '프리텐다드 (보통)', css: '"PretendardNN"' + SANS, face: 'pretendard', r: 400, b: 700 },
    { id: 'pretendard-b', name: '프리텐다드 (굵음)', css: '"PretendardNN"' + SANS, face: 'pretendard', r: 700, b: 800 },
    { id: 'noto-sans', name: '노토 산스', css: '"Noto Sans KR"' + SANS, google: 'Noto+Sans+KR:wght@300;400;500;700', r: 400, b: 700 },
    { id: 'sweet-l', name: '스위트 (얇음)', css: '"Sweet"' + SANS, face: 'sweet', r: 300, b: 500 },
    { id: 'sweet-m', name: '스위트 (중간)', css: '"Sweet"' + SANS, face: 'sweet', r: 500, b: 800 },
    { id: 'sweet-b', name: '스위트 (굵음)', css: '"Sweet"' + SANS, face: 'sweet', r: 800, b: 800 },
    { id: 'bithumb', name: '빗썸고딕', css: '"BithumbGothicOriginal"' + SANS, face: 'bithumb', r: 700, b: 700 },
    { id: 'hwalgong-l', name: 'HS활공굴림 (얇음)', css: '"HsHwalgongGulim"' + SANS, face: 'hwalgong', r: 300, b: 700 },
    { id: 'hwalgong-b', name: 'HS활공굴림 (굵음)', css: '"HsHwalgongGulim"' + SANS, face: 'hwalgong', r: 700, b: 700 },
    { id: 'mona12', name: '모나12', css: '"Mona12"' + SANS, face: 'mona12', r: 400, b: 700 },
    { id: 'd2coding', name: 'D2코딩', css: '"D2Coding",monospace', face: 'd2coding', r: 400, b: 700 },
    { id: 'pyeongchang-l', name: '평창평화체 (얇음)', css: '"PyeongchangPeace"' + SANS, face: 'pyeongchang', r: 300, b: 700 },
    { id: 'pyeongchang-b', name: '평창평화체 (굵음)', css: '"PyeongchangPeace"' + SANS, face: 'pyeongchang', r: 700, b: 700 },
    { id: 'starrysky-l', name: '학교안심 별빛하늘 (얇음)', css: '"SchoolSafetyStarrySky"' + SANS, face: 'starrysky', r: 300, b: 700 },
    { id: 'starrysky-b', name: '학교안심 별빛하늘 (굵음)', css: '"SchoolSafetyStarrySky"' + SANS, face: 'starrysky', r: 700, b: 700 },
    { id: 'yoonchowoosan', name: '윤초록우산어린이', css: '"YoonChoWooSan"' + SANS, face: 'yoonchowoosan', r: 400, b: 400 },
    { id: 'chosun', name: '조선명조', css: '"ChosunIlboMyungjo"' + SERIF, face: 'chosun', r: 400, b: 400 },
    { id: 'stella', name: '스텔라체 (장체)', css: '"Stella"' + SERIF, face: 'stella', r: 400, b: 400 }
  ];

  PM.font = id => PM.FONTS.find(f => f.id === id) || PM.FONTS[0];
  PM.fontCss = id => PM.font(id).css;
  PM.fontWeight = (id, bold) => { const f = PM.font(id); return bold ? (f.b || 700) : (f.r || 400); };

  const loaded = {}, faceDone = {};
  // 글꼴 파일을 불러오고(한 번만), 다 불러오면 화면을 다시 그림
  PM.useFont = function (id) {
    const f = PM.font(id);
    if (loaded[f.id]) return loaded[f.id];
    const first = f.css.split(',')[0];
    let wait = Promise.resolve();
    if (f.google) {
      const l = document.createElement('link');
      l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + f.google + '&display=swap';
      wait = new Promise(res => { l.onload = res; l.onerror = res; });
      document.head.appendChild(l);
    }
    if (f.face && !faceDone[f.face]) {
      faceDone[f.face] = true;
      const fc = PM.FACES[f.face], st = document.createElement('style');
      st.textContent = fc.faces.map(x => `@font-face{font-family:"${fc.family}";src:url("${encodeURI(x.url)}") format("${x.fmt}");font-weight:${x.w};${x.style ? 'font-style:' + x.style + ';' : ''}${fc.stretch ? 'font-stretch:' + fc.stretch + ';' : ''}font-display:swap}`).join('\n');
      document.head.appendChild(st);
    }
    loaded[f.id] = wait.then(() => Promise.all([
      document.fonts.load(`${f.r || 400} 16px ${first}`, '가A'), document.fonts.load(`${f.b || 700} 16px ${first}`, '가A')]))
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
