/* RUN2RAVE 오리지널 테크노 10곡 — 브라우저에서 실시간 합성 (js/beat.js)
 *
 * 패턴: 한 마디 16스텝. 문자열은 x = 연주, . = 쉼. 16의 배수면 여러 마디 패턴(2·4마디 변주),
 *       3·5·7처럼 16과 안 맞는 길이면 폴리리듬(4/4 위를 엇갈려 돌며 몇 마디마다 다른 모양이 된다).
 * prog: 코드 진행 { len: 코드 하나가 몇 마디, roots: 루트 이동(반음), chords: 구성음 }. 베이스·코드·아르프가 따라간다.
 * 레이어(kit 항목·layers)마다
 *   tier  — 콤보로 쌓이는 층. 0 = 처음부터, 1 = 콤보 8, 2 = 콤보 16(FEVER)
 *   enter — 인트로에서 들어오는 마디
 *   sec   — 이 구간에서만 (예: ['break'] = 브레이크 멜로디)
 *   wave  — 악기. pluck·super·saw·square(신스) / ep(일렉피아노)·piano(레이브 피아노)·bell·mallet(마림바)·
 *           organ·vox(보컬 찹)·strings·choir·reed(멜로디카)
 * 곡마다: swing(뒤 16분을 늦추는 정도) · pump(사이드체인 깊이)
 *
 * 드럼은 곡마다 킥과 백비트(2·4박) 소리가 모두 다르다. 퍼커션은 처음 2~3개, 티어마다 하나씩 더한다.
 */
const _ = null;
const cat = (...a) => [].concat(...a);
const R = (p, n) => p.repeat(n);
const BB = '....x.......x...';            // 2·4박
const OFF = '..x...x...x...x.';           // 뒷박
const S16 = 'xxxxxxxxxxxxxxxx';

