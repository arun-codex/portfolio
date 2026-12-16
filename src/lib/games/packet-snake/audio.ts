class GameAudio {
  private ctx: AudioContext | null = null;
  private enabled = true;
  private volume = 0.4;

  setConfig(enabled: boolean, volume: number) {
    this.enabled = enabled;
    this.volume = Math.max(0, Math.min(1, volume));
  }

  private ensureContext(): AudioContext | null {
    if (!this.enabled || typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx?.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = "sine", gainMult = 1) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);

    const vol = this.volume * 0.25 * gainMult;
    gain.gain.setValueAtTime(vol, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  playPacket() {
    this.tone(580, 0.08, "triangle");
  }

  playBonus() {
    this.tone(740, 0.08, "sine");
    setTimeout(() => this.tone(980, 0.12, "sine"), 60);
  }

  playPowerUp() {
    this.tone(440, 0.08, "square", 0.6);
    setTimeout(() => this.tone(660, 0.12, "square", 0.6), 70);
  }

  playLevelUp() {
    this.tone(523, 0.09, "triangle");
    setTimeout(() => this.tone(659, 0.09, "triangle"), 80);
    setTimeout(() => this.tone(784, 0.16, "triangle"), 160);
  }

  playGameOver() {
    this.tone(220, 0.18, "sawtooth", 0.7);
    setTimeout(() => this.tone(140, 0.28, "sawtooth", 0.7), 150);
  }
}

export const gameAudio = new GameAudio();
