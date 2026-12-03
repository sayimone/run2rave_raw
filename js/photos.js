/* 코스 풍경 사진 — 달리면서 보는 눈높이의 길 사진 (항공·전망 사진 제외), Wikimedia Commons (각 사진의 저작자·라이선스는 credit, 원본은 page)
 * 코스를 고르면 코스 카드 위에, 출발 전 화면 뒤에 깔린다. 1280px 썸네일을 바로 불러온다.
 */
const PHOTOS = {
  easy: null,   // 기존 사진이 다른 장소(히로시마 노면전차)여서 비워 둠 → 아래 PHOTO_SOURCES에서 불러온다
  cheonggye: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/2/26/Cheonggyecheon_playing_with_water_II.jpg/1280px-Cheonggyecheon_playing_with_water_II.jpg', credit: 'Smiley.toerist', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Cheonggyecheon_playing_with_water_II.jpg' },
  seokchon: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/b5/%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%283%29.jpg/1280px-%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_%283%29.jpg', credit: 'Jocelyndurrey', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:%EC%84%9D%EC%B4%8C_%ED%98%B8%EC%88%98%EA%B3%B5%EC%9B%90_(3).jpg' },
  normal: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Hangang_Park_%2869068419%29.jpeg/1280px-Hangang_Park_%2869068419%29.jpeg', credit: 'Jaeseop An', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Hangang_Park_(69068419).jpeg' },
  yeouido: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/04/Hangang_Yeouido_Spring_Flower_Festival_%284402810361%29.jpg/1280px-Hangang_Yeouido_Spring_Flower_Festival_%284402810361%29.jpg', credit: 'Korea.net / KOCIS', license: 'CC BY-SA 2.0', page: 'https://commons.wikimedia.org/wiki/File:Hangang_Yeouido_Spring_Flower_Festival_(4402810361).jpg' },
  yangjae: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/BRINKHOFF_003230.jpg/1280px-BRINKHOFF_003230.jpg', credit: 'Sven Brinkhoff', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:BRINKHOFF_003230.jpg' },
  olympic: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/9/91/Mongchong1.jpg/1280px-Mongchong1.jpg', credit: 'Straitgate', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Mongchong1.jpg' },
  hard: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Namsan_Afternoon_Stroll.jpg/1280px-Namsan_Afternoon_Stroll.jpg', credit: 'Science Shrestha', license: 'CC BY-SA 3.0', page: 'https://commons.wikimedia.org/wiki/File:Namsan_Afternoon_Stroll.jpg' },
  inwang: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Yoon_Dongju_13_%287869276096%29.jpg/1280px-Yoon_Dongju_13_%287869276096%29.jpg', credit: 'Korea.net / KOCIS (Jeon Han)', license: 'CC BY-SA 2.0', page: 'https://commons.wikimedia.org/wiki/File:Yoon_Dongju_13_(7869276096).jpg' },
  haneul: { src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/83/Silver_grass_in_the_Sky_Park.jpg/1280px-Silver_grass_in_the_Sky_Park.jpg', credit: 'Ji-soo Seo', license: 'CC BY-SA 4.0', page: 'https://commons.wikimedia.org/wiki/File:Silver_grass_in_the_Sky_Park.jpg' }
};

/* 「바꿔요」로 넘겨 볼 같은 장소의 다른 사진 — Wikimedia Commons에서 실시간으로 찾는다.
 * cat: Commons 분류(그 장소 사진만 모인 곳), q: 검색어. 앞에서부터 차례로 찾고, 지도·로고·항공사진은 거른다. */
const PHOTO_SOURCES = {
  easy:      [{ cat: 'Gyeongchun Line Forest Park' }, { q: '경춘선숲길' }, { q: 'Gyeongchun Line Forest' }, { q: '경춘선 숲길 공릉' }],
  cheonggye: [{ cat: 'Cheonggyecheon' }, { q: 'Cheonggyecheon stream' }],
  seokchon:  [{ cat: 'Seokchon Lake' }, { q: 'Seokchon Lake' }, { q: '석촌호수' }],
  normal:    [{ cat: 'Banpo Hangang Park' }, { q: 'Banpo Hangang Park' }, { q: '반포한강공원' }],
  yeouido:   [{ cat: 'Yeouido Hangang Park' }, { q: 'Yeouido Hangang Park' }, { q: '여의도한강공원' }],
  yangjae:   [{ cat: 'Yangjaecheon' }, { q: 'Yangjaecheon' }, { q: '양재천' }],
  olympic:   [{ cat: 'Olympic Park, Seoul' }, { q: 'Olympic Park Seoul' }, { q: 'Mongchontoseong' }],
  hard:      [{ q: 'Namsan Park Seoul trail' }, { cat: 'Namsan Park' }, { q: '남산 산책로' }, { q: 'Namsan Seoul walk' }],
  inwang:    [{ cat: 'Inwangsan' }, { q: 'Inwangsan' }, { q: '인왕산 자락길' }],
  haneul:    [{ cat: 'Haneul Park' }, { q: 'Haneul Park Seoul' }, { q: '하늘공원' }]
};

