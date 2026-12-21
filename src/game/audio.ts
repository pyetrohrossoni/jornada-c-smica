type MusicKind = 'explore' | 'boss' | 'final' | 'menu';

/**
 * Small procedural chiptune engine built on WebAudio. No external assets:
 * every sound effect and music loop is synthesised at runtime.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private timer: number | null = null;
  private step = 0;
  private kind: MusicKind = 'menu';
  private muted = false;

  get isMuted() {
    return this.muted;
  }

  unlock() {
    if (!this.ctx) {
      const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return;
      this.ctx = new Ctor();
      this.master = this.ctx.createGain();
      this.master.gain.value = this.muted ? 0 : 0.55;
      this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.32;
      this.musicGain.connect(this.master);
      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.85;
      this.sfxGain.connect(this.master);
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(muted ? 0 : 0.55, this.ctx.currentTime, 0.05);
    }
  }

  private tone(
    freq: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    when = 0,
    slideTo?: number,
    dest?: AudioNode,
  ) {
    if (!this.ctx || !this.sfxGain) return;
    const t0 = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(dest ?? this.sfxGain);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  private noise(dur: number, gain: number, when = 0, filterFreq = 1400) {
    if (!this.ctx || !this.sfxGain) return;
    const t0 = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const g = this.ctx.createGain();
    g.gain.value = gain;
    src.connect(filter);
    filter.connect(g);
    g.connect(this.sfxGain);
    src.start(t0);
  }

  sfx(name: string) {
    if (!this.ctx) return;
    switch (name) {
      case 'jump':
        this.tone(320, 0.14, 'square', 0.1, 0, 560);
        break;
      case 'bolt':
        this.tone(760, 0.09, 'square', 0.07, 0, 420);
        break;
      case 'spell1':
        this.tone(420, 0.24, 'sawtooth', 0.1, 0, 900);
        this.tone(640, 0.2, 'triangle', 0.07, 0.02, 1200);
        break;
      case 'spell2':
        this.tone(220, 0.4, 'sawtooth', 0.11, 0, 720);
        this.tone(330, 0.4, 'square', 0.06, 0.05, 990);
        this.noise(0.3, 0.05, 0, 900);
        break;
      case 'spell3':
        this.tone(110, 0.7, 'sawtooth', 0.14, 0, 440);
        this.tone(440, 0.6, 'square', 0.08, 0.1, 1320);
        this.noise(0.6, 0.08, 0.1, 2400);
        break;
      case 'hit':
        this.noise(0.09, 0.09, 0, 2600);
        this.tone(180, 0.08, 'square', 0.06, 0, 90);
        break;
      case 'hurt':
        this.tone(220, 0.22, 'sawtooth', 0.13, 0, 80);
        this.noise(0.16, 0.09, 0, 800);
        break;
      case 'crystal':
        this.tone(880, 0.16, 'triangle', 0.1);
        this.tone(1174, 0.18, 'triangle', 0.09, 0.07);
        this.tone(1568, 0.3, 'sine', 0.08, 0.14);
        break;
      case 'potion':
        this.tone(520, 0.12, 'sine', 0.1, 0, 780);
        this.tone(780, 0.2, 'sine', 0.08, 0.1, 1040);
        break;
      case 'checkpoint':
        [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.28, 'triangle', 0.08, i * 0.08));
        break;
      case 'chest':
        [392, 523, 659].forEach((f, i) => this.tone(f, 0.2, 'square', 0.07, i * 0.06));
        break;
      case 'lever':
        this.tone(150, 0.14, 'square', 0.08, 0, 90);
        this.tone(440, 0.22, 'triangle', 0.06, 0.12);
        break;
      case 'levelup':
        [523, 659, 784, 1046, 1318].forEach((f, i) => this.tone(f, 0.34, 'triangle', 0.1, i * 0.09));
        break;
      case 'bossdown':
        this.tone(90, 0.8, 'sawtooth', 0.16, 0, 40);
        this.noise(0.8, 0.14, 0, 600);
        [392, 523, 659].forEach((f, i) => this.tone(f, 0.4, 'triangle', 0.08, 0.6 + i * 0.1));
        break;
      case 'staff':
        this.noise(0.4, 0.16, 0, 3000);
        this.tone(900, 0.5, 'sawtooth', 0.12, 0, 120);
        this.tone(240, 0.7, 'square', 0.1, 0.2, 60);
        break;
      case 'death':
        [440, 349, 261, 174].forEach((f, i) => this.tone(f, 0.5, 'triangle', 0.12, i * 0.16));
        this.noise(0.5, 0.08, 0, 500);
        break;
      case 'victory':
        [523, 659, 784, 1046, 1318, 1568].forEach((f, i) =>
          this.tone(f, 0.5, 'triangle', 0.11, i * 0.13),
        );
        break;
      case 'error':
        this.tone(160, 0.14, 'square', 0.08, 0, 120);
        this.tone(120, 0.16, 'square', 0.07, 0.1, 90);
        break;
      case 'teleport':
        this.tone(300, 0.25, 'sine', 0.08, 0, 1200);
        break;
      case 'explosion':
        this.noise(0.5, 0.16, 0, 700);
        this.tone(80, 0.5, 'sawtooth', 0.14, 0, 30);
        break;
      default:
        break;
    }
  }

  playMusic(kind: MusicKind) {
    this.unlock();
    if (this.kind === kind && this.timer !== null) return;
    this.kind = kind;
    this.step = 0;
    if (this.timer !== null) window.clearInterval(this.timer);
    if (!this.ctx) return;
    const bpm = kind === 'final' ? 148 : kind === 'boss' ? 138 : kind === 'menu' ? 84 : 104;
    const stepMs = 60000 / bpm / 2;
    this.timer = window.setInterval(() => this.tick(), stepMs);
  }

  stopMusic() {
    if (this.timer !== null) window.clearInterval(this.timer);
    this.timer = null;
  }

  private tick() {
    if (!this.ctx || !this.musicGain || this.muted) {
      this.step++;
      return;
    }
    const scale = [0, 3, 5, 7, 10, 12, 15, 17];
    const root = this.kind === 'final' ? 55 : this.kind === 'boss' ? 49 : 65.4;
    const s = this.step;
    const arp = [0, 2, 4, 2, 5, 4, 2, 1][s % 8];
    const bass = [0, 0, 5, 0, 3, 3, 5, 7][Math.floor(s / 2) % 8];
    const melody = [0, 4, 2, 6, 4, 2, 5, 3][s % 8];
    const vol = this.kind === 'explore' ? 0.055 : 0.075;
    this.tone(root * Math.pow(2, arp / 12) * 4, 0.18, 'triangle', vol, 0, undefined, this.musicGain);
    if (s % 2 === 0) {
      this.tone(root * Math.pow(2, bass / 12), 0.24, 'square', vol * 0.8, 0, undefined, this.musicGain);
    }
    if (this.kind !== 'explore' && s % 4 === 0) {
      this.noise(0.06, 0.05, 0, 3200);
    }
    if (s % 4 === 2) {
      this.tone(root * Math.pow(2, scale[melody % scale.length] / 12) * 8, 0.14, 'sine', vol * 0.5, 0, undefined, this.musicGain);
    }
    this.step++;
  }
}

export const audio = new AudioEngine();