const TRACKS = [
  /* ---- 쉬움: 딥·멜로딕·미니멀. 스윙 있는 그루브 ---- */
  {
    id: 'warmup', name: 'Warm Up', bpm: 120, mood: 'DEEP HOUSE', root: 33,   // A 마이너 — Am9 ↔ Fmaj9
    swing: 0.1, pump: 0.45,
    kick: 'x...x...x...x...', kickType: 'dusty',
    prog: { len: 4, roots: [0, -4], chords: [[0, 3, 7, 10, 14], [0, 4, 7, 11, 14]] },
    kit: {
      snap: { p: BB, enter: 2 },
      shaker: { p: S16, vol: 0.6 },
      conga: { p: '..x..x....x...x.' + '..x..x...x..x.x.', enter: 1, vol: 0.8 },
      ohat: { p: OFF, tier: 1, f: 6500, vol: 0.8 },
      rim: { p: '..x', tier: 2, vol: 0.6 }                         // 3스텝 폴리리듬
    },
    layers: [
      { kind: 'bass', type: 'sub', len: 3, enter: 1,
        notes: cat([0, _, _, _, _, _, 0, _, _, _, 0, _, _, _, _, _], [0, _, _, _, _, _, 0, _, _, _, _, _, 7, _, 10, _]) },
      { kind: 'stab', wave: 'ep', vol: 0.09, p: '......x.......x.' + '...x......x...x.', len: 3, enter: 2 },   // 로즈 코드
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 1 },
      { kind: 'lead', wave: 'bell', vol: 0.07, tier: 2,
        notes: cat([12, _, _, _, _, _, 19, _, _, _, _, 15, _, _, _, _], [_, _, 17, _, _, _, _, _, 15, _, _, _, 12, _, _, _],
                   [12, _, _, _, _, _, 19, _, _, _, _, 22, _, _, _, _], [_, _, 19, _, _, 17, _, _, 15, _, _, _, _, _, _, _]) },
      { kind: 'lead', wave: 'mallet', vol: 0.1, sec: ['break'],
        notes: cat([12, _, _, 15, _, _, 19, _, _, _, 17, _, 15, _, _, _], [14, _, _, _, _, _, 12, _, _, _, _, _, _, _, _, _],
                   [15, _, _, 19, _, _, 22, _, _, _, 19, _, 17, _, _, _], [19, _, _, _, _, _, _, _, 24, _, _, _, _, _, _, _]) }
    ]
  },
  {
    id: 'limelight', name: 'Lime Light', bpm: 122, mood: 'MELODIC', root: 38,   // D 마이너 — Dm · Bb · F · C
    swing: 0.04, pump: 0.55,
    kick: 'x...x...x...x...', kickType: 'deep',
    prog: { len: 2, roots: [0, -4, 3, -2], chords: [[0, 3, 7, 10], [0, 4, 7, 11], [0, 4, 7, 9], [0, 4, 7, 10]] },
    kit: {
      hallclap: { p: BB, enter: 2 },
      hat: { p: S16, vol: 0.7, f: 9000, dec: 0.025 },
      ohat: { p: OFF, tier: 1 },
      tamb: { p: OFF, tier: 2, vol: 0.8 }
    },
    layers: [
      { kind: 'bass', type: 'sub', len: 2, enter: 1, notes: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 12] },
      { kind: 'arp', enter: 2, wave: 'pluck', vol: 0.05, cut: [600, 3800],
        deg: [0, _, 2, 1, _, 3, _, 2, 0, _, 2, 1, _, 4, _, 3] },
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 1 },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 1, p: '..........x..x..' + '...x............', len: 2 },   // '아·오' 보컬 찹
      { kind: 'lead', tier: 2, wave: 'saw', vol: 0.045, legato: true, cut: [900, 3200],
        notes: cat([7, _, _, _, _, _, 5, _, 3, _, _, _, 2, _, _, _], [0, _, _, _, _, _, _, _, _, _, 2, _, 3, _, _, _],
                   [5, _, _, _, _, _, 3, _, 0, _, _, _, -2, _, _, _], [-4, _, _, _, _, _, _, _, _, _, -2, _, 0, _, _, _],
                   [3, _, _, _, _, _, 7, _, _, _, _, _, 5, _, 3, _], [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _],
                   [-2, _, _, _, _, _, 2, _, _, _, 5, _, _, _, 3, _], [2, _, _, _, _, _, _, _, -2, _, 0, _, 2, _, _, _]) },
      { kind: 'stab', wave: 'ep', vol: 0.08, sec: ['break'], p: 'x.......' + '..x.....', len: 6 },
      { kind: 'lead', wave: 'bell', vol: 0.06, sec: ['break'],
        notes: cat([7, _, _, _, 5, _, _, _, 3, _, _, _, 2, _, _, _], [0, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) }
    ]
  },
  {
    id: 'riverside', name: 'Riverside', bpm: 124, mood: 'MINIMAL', root: 36,   // C 마이너 — 거의 한 코드, 리듬으로 움직인다
    swing: 0.12, pump: 0.35,
    kick: R('x...x...x...x...', 3) + 'x...x...x...x.x.', kickType: 'tight',
    prog: { len: 4, roots: [0, 0, 0, -2], chords: [[0, 3, 7, 10]] },
    kit: {
      tclap: { p: BB, enter: 2 },
      tick: 'x.xx..x.x.xx..x.',
      rim: { p: '.x..x', enter: 2, vol: 0.8 },                     // 5스텝 폴리리듬
      clave: { p: '..x.x..', tier: 1 },                            // 7스텝
      ohat: { p: OFF, tier: 2, vol: 0.7 }
    },
    layers: [
      { kind: 'bass', type: 'rolling', len: 1, enter: 1, cut: [250, 1700],
        notes: cat([_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _], [_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _],
                   [_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _], [_, _, 0, 0, _, _, 0, _, _, _, 0, _, 7, _, 5, 3]) },
      { kind: 'lead', wave: 'mallet', vol: 0.1, enter: 2,             // 1.5마디로 돌아 엇갈리는 마림바
        notes: [12, _, _, 15, _, 19, _, _, _, _, 15, _, _, _, _, _, _, _, 22, _, 19, _, _, _] },
      { kind: 'stab', wave: 'ep', vol: 0.07, tier: 1, p: '......x.........' + '...........x....', len: 2 },
      { kind: 'arp', tier: 2, wave: 'bell', vol: 0.045, oct: 12, deg: [0, _, 2, _, 1, _, 3] },
      { kind: 'pad', wave: 'choir', vol: 0.05, sec: ['break'] }
    ]
  },
  /* ---- 보통: 피크 타임. 몰아치는 베이스와 퍼커션 ---- */
  {
    id: 'nightbus', name: 'Night Bus', bpm: 128, mood: 'DUB TECHNO', root: 31,   // G 마이너 — 덥 코드 Gm9 ↔ Fm9
    swing: 0.06, pump: 0.55,
    kick: 'x...x...x...x...', kickType: 'muffled',
    prog: { len: 4, roots: [0, -2], chords: [[0, 3, 7, 10, 14]] },
    kit: {
      dubsnare: { p: BB, enter: 2 },
      hat: { p: 'x.xxx.xxx.xxx.xx', vol: 0.6, f: 6000, dec: 0.05 },  // 어둡고 긴 하이햇
      ohat: { p: OFF, f: 5500 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 1, vol: 0.8 },
      shaker: { p: S16, tier: 2, vol: 0.6 }
    },
    layers: [
      { kind: 'bass', type: 'rolling', len: 1, enter: 1, cut: [300, 2000],
        notes: cat([_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, _, 0, 0, _], [_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, 7, _, 10, _]) },
      { kind: 'stab', p: '...x.....x....x.' + '...x.....x......', len: 1, enter: 2, cut: [350, 2600] },   // 덥 코드
      { kind: 'pad', wave: 'choir', vol: 0.05, tier: 1 },
      { kind: 'lead', tier: 2, wave: 'reed', vol: 0.04, len: 3,                                          // 멜로디카 + 딜레이
        notes: cat([_, _, _, _, _, _, 7, _, _, _, 10, _, _, _, _, _], [_, _, _, _, _, _, 12, _, _, _, 10, _, 7, _, _, _]) },
      { kind: 'lead', wave: 'reed', vol: 0.04, sec: ['break'], legato: true,
        notes: cat([7, _, _, _, _, _, 10, _, _, _, 12, _, _, _, _, _], [14, _, _, _, _, _, 12, _, 10, _, _, _, 7, _, _, _],
                   [5, _, _, _, _, _, 7, _, _, _, 10, _, _, _, _, _], [7, _, _, _, _, _, _, _, _, _, _, _, _, _, _, _]) }
    ]
  },
  {
    id: 'pulse', name: 'Pulse', bpm: 130, mood: 'PEAK TIME', root: 33,   // A 마이너 — Am · G · F · E
    swing: 0, pump: 0.6,
    kick: 'x...x...x...x...', kickType: 'punch',
    prog: { len: 2, roots: [0, -2, -4, -5], chords: [[0, 3, 7], [0, 4, 7], [0, 4, 7], [0, 4, 7, 10]] },
    kit: {
      clap: BB,
      hat: S16,
      ohat: { p: OFF, enter: 2 },
      cowbell: { p: '...x......x..x..' + '...x......x.....', tier: 1, vol: 0.8 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 2 }
    },
    layers: [
      { kind: 'bass', type: 'rolling', len: 1, enter: 1, cut: [320, 2400],
        notes: cat([_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12], [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12],
                   [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12], [_, 0, 0, 0, _, 0, 0, 0, _, 0, 12, 0, _, 12, 10, 7]) },
      { kind: 'stab', wave: 'organ', vol: 0.055, p: 'x.....x.....x...', len: 1, enter: 2 },   // 90년대 하우스 오르간, 3-3-4
      { kind: 'pad', wave: 'strings', vol: 0.05, tier: 1 },
      { kind: 'arp', tier: 2, wave: 'super', vol: 0.04, len: 2, oct: 12, cut: [1200, 5000],
        deg: [3, _, _, 2, _, _, 3, _, _, 2, _, _, 1, _, 0, _] },
      { kind: 'stab', wave: 'vox', vol: 0.05, tier: 2, p: '................' + '..........x.x...', len: 1 },
      { kind: 'lead', wave: 'bell', vol: 0.06, sec: ['break'],
        notes: cat([12, _, _, 15, _, _, 19, _, _, _, _, _, 17, _, _, _], [14, _, _, _, _, _, 12, _, _, _, _, _, 11, _, _, _]) }
    ]
  },
  {
    id: 'acidrun', name: 'Acid Run', bpm: 132, mood: 'ACID', root: 36,   // C 마이너 — 4마디마다 Eb으로 올라간다
    swing: 0.06, pump: 0.4,
    kick: R('x...x...x...x...', 3) + 'x...x...x...x.x.', kickType: 'nine',
    prog: { len: 4, roots: [0, 3], chords: [[0, 3, 7, 10]] },
    kit: {
      snare: { p: BB, enter: 2, vol: 0.7 },
      crispy: S16,
      ohat: { p: OFF, enter: 2 },
      clave: { p: '...x..x', tier: 1 },
      ride: { p: 'x.x.x.x.x.x.x.x.', tier: 2, vol: 0.7 }
    },
    layers: [
      { kind: 'bass', type: 'acid', len: 1, drive: true, vol: 0.7, cut: [260, 5200],
        notes: cat([0, 0, 12, 0, 3, 0, 15, 0, 0, 12, 0, 10, 0, 7, 12, 3], [0, _, 12, 0, 3, _, 15, 12, 0, 12, _, 10, 7, _, 3, 5]),
        accent: 'x.x...x...x..x..' + 'x...x.x..x...x.x',
        slide: '..x.......x...x.' + '...x...x....x...' },
      { kind: 'stab', wave: 'vox', vol: 0.055, tier: 1, p: '...x..x....x..x.', len: 1 },
      { kind: 'hoover', tier: 2, p: 'x...............' + '................', len: 8 },
      { kind: 'pad', wave: 'strings', vol: 0.05, sec: ['break'] },
      { kind: 'lead', wave: 'piano', vol: 0.07, sec: ['break'],
        notes: cat([12, _, _, 15, _, _, 19, _, 22, _, _, _, 19, _, _, _], [15, _, _, _, _, _, 12, _, _, _, 10, _, 12, _, _, _]) }
    ]
  },
  {
    id: 'uphill', name: 'Uphill', bpm: 134, mood: 'HYPNOTIC', root: 33,   // A 마이너 ↔ G 마이너, 8마디씩
    swing: 0.03, pump: 0.45,
    kick: 'x...x...x...x...', kickType: 'hard',
    prog: { len: 8, roots: [0, -2], chords: [[0, 3, 7, 10]] },
    kit: {
      rim: { p: BB, enter: 2, vol: 0.9 },
      tick: S16,
      tom: { p: '..x.x', enter: 2, vol: 0.8 },                     // 5스텝 폴리리듬
      conga: { p: '.x..x..', tier: 1 },                            // 7스텝
      ohat: { p: OFF, tier: 2 }
    },
    layers: [
      { kind: 'arp', wave: 'saw', vol: 0.035, cut: [300, 3200], deg: [0, 2, 1] },     // 3음을 16분으로 → 3:4로 도는 최면
      { kind: 'bass', type: 'sub', len: 4, enter: 1, notes: [0, _, _, _, _, _, _, _, _, _, 0, _, _, _, _, _] },
      { kind: 'pad', wave: 'choir', vol: 0.05, tier: 1 },
      { kind: 'arp', tier: 2, wave: 'bell', vol: 0.04, oct: 12, deg: [4, _, 3, _, 5] },
      { kind: 'lead', wave: 'mallet', vol: 0.1, sec: ['break'], notes: [12, _, 15, _, 19, _, 15, _, 12, _, 10, _, 7, _, _, _] }
    ]
  },
  /* ---- 어려움: 새벽 창고 레이브. 디스토션 킥, 럼블, 애시드, 후버 ---- */
  {
    id: 'namsan', name: 'Namsan', bpm: 138, mood: 'WAREHOUSE', root: 34,   // Bb 프리지안 — 반음 위로 긴장
    swing: 0, pump: 0.5,
    kick: 'x...x...x...x...', kickType: 'industrial',
    prog: { len: 4, roots: [0, 1], chords: [[0, 3, 7]] },
    kit: {
      snare: { p: BB, enter: 2, vol: 0.8 },
      rumble: '.xxx.xxx.xxx.xxx',
      metal: { p: '..x..x....x..x.x', enter: 1 },
      crispy: { p: 'x.xxx.xxx.xxx.xx', tier: 1, vol: 0.8 },
      mohat: { p: OFF, tier: 2 }
    },
    rumbleVol: 0.34,
    layers: [
      { kind: 'riser', every: 8 },
      { kind: 'bass', type: 'reese', len: 2, drive: true, enter: 1,
        notes: cat([_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 1], [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 1],
                   [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 1], [_, _, 0, _, _, _, 0, _, _, _, 0, _, 12, _, 13, 1]) },
      { kind: 'pad', wave: 'choir', vol: 0.06, tier: 1 },
      { kind: 'hoover', tier: 2, p: 'x.......x.......', len: 6 },
      { kind: 'lead', wave: 'bell', vol: 0.06, sec: ['break'],
        notes: cat([12, _, _, _, 13, _, _, _, 15, _, _, _, 13, _, _, _], [12, _, _, _, _, _, _, _, 7, _, _, _, _, _, _, _]) }
    ]
  },
  {
    id: 'afterburn', name: 'Afterburn', bpm: 142, mood: 'INDUSTRIAL', root: 33,   // A — 마디마다 반음 위아래
    swing: 0, pump: 0.45,
    kick: 'x...x...x...x...', kickType: 'crush',
    prog: { len: 1, roots: [0, 1], chords: [[0, 7, 12]] },
    kit: {
      burst: { p: '....x.......x..x', enter: 1 },
      rumble: '.xxx.xxx.xxx.xxx',
      mohat: OFF,
      metal: { p: '.x..x..x..x..x..', tier: 1 },
      crispy: { p: S16, tier: 2, vol: 0.6 }
    },
    rumbleVol: 0.36,
    layers: [
      { kind: 'bass', type: 'acid', len: 1, drive: true, cut: [300, 4800],
        notes: [0, 12, 0, 12, 0, 12, 15, 0, 0, 12, 0, 12, 0, 24, 12, 12],
        accent: 'x..x..x.x..x..x.', slide: '.....x.......x..' },
      { kind: 'hoover', enter: 2, p: 'x...............', len: 6 },
      { kind: 'stab', wave: 'vox', vol: 0.06, tier: 1, p: '..x...x...x...x.', len: 1 },
      { kind: 'arp', tier: 2, wave: 'saw', vol: 0.03, oct: 12, cut: [1000, 4500],
        deg: [2, _, 2, 1, _, 2, _, 0, 2, _, 2, 1, _, 3, _, 2] },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] }
    ]
  },
  {
    id: 'ravefloor', name: 'Rave Floor', bpm: 145, mood: 'HARD RAVE', root: 38,   // D — D · C · Bb · C 파워 코드
    swing: 0, pump: 0.55,
    kick: 'x...x...x...x...', kickType: 'gabber',
    prog: { len: 1, roots: [0, -2, -4, -2], chords: [[0, 7, 12]] },
    kit: {
      raveclap: { p: BB, enter: 1 },
      mohat: OFF,
      tamb: { p: S16, vol: 0.45, enter: 2 },
      tom: { p: '............x.xx', tier: 1 },
      crispy: { p: S16, tier: 2, vol: 0.6 }
    },
    layers: [
      { kind: 'riser', every: 4 },
      { kind: 'bass', type: 'rolling', len: 1, drive: true, enter: 1, notes: [_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, _, 0, 0, 12] },
      { kind: 'hoover', enter: 1, p: 'x.....x.....x...', len: 4 },
      { kind: 'stab', wave: 'piano', vol: 0.08, tier: 1, p: 'x..x..x...x..x..', len: 2 },   // 레이브 피아노
      { kind: 'lead', tier: 2, wave: 'super', vol: 0.04, len: 2,
        notes: cat([12, _, _, 12, _, _, 10, _, _, 7, _, _, 5, _, 7, _], [12, _, _, 12, _, _, 15, _, _, 14, _, _, 10, _, _, _]) },
      { kind: 'stab', wave: 'piano', vol: 0.08, sec: ['break'], p: 'x.......x.......', len: 6 },
      { kind: 'pad', wave: 'strings', vol: 0.06, sec: ['break'] }
    ]
  }
];

/* 코스별 기본 곡: 10코스 모두 다른 곡, 쉬운 코스일수록 느린 BPM */
const DEFAULT_TRACK = {
  easy: 'limelight',      // 01 경춘선숲길 122
  cheonggye: 'warmup',    // 02 청계천 120
  seokchon: 'riverside',  // 03 석촌호수 124
  normal: 'pulse',        // 04 반포한강공원 130
  yeouido: 'nightbus',    // 05 여의도한강공원 128
  yangjae: 'acidrun',     // 06 양재천 132
  olympic: 'uphill',      // 07 올림픽공원 134
  hard: 'namsan',         // 08 남산 북측순환로 138
  inwang: 'afterburn',    // 09 인왕산 자락길 142
  haneul: 'ravefloor'     // 10 하늘공원·노을공원 145
};
