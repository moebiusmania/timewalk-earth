import { WALK_RADIUS } from '../eras/layout';
import type { Observation } from '../eras/types';
import { Paths, type Ground, type Route } from './route';

type Point = { x: number; y: number; z: number };
type Known = (o: Observation) => boolean;
/** Le mete, nell'ordine di tutte le informazioni; `renew` ne sceglie una un po' più avanti, se quella di prima è già sotto i piedi. */
type Goals = { readonly goals: readonly (Point | null)[]; renew(o: Observation): void };

/** Sotto questa distanza si è arrivati: le cose più piccole si leggono da 3 metri. Oltre queste altre la strada si rifà: scostandosi, o se la meta si è spostata. */
const HERE = 3, STRAY = 7, MOVED = 4;
/** Quanto manca alla fine della strada quando nella meta non si entra, e secondi per guardarsi attorno prima di ripartire. */
const LAST = 3, PAUSE = 2;
/** Fra tappe lontane quasi uguale si comincia da quella che nel giro viene prima. */
const CLUSTER = 15;
/** Secondi fra un ricalcolo e l'altro. */
const REST = 0.8;

/**
 * Accompagna a piedi lungo il giro di un'epoca, da una tappa alla successiva, finché ne restano.
 * Una tappa è fatta quando la si legge o ci si arriva. Le mete sono quelle della bussola: la traccia a terra e il segno in alto indicano la stessa cosa.
 */
export class Guide {
  /** La strada da seguire, finché la guida è accesa. */
  route: Route | null = null;
  /** A quanti metri dall'inizio della strada si è arrivati. */
  along = 0;
  target: Observation | null = null;
  /** Dove finisce la strada in uso: la meta può spostarsi, se è un animale. */
  private end: Point = { x: 0, y: 0, z: 0 };
  private readonly tour: readonly Observation[];
  private readonly done = new Set<Observation>();
  /** Era già tutto letto: il giro si rifà da capo, contando solo gli arrivi. */
  private again = false;
  /** Secondi passati dall'arrivo. */
  private stay = 0;
  private rest = 0;
  private readonly paths: Paths;

  /** `tour`: i titoli delle tappe, in ordine. */
  constructor(ground: Ground, private readonly all: readonly Observation[], private readonly compass: Goals, tour: readonly string[]) {
    this.paths = new Paths(ground);
    this.tour = tour.flatMap((t) => all.filter((o) => o.title === t));
  }

  get on() { return !!this.target; }

  start(me: Point, known: Known) {
    this.done.clear();
    for (const o of this.tour) if (known(o)) this.done.add(o);
    this.again = !this.tour.some((o) => this.left(o));
    if (this.again) this.done.clear();
    this.aim(me, this.first(me) ?? this.tour.find((o) => this.left(o)) ?? null);
  }
  stop() { this.target = null; this.route = null; this.along = 0; }

  update(dt: number, me: Point, known: Known) {
    const { target, route } = this;
    if (!target || !route) return;
    const goal = this.goal(target), [along, off] = route.near(me.x, me.z);
    this.along = along;
    if (this.stay || !goal || apart(goal, me) < HERE || route.length - along + off < LAST) this.stay += dt;
    /** Per strada si è letta un'altra tappa, più vicina della meta. */
    let beside = false;
    if (!this.again) for (const o of this.tour) if (!this.done.has(o) && known(o)) { this.done.add(o); beside ||= o !== target && this.far(o, me) < this.far(target, me); }
    if (!goal || this.stay > PAUSE || this.done.has(target)) {
      const next = this.after(target);
      if (next) { this.done.add(target); this.aim(me, next); return; }
      // Dopo l'ultima ci si ferma, ma se non la si è letta resta indicata.
      if (this.again || !goal || this.done.has(target)) { this.stop(); return; }
    } else if (beside) {
      // Si riparte da qui, senza lasciare indietro ciò che c'è attorno.
      const next = this.first(me);
      if (next && next !== target) { this.aim(me, next); return; }
    }
    if (goal && (this.rest -= dt) <= 0 && (off > STRAY || (apart(goal, this.end) > MOVED && apart(goal, me) > HERE))) this.aim(me, target);
  }

  private aim(me: Point, o: Observation | null) {
    if (o && o !== this.target) this.compass.renew(o);
    const goal = o && this.goal(o);
    if (!goal) { this.stop(); return; }
    this.target = o; this.end = { ...goal }; this.along = 0; this.stay = 0; this.rest = REST;
    this.route = this.paths.find(me, goal);
  }

  /** Dove andare per una certa tappa: oltre il limite della camminata non c'è strada. */
  private goal(o: Observation) { const g = this.compass.goals[this.all.indexOf(o)]; return g && Math.hypot(g.x, g.z) < WALK_RADIUS ? g : null; }
  private far(o: Observation, me: Point) { const g = this.goal(o); return g ? apart(g, me) : Infinity; }
  private left(o: Observation) { return !this.done.has(o) && !!this.goal(o); }

  /** Da dove cominciare, stando qui: la tappa più vicina o, se lì attorno ce ne sono altre, quella che nel giro viene prima. Ciò che si ha già sotto i piedi non conta: non ci sarebbe traccia da vedere. */
  private first(me: Point) {
    const ways = this.tour.filter((o) => this.left(o) && this.far(o, me) > HERE), least = Math.min(...ways.map((o) => this.far(o, me)));
    return ways.find((o) => this.far(o, me) <= least + CLUSTER) ?? null;
  }
  /** La tappa dopo `o`; in fondo al giro si torna a quelle saltate. */
  private after(o: Observation) { const i = this.tour.indexOf(o); return [...this.tour.slice(i + 1), ...this.tour.slice(0, i)].find((n) => this.left(n)) ?? null; }
}

const apart = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
