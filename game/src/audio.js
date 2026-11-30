// Emberfall Wilds — all sound is synthesized with WebAudio. No audio files,
// no network: every effect is an oscillator or a short burst of filtered noise.
const AudioSys = {
  ctx: null,
  master: null,
  muted: false,
  musicClock: 0,
  nextNoteAt: 0,
  noteStep: 0,

  // Call once from the first user gesture (click / key) so browsers allow sound.
  init() {
    if (this.ctx) return;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AC();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.5;
      this.master.connect(this.ctx.destination);
    } catch (e) {
      this.ctx = null;
    }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  },

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  },

  tone(freq, dur, type, vol, slideTo) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  },

  noiseBurst(dur, vol, filterFreq, type) {
    if (!this.ctx || this.muted) return;
    const t0 = this.ctx.currentTime;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filt = this.ctx.createBiquadFilter();
    filt.type = type || 'lowpass';
    filt.frequency.value = filterFreq || 800;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol || 0.25, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(this.master);
    src.start(t0);
  },

  chop() {
    this.noiseBurst(0.09, 0.3, 1400);
    this.tone(140, 0.08, 'triangle', 0.22, 70);
  },

  rockHit() {
    this.noiseBurst(0.07, 0.28, 2600, 'highpass');
    this.tone(220, 0.06, 'square', 0.08, 120);
  },

  pickup() {
    this.tone(660, 0.09, 'sine', 0.18, 990);
  },

  eat() {
    this.tone(320, 0.1, 'sine', 0.2, 520);
    this.tone(480, 0.12, 'sine', 0.14, 700);
  },

  craft() {
    const notes = [523, 659, 784];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.16, 'triangle', 0.18), i * 70);
    });
  },

  build() {
    this.noiseBurst(0.18, 0.25, 900);
    this.tone(196, 0.22, 'triangle', 0.2, 392);
  },

  swing() {
    this.noiseBurst(0.08, 0.14, 3200, 'bandpass');
  },

  hitEnemy() {
    this.noiseBurst(0.1, 0.3, 700);
    this.tone(110, 0.12, 'sawtooth', 0.16, 60);
  },

  hurt() {
    this.tone(180, 0.25, 'sawtooth', 0.25, 60);
    this.noiseBurst(0.15, 0.2, 500);
  },

  wolfDie() {
    this.tone(320, 0.35, 'sawtooth', 0.18, 50);
  },

  growl() {
    this.tone(75, 0.5, 'sawtooth', 0.14, 55);
    this.tone(98, 0.4, 'square', 0.06, 60);
  },

  dayBreak() {
    const notes = [392, 523, 659];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.25, 'sine', 0.15), i * 110);
    });
  },

  gameOver() {
    const notes = [330, 262, 196, 131];
    notes.forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.4, 'triangle', 0.18), i * 180);
    });
  },

  // A quiet generative music loop: soft pentatonic plucks over a low drone.
  // Called every frame; schedules notes when due.
  musicTick(dt, night) {
    if (!this.ctx || this.muted) return;
    this.musicClock += dt;
    if (this.musicClock < this.nextNoteAt) return;
    this.nextNoteAt = this.musicClock + (night ? rand(0.55, 1.1) : rand(0.4, 0.8));
    const scale = night ? [220, 262, 294, 330, 392] : [262, 294, 330, 392, 440];
    const f = choice(scale) * (Math.random() < 0.15 ? 0.5 : 1);
    this.tone(f, 1.4, 'sine', 0.045);
    if (Math.random() < 0.3) this.tone(f * 1.5, 1.0, 'sine', 0.025);
    this.noteStep++;
    if (this.noteStep % 16 === 0) this.tone(65.4, 3.5, 'sine', 0.05, 65.4);
  },
};
