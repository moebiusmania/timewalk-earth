/** Risoluzione dinamica: scende in fretta se i fotogrammi sono lenti, risale con prudenza. */
const STEPS = [1, 0.87, 0.75, 0.65, 0.56, 0.48];

export class Resolution {
  private i = 0;
  private time = 0; private frames = 0; private calm = 0;
  /** Livello oltre il quale è già andata male: si riprova solo dopo un po'. */
  private ceiling = 0; private wait = 0;
  get scale() { return STEPS[this.i]!; }

  /** Restituisce vero quando la scala è cambiata. */
  sample(dt: number): boolean {
    if (dt > 0.25) return false;
    this.time += dt; this.frames++; this.wait = Math.max(0, this.wait - dt);
    if (this.time < 0.7) return false;
    const avg = this.time / this.frames;
    this.time = 0; this.frames = 0;
    if (avg > 1 / 50 && this.i < STEPS.length - 1) {
      this.i = Math.min(STEPS.length - 1, this.i + (avg > 1 / 32 ? 2 : 1));
      this.ceiling = this.i; this.wait = 45; this.calm = 0;
      return true;
    }
    this.calm = avg < 1 / 57 ? this.calm + 1 : 0;
    if (this.calm > 7 && this.i > (this.wait > 0 ? this.ceiling : 0)) { this.i--; this.calm = 0; return true; }
    return false;
  }
}
