/* RUN2RAVE 오리지널 테크노 10곡 — 브라우저에서 실시간 합성 (js/beat.js)
 * 패턴: 한 마디 16스텝. 문자열은 x = 연주, . = 쉼. 음 배열은 루트 기준 반음 수, null = 쉼
 * enter: 레이어가 들어오는 마디 (게임 시작 기준)
 */
const _ = null;
const TRACKS = [
  {
    id: 'warmup', name: 'Warm Up', bpm: 120, mood: 'DEEP', root: 33,
    kick: 'x...x...x...x...', kickType: 'deep',
    ohat: '..x...x...x...x.', rim: '...x......x..x..', clap: '....x.......x...',
    bass: { type: 'sub', notes: [0, _, _, _, _, _, 0, _, _, _, 0, _, _, _, _, _], len: 3 },
    stab: { pattern: '......x.......x.', chords: [[12, 15, 19, 22], [10, 14, 17, 22]], len: 2 },
    pad: { chords: [[12, 15, 19], [10, 14, 17]] },
    enter: { bass: 1, stab: 2, pad: 4 }
  },
  {
    id: 'limelight', name: 'Lime Light', bpm: 122, mood: 'MELODIC', root: 38,
    kick: 'x...x...x...x...', kickType: 'punch',
    hat: 'x.x.x.x.x.x.x.x.', clap: '....x.......x...',
    bass: { type: 'sub', notes: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, _], len: 2 },
    arp: { notes: [24, 27, 31, 34, 31, 27, 24, 22, 24, 27, 31, 36, 31, 27, 24, 19], every: 1, len: 1 },
    pad: { chords: [[12, 15, 19], [8, 12, 15], [10, 14, 17], [7, 10, 14]] },
    enter: { bass: 1, arp: 2, pad: 2 }
  },
  {
    id: 'riverside', name: 'Riverside', bpm: 124, mood: 'MINIMAL', root: 36,
    kick: 'x...x...x...x...', kickType: 'punch',
    hat: 'x.xx..x.x.xx..x.', ohat: '..x...x...x...x.', rim: '..x..x....x..x..',
    bass: { type: 'rolling', notes: [_, _, 0, 0, _, _, 0, _, _, _, 0, 0, _, 3, _, _], len: 1 },
    blip: { notes: [36, _, _, _, _, _, 43, _, _, _, _, 39, _, _, _, _] },
    enter: { bass: 1, blip: 2 }
  },
  /* ---- 보통: 피크 타임. 몰아치는 베이스와 퍼커션 ---- */
  {
    id: 'nightbus', name: 'Night Bus', bpm: 128, mood: 'DUB DRIVE', root: 31,
    kick: 'x...x...x...x...', kickType: 'punch',
    hat: 'x.xxx.xxx.xxx.xx', ohat: '..x...x...x...x.', clap: '....x.......x...',
    bass: { type: 'rolling', notes: [_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, _, 0, 0, _], len: 1 },
    stab: { pattern: '...x.....x....x.', chords: [[12, 15, 19, 22]], len: 1 },
    riser: 8,
    enter: { bass: 1, stab: 2 }
  },
  {
    id: 'pulse', name: 'Pulse', bpm: 130, mood: 'PEAK TIME', root: 33,
    kick: 'x...x...x...x...', kickType: 'hard',
    hat: 'xxxxxxxxxxxxxxxx', ohat: '..x...x...x...x.', clap: '....x.......x...',
    metal: '...x......x..x..',
    bass: { type: 'rolling', notes: [_, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 0, _, 0, 0, 12], len: 1 },
    stab: { pattern: 'x.....x.....x...', chords: [[12, 15, 19], [10, 15, 19]], len: 1 },
    riser: 8,
    enter: { bass: 1, metal: 2, stab: 2 }
  },
  {
    id: 'acidrun', name: 'Acid Run', bpm: 132, mood: 'ACID', root: 36,
    kick: 'x...x...x...x...', kickType: 'hard',
    hat: 'x.xxx.xxx.xxx.xx', ohat: '..x...x...x...x.', clap: '....x.......x...',
    rumble: '..x...x...x...x.',
    bass: { type: 'acid', notes: [0, 0, 12, 0, 3, 0, 15, 0, 0, 12, 0, 10, 0, 7, 12, 3], accent: 'x.x...x...x..x..', len: 1, drive: true },
    riser: 8,
    enter: { bass: 1, rumble: 2 }
  },
  {
    id: 'uphill', name: 'Uphill', bpm: 134, mood: 'HYPNOTIC', root: 33,
    kick: 'x...x...x...x...', kickType: 'hard',
    hat: 'xxxxxxxxxxxxxxxx', ohat: '..x...x...x...x.', clap: '....x.......x...', tom: 'x..x..x...x..x..',
    rumble: '.xx..xx..xx..xx.',
    arp: { notes: [24, 31, 27, 24, 31, 27, 24, 31, 27, 24, 31, 27, 24, 31, 27, 34], every: 1, len: 1, saw: true, vol: 0.04 },
    riser: 8,
    enter: { rumble: 1, arp: 1, tom: 2 }
  },
  /* ---- 어려움: 새벽 창고 레이브. 디스토션 킥, 럼블, 애시드, 후버 ---- */
  {
    id: 'namsan', name: 'Namsan', bpm: 138, mood: 'WAREHOUSE', root: 34,
    kick: 'x...x...x...x...', kickType: 'industrial',
    rumble: '.xxx.xxx.xxx.xxx', rumbleVol: 0.34,
    hat: 'xxxxxxxxxxxxxxxx', ohat: '..x...x...x...x.', clap: '....x.......x...',
    metal: '..x..x....x..x.x',
    bass: { type: 'reese', notes: [_, _, 0, _, _, _, 0, _, _, _, 0, _, _, _, 0, 1], len: 2, drive: true },
    riser: 8,
    enter: { bass: 1, metal: 1 }
  },
  {
    id: 'afterburn', name: 'Afterburn', bpm: 142, mood: 'INDUSTRIAL', root: 33,
    kick: 'x...x...x...x...', kickType: 'industrial',
    rumble: '.xxx.xxx.xxx.xxx', rumbleVol: 0.36,
    hat: 'xxxxxxxxxxxxxxxx', ohat: '..x...x...x...x.', clap: '....x.......x..x',
    metal: '.x..x..x..x..x..',
    bass: { type: 'acid', notes: [0, 12, 0, 13, 0, 12, 15, 0, 0, 12, 0, 13, 0, 24, 12, 13], accent: 'x..x..x.x..x..x.', len: 1, drive: true },
    hoover: { pattern: 'x...............', chords: [[0, 7, 12], [1, 8, 13]], len: 6 },
    riser: 4,
    enter: { bass: 1, hoover: 2 }
  },
  {
    id: 'ravefloor', name: 'Rave Floor', bpm: 145, mood: 'HARD RAVE', root: 38,
    kick: 'x...x...x...x...', kickType: 'industrial',
    rumble: '.xxx.xxx.xxx.xxx', rumbleVol: 0.34,
    hat: 'xxxxxxxxxxxxxxxx', ohat: '..x...x...x...x.', clap: '....x.......x...',
    metal: '...x..x....x..x.',
    bass: { type: 'rolling', notes: [_, 0, 0, _, _, 0, 0, _, _, 0, 0, _, _, 0, 0, 12], len: 1, drive: true },
    hoover: { pattern: 'x.....x.....x...', chords: [[0, 7, 12], [-2, 5, 10], [-4, 3, 8], [-2, 5, 10]], len: 4 },
    arp: { notes: [24, 31, 36, 31, 24, 31, 36, 39, 24, 31, 36, 31, 22, 29, 34, 29], every: 1, len: 1, saw: true, vol: 0.035 },
    riser: 4,
    enter: { bass: 1, hoover: 1, arp: 2 }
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
