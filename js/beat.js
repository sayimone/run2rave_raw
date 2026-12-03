/* 음악 엔진: Web Audio로 테크노 곡(js/tracks.js)을 실시간 합성하고 정확한 시각에 예약한다.
 * 박자 판정은 이 엔진의 시계(ctx.currentTime)를 기준으로 하므로, 일시정지는 시계를 멈추는 방식(suspend)이다.
 */
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

class BeatEngine {
  constructor() {
    this.ctx = null;
    this.timer = null;
    this.paused = false;
  }

  /* 사용자 탭 안에서 호출해야 브라우저가 소리를 허락한다 */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      this._build(new AC());
    }
    if (this.ctx.state === 'suspended' && !this.paused) this.ctx.resume();
  }

  /* 소리 그래프(마스터·딜레이·리버브)를 주어진 컨텍스트 위에 만든다 */
  _build(c) {
    {
      this.ctx = c;
      this.master = c.createGain();
      this.master.gain.value = 0.7;
      const comp = c.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
      this.master.connect(comp).connect(c.destination);
      // 딜레이(덥 에코)
      this.delay = c.createDelay(2);
      const fb = c.createGain(); fb.gain.value = 0.42;
      const dl = c.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 2200;
      this.delayIn = c.createGain(); this.delayIn.gain.value = 0.5;
      this.delayIn.connect(this.delay); this.delay.connect(dl).connect(fb).connect(this.delay);
      dl.connect(this.master);
      // 리버브
      this.verb = c.createConvolver();
      this.verb.buffer = this._impulse(2.4);
      this.verbIn = c.createGain(); this.verbIn.gain.value = 0.35;
      this.verbIn.connect(this.verb).connect(this.master);
      this.noise = this._makeNoise();
      this.drive = c.createWaveShaper();
      const curve = new Float32Array(1024);
      for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 4); }
      this.drive.curve = curve;
      const dg = c.createGain(); dg.gain.value = 0.55;
      this.drive.connect(dg).connect(this.master);
    }
  }

  /* 곡을 bars마디 길이의 끊김 없는 루프 오디오로 미리 만든다(오디오 태그로 틀면 화면이 꺼져도 재생된다).
   * 2배 길이로 만든 뒤 뒤쪽 절반을 잘라 써서, 처음에도 앞 마디의 리버브·딜레이 꼬리가 이어지게 한다. */
  static async renderLoop(track, bpm, bars = 8) {
    const sr = 44100, loopSec = bars * 4 * 60 / bpm;
    const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const off = new OAC(2, Math.ceil(loopSec * 2 * sr), sr);
    const e = new BeatEngine();
    e._build(off);
    e.interval = 60 / bpm; e.countIn = 0; e.preview = true; e.track = track;
    e.delay.delayTime.value = e.interval * 0.75;
    e.startTime = 0; e.nextStep = 0;
    e.now = () => loopSec * 2 - 0.2;
    e._schedule();
    const buf = await off.startRendering();
    const from = Math.round(loopSec * sr), n = Math.round(loopSec * sr);
    return BeatEngine.wav([buf.getChannelData(0).subarray(from, from + n), buf.getChannelData(1).subarray(from, from + n)], sr);
  }

  static wav(chs, sr) {
    const n = chs[0].length, data = new DataView(new ArrayBuffer(44 + n * 4));
    const str = (o, t) => { for (let i = 0; i < t.length; i++) data.setUint8(o + i, t.charCodeAt(i)); };
    str(0, 'RIFF'); data.setUint32(4, 36 + n * 4, true); str(8, 'WAVEfmt ');
    data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, 2, true);
    data.setUint32(24, sr, true); data.setUint32(28, sr * 4, true); data.setUint16(32, 4, true); data.setUint16(34, 16, true);
    str(36, 'data'); data.setUint32(40, n * 4, true);
    let o = 44;
    for (let i = 0; i < n; i++) for (let c = 0; c < 2; c++) { const v = Math.max(-1, Math.min(1, chs[c][i])); data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([data], { type: 'audio/wav' });
  }

  now() { return this.ctx ? this.ctx.currentTime : performance.now() / 1000; }

  /* 소리가 실제로 귀에 닿는 지연 */
  latency() {
    if (!this.ctx) return 0;
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0) * 0.5;
  }

  /* opts: countIn(박), preview(모든 레이어 바로) */
  start(bpm, track, opts = {}) {
    this.stop();
    this.unlock();
    this.paused = false;
    if (this.ctx.state === 'suspended') this.ctx.resume();
    this.interval = 60 / bpm;
    this.countIn = opts.countIn || 0;
    this.preview = !!opts.preview;
    this.track = track;
    this.delay.delayTime.value = this.interval * 0.75;   // 점8분 딜레이
    this.startTime = this.now() + 0.15;
    this.nextStep = 0;           // 16분음표 단위
    this._schedule();
    this.timer = setInterval(() => this._schedule(), 25);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
  }

  pause() {
    if (!this.ctx || this.paused) return;
    this.paused = true;
    this.ctx.suspend();
  }

  resume() {
    if (!this.ctx || !this.paused) return Promise.resolve();
    this.paused = false;
    return this.ctx.resume();
  }

  /* 연주 중에 템포 바꾸기: 다음에 칠 16분음표 자리는 그대로 두고, 그 뒤부터 새 간격으로 */
  setTempo(bpm) {
    if (!this.ctx || !this.interval) return;
    const next = this.startTime + this.nextStep * this.interval / 4;
    this.interval = 60 / bpm;
    this.startTime = next - this.nextStep * this.interval / 4;
    this.delay.delayTime.setTargetAtTime(this.interval * 0.75, this.now(), 0.05);
  }

  beatTime(i) { return this.startTime + i * this.interval; }

  _on(layer, bar) {
    if (this.preview) return true;
    const e = this.track.enter || {};
    return bar >= (e[layer] || 0);
  }

  _schedule() {
    if (!this.ctx || this.paused) return;
    const ahead = this.now() + 0.12;
    const step = this.interval / 4;
    const T = this.track;
    while (this.startTime + this.nextStep * step < ahead) {
      const n = this.nextStep++;
      const beat = Math.floor(n / 4);
      const t = this.startTime + n * step;
      if (beat < this.countIn) {                         // 카운트인: 박마다 클릭
        if (n % 4 === 0) this._click(t, beat === this.countIn - 1 ? 1600 : 1100);
        continue;
      }
      const s = n % 16;
      const bar = Math.floor((beat - this.countIn) / 4);
      const x = (p) => p && p[s] === 'x';
      if (x(T.kick)) this._kick(t, T.kickType);
      if (T.kit) for (const k in T.kit) if (x(T.kit[k]) && this._on(k, bar)) this._drum(k, t, s, T);
      if (T.riser && this._on('riser', bar) && s === 0 && bar % T.riser === T.riser - 1) this._riser(t, this.interval * 4);
      if (T.hoover && this._on('hoover', bar) && x(T.hoover.pattern)) {
        const ch = T.hoover.chords[bar % T.hoover.chords.length];
        this._hoover(t, ch.map((m) => mtof(T.root + 12 + m)), step * T.hoover.len);
      }

      if (T.bass && this._on('bass', bar)) {
        const v = T.bass.notes[s];
        if (v !== null && v !== undefined) this._bass(t, mtof(T.root + v), step * T.bass.len, T.bass.type, x(T.bass.accent), T.bass.drive);
      }
      if (T.stab && this._on('stab', bar) && x(T.stab.pattern)) {
        const ch = T.stab.chords[bar % T.stab.chords.length];
        this._stab(t, ch.map((m) => mtof(T.root + 24 + m)), step * T.stab.len);
      }
      if (T.arp && this._on('arp', bar)) {
        const v = T.arp.notes[s];
        if (v !== null && v !== undefined) this._lead(t, mtof(T.root + 24 + v), step * T.arp.len, T.arp.vol || 0.05, true, T.arp.saw);
      }
      if (T.lead && this._on('lead', bar)) {
        const v = T.lead.notes[s];
        if (v !== null && v !== undefined) this._lead(t, mtof(T.root + 24 + v), step * 1.5, 0.09, false);
      }
      if (T.blip && this._on('blip', bar)) {
        const v = T.blip.notes[s];
        if (v !== null && v !== undefined) this._blip(t, mtof(T.root + v + 24));
      }
      if (T.pad && this._on('pad', bar) && s === 0 && bar % 2 === 0) {
        const ch = T.pad.chords[(bar / 2) % T.pad.chords.length];
        this._pad(t, ch.map((m) => mtof(T.root + 24 + m)), this.interval * 8);
      }
    }
  }

  /* ---------- 악기 ---------- */
  _env(g, t, peak, a, d) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t + a + d);
  }

  /* 킥 종류: 곡마다 다른 킥을 쓴다(한 킥은 최대 두 곡) */
  _kick(t, type = 'punch') {
    if (type === 'industrial') return this._kickHard(t);
    const K = {
      deep:    { f0: 120, f1: 38, sw: 0.12, dec: 0.5 },
      punch:   { f0: 150, f1: 45, sw: 0.12, dec: 0.34 },
      hard:    { f0: 190, f1: 45, sw: 0.12, dec: 0.28, drive: true },
      tight:   { f0: 320, f1: 62, sw: 0.04, dec: 0.17, click: 0.22 },
      muffled: { f0: 115, f1: 40, sw: 0.1, dec: 0.46, lp: 170 },
      gabber:  { f0: 320, f1: 56, sw: 0.07, dec: 0.33, drive: true, gain: 2.1 }
    }[type] || {};
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(K.f0, t);
    o.frequency.exponentialRampToValueAtTime(K.f1, t + K.sw);
    g.gain.setValueAtTime(K.gain || 1, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + K.dec);
    let node = o;
    if (K.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = K.lp; node = o.connect(f); }
    node.connect(g).connect(K.drive ? this.drive : this.master);
    o.start(t); o.stop(t + K.dec + 0.02);
    if (K.click) this._noise(t, 'highpass', 4000, 0.7, K.click, 0.008);
  }

  /* 드럼 키트: 이름 → 소리 */
  _drum(k, t, s, T) {
    switch (k) {
      case 'hat': return this._hat(t, s % 4 === 0 ? 0.08 : 0.05, 0.035);
      case 'ohat': return this._hat(t, 0.09, 0.14);
      case 'shaker': return this._noise(t, 'bandpass', 6200, 1.2, s % 2 ? 0.07 : 0.04, 0.06, 0.012);
      case 'crispy': return this._noise(t, 'highpass', 11000, 0.7, s % 4 === 2 ? 0.12 : 0.07, 0.02);
      case 'tick': return this._metalHat(t, 0.03, s % 4 === 0 ? 0.06 : 0.035);
      case 'mohat': return this._metalHat(t, 0.16, 0.07);
      case 'ride': return this._ride(t);
      case 'clap': return this._clap(t);
      case 'snap': return this._noise(t, 'bandpass', 2600, 2.2, 0.34, 0.05, 0, true);
      case 'snare': return this._snare(t);
      case 'burst': return this._burst(t);
      case 'rim': return this._rim(t);
      case 'tom': return this._tom(t, s < 8 ? 110 : 82);
      case 'conga': return this._conga(t, s % 8 < 4 ? 330 : 250);
      case 'cowbell': return this._cowbell(t);
      case 'metal': return this._metal(t);
      case 'rumble': return this._rumble(t, T.rumbleVol);
    }
  }

  _noise(t, type, freq, q, vol, len, attack = 0, verb = false) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.value = freq; f.Q.value = q;
    if (attack) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); }
    else g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + attack + len);
    s.connect(f).connect(g); g.connect(this.master); if (verb) g.connect(this.verbIn);
    s.start(t, Math.random() * 0.1); s.stop(t + attack + len + 0.02);
  }

  /* 808식 금속 하이햇: 사각파 여섯 개를 겹쳐 고역만 남긴다 */
  _metalHat(t, len, vol) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'highpass'; f.frequency.value = 8000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    f.connect(g).connect(this.master);
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 330 * r; o.connect(f); o.start(t); o.stop(t + len + 0.02); });
  }

  _snare(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(240, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.05);
    g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.1);
    o.connect(g).connect(this.master); o.start(t); o.stop(t + 0.12);
    this._noise(t, 'highpass', 1600, 0.7, 0.2, 0.16, 0, true);
  }

  /* 거칠게 찌그러진 노이즈 타격(인더스트리얼 클랩 자리) */
  _burst(t) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.9;
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    s.connect(f).connect(g); g.connect(this.drive); g.connect(this.verbIn);
    s.start(t); s.stop(t + 0.24);
  }

  _conga(t, freq) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.25, t); o.frequency.exponentialRampToValueAtTime(freq, t + 0.03);
    g.gain.setValueAtTime(0.28, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(g); g.connect(this.master); g.connect(this.delayIn);
    o.start(t); o.stop(t + 0.22);
  }

  _cowbell(t) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 800; f.Q.value = 1.5;
    g.gain.setValueAtTime(0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    [540, 800].forEach((fr) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 0.24); });
    f.connect(g); g.connect(this.master); g.connect(this.delayIn);
  }

  /* 창고 레이브 킥: 높은 데서 확 떨어지는 몸통 + 짧은 어택, 디스토션 */
  _kickHard(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(240, t);
    o.frequency.exponentialRampToValueAtTime(42, t + 0.09);
    g.gain.setValueAtTime(1.15, t);
    g.gain.setValueAtTime(1.0, t + 0.12);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.42);
    o.connect(g).connect(this.drive);
    o.start(t); o.stop(t + 0.45);
    const s = c.createBufferSource(), hp = c.createBiquadFilter(), ng = c.createGain();
    s.buffer = this.noise; hp.type = 'highpass'; hp.frequency.value = 2500;
    ng.gain.setValueAtTime(0.35, t); ng.gain.exponentialRampToValueAtTime(0.001, t + 0.012);
    s.connect(hp).connect(ng).connect(this.master);
    s.start(t); s.stop(t + 0.02);
  }

  _rumble(t, vol = 0.24) {
    const c = this.ctx, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 44;
    f.type = 'lowpass'; f.frequency.value = 130;
    this._env(g, t, vol, 0.02, 0.13);
    o.connect(f).connect(g); g.connect(this.master); g.connect(this.verbIn);
    o.start(t); o.stop(t + 0.18);
  }

  _hat(t, vol, len) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise;
    f.type = 'highpass'; f.frequency.value = 7500;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random() * 0.1); s.stop(t + len + 0.02);
  }

  _ride(t) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = 5000;
    g.gain.setValueAtTime(0.035, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
    f.connect(g).connect(this.master);
    [2, 3, 4.16, 5.43, 6.79, 8.21].forEach((r) => {
      const o = c.createOscillator(); o.type = 'square'; o.frequency.value = 400 * r;
      o.connect(f); o.start(t); o.stop(t + 0.36);
    });
  }

  _clap(t) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain(), s = c.createBufferSource();
    f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 0.8;
    g.gain.setValueAtTime(0.0001, t);
    [0, 0.012, 0.024].forEach((d) => g.gain.setValueAtTime(0.32, t + d));
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    s.buffer = this.noise;
    s.connect(f).connect(g); g.connect(this.master); g.connect(this.verbIn);
    s.start(t); s.stop(t + 0.2);
  }

  _rim(t) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = 1750;
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.03);
    o.connect(g); g.connect(this.master); g.connect(this.delayIn);
    o.start(t); o.stop(t + 0.04);
  }

  _tom(t, freq) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.frequency.setValueAtTime(freq * 1.6, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.08);
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
    o.connect(g); g.connect(this.master); g.connect(this.verbIn);
    o.start(t); o.stop(t + 0.26);
  }

  /* 금속성 퍼커션 */
  _metal(t) {
    const c = this.ctx, f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 3200; f.Q.value = 3;
    g.gain.setValueAtTime(0.16, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    [540, 812, 1290].forEach((fr) => { const o = c.createOscillator(); o.type = 'square'; o.frequency.value = fr; o.connect(f); o.start(t); o.stop(t + 0.08); });
    f.connect(g); g.connect(this.master); g.connect(this.delayIn);
  }

  /* 노이즈가 한 마디 동안 차오르는 빌드업 */
  _riser(t, len) {
    const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; s.loop = true;
    f.type = 'bandpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(400, t); f.frequency.exponentialRampToValueAtTime(9000, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.14, t + len * 0.95);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    s.connect(f).connect(g); g.connect(this.master); g.connect(this.verbIn);
    s.start(t); s.stop(t + len + 0.02);
  }

  /* 후버: 두껍게 디튠된 톱니파가 아래로 꺾이는 레이브 신스 */
  _hoover(t, freqs, len) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(3600, t); f.frequency.exponentialRampToValueAtTime(900, t + len + 0.1);
    this._env(g, t, 0.05, 0.01, len + 0.1);
    freqs.forEach((fr) => [-28, -9, 9, 28].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = dt;
      o.frequency.setValueAtTime(fr * 1.12, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.07);
      o.connect(f); o.start(t); o.stop(t + len + 0.15);
    }));
    f.connect(g); g.connect(this.master); g.connect(this.delayIn); g.connect(this.verbIn);
  }

  _bass(t, freq, len, type, accent, drive) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass';
    const oscs = [];
    if (type === 'sub') {
      const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = freq; oscs.push(o);
      f.frequency.value = 400; this._env(g, t, 0.5, 0.01, len);
    } else if (type === 'acid') {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; oscs.push(o);
      f.Q.value = 14;
      f.frequency.setValueAtTime(accent ? 2600 : 1200, t);
      f.frequency.exponentialRampToValueAtTime(180, t + len * 1.4);
      this._env(g, t, accent ? 0.22 : 0.15, 0.005, len * 1.2);
    } else if (type === 'reese') {
      [-8, 8].forEach((dt) => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; o.detune.value = dt; oscs.push(o); });
      f.frequency.value = 520; this._env(g, t, 0.16, 0.01, len);
    } else {   // rolling
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq; oscs.push(o);
      f.frequency.setValueAtTime(900, t); f.frequency.exponentialRampToValueAtTime(200, t + len);
      this._env(g, t, 0.24, 0.004, len);
    }
    oscs.forEach((o) => { o.connect(f); o.start(t); o.stop(t + len + 0.05); });
    f.connect(g).connect(drive ? this.drive : this.master);
  }

  _stab(t, freqs, len) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.setValueAtTime(2200, t); f.frequency.exponentialRampToValueAtTime(500, t + len + 0.1);
    this._env(g, t, 0.07, 0.005, len + 0.08);
    freqs.forEach((fr) => [-6, 6].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = dt;
      o.connect(f); o.start(t); o.stop(t + len + 0.15);
    }));
    f.connect(g); g.connect(this.master); g.connect(this.delayIn); g.connect(this.verbIn);
  }

  _lead(t, freq, len, vol, echo, saw) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = saw ? 'sawtooth' : 'square'; o.frequency.value = freq;
    f.type = 'lowpass'; f.frequency.value = 2400;
    this._env(g, t, vol, 0.004, len);
    o.connect(f).connect(g); g.connect(this.master);
    if (echo) g.connect(this.delayIn);
    g.connect(this.verbIn);
    o.start(t); o.stop(t + len + 0.05);
  }

  _blip(t, freq) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    this._env(g, t, 0.14, 0.002, 0.09);
    o.connect(g); g.connect(this.master); g.connect(this.delayIn);
    o.start(t); o.stop(t + 0.12);
  }

  _pad(t, freqs, len) {
    const c = this.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.035, t + len * 0.3);
    g.gain.linearRampToValueAtTime(0.0001, t + len);
    freqs.forEach((fr) => [-10, 0, 10].forEach((dt) => {
      const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fr; o.detune.value = dt;
      o.connect(f); o.start(t); o.stop(t + len + 0.05);
    }));
    f.connect(g); g.connect(this.master); g.connect(this.verbIn);
  }

  _click(t, freq) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
    o.connect(g).connect(this.master);
    o.start(t); o.stop(t + 0.1);
  }

  _makeNoise() {
    const len = this.ctx.sampleRate * 0.4;
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  _impulse(sec) {
    const c = this.ctx, len = c.sampleRate * sec, buf = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    return buf;
  }

  /* 베뉴 도착 */
  finale() {
    if (!this.ctx) return;
    const t = this.now() + 0.05;
    for (let i = 0; i < 4; i++) this._kick(t + i * 0.12, 'punch');
    this._clap(t + 0.48);
  }
}
