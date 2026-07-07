import { prefersReducedMotion } from "../theme/tokens";

type SoundType = "success" | "error" | "click" | "swipe" | "pop" | "complete";

export class SoundEngine {
  private ctx: AudioContext | null = null;
  enabled = true;

  private getCtx() {
    if (!this.ctx) this.ctx = new AudioContext();
    return this.ctx;
  }

  play(type: SoundType) {
    if (!this.enabled || prefersReducedMotion()) return;
    try {
      const ctx = this.getCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      const map: Record<SoundType, { f: number; d: number; t: OscillatorType }> = {
        success: { f: 880, d: 0.12, t: "sine" },
        error: { f: 220, d: 0.25, t: "sawtooth" },
        click: { f: 1200, d: 0.04, t: "sine" },
        swipe: { f: 600, d: 0.15, t: "sine" },
        pop: { f: 440, d: 0.08, t: "sine" },
        complete: { f: 1320, d: 0.2, t: "sine" },
      };
      const s = map[type];
      osc.type = s.t;
      osc.frequency.setValueAtTime(s.f, ctx.currentTime);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + s.d);
      osc.start(ctx.currentTime);
      osc.stop(ctx.currentTime + s.d);
    } catch { /* skip */ }
  }

  celebration() {
    if (!this.enabled) return;
    ["success", "complete", "success"].forEach((t, i) =>
      setTimeout(() => this.play(t as SoundType), i * 120)
    );
  }
}

export const SFX = new SoundEngine();
