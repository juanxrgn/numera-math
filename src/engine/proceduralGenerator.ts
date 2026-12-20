import type {
  Difficulty,
  GeneratedDrillProblem,
  InfiniteDrillConfig,
  MathMethodDefinition,
  MethodId,
  MethodInputs,
} from '../types/math';
import { ADDITION_METHODS } from './addition';
import { ADVANCED_METHODS } from './advanced';
import { ALGEBRA_METHODS } from './algebra';
import { APPLIED_METHODS } from './applied';
import { CALCULUS_METHODS } from './calculus';
import { DIVISION_METHODS } from './division';
import { MULTIPLICATION_METHODS } from './multiplication';
import { PERCENTAGE_METHODS } from './percentages';
import { PROBABILITY_METHODS } from './probability';
import { SUBTRACTION_METHODS } from './subtraction';

const ALL_METHODS: MathMethodDefinition[] = [
  ...ADDITION_METHODS,
  ...SUBTRACTION_METHODS,
  ...MULTIPLICATION_METHODS,
  ...DIVISION_METHODS,
  ...PERCENTAGE_METHODS,
  ...ADVANCED_METHODS,
  ...ALGEBRA_METHODS,
  ...APPLIED_METHODS,
  ...PROBABILITY_METHODS,
  ...CALCULUS_METHODS,
];

const METHOD_MAP = new Map<MethodId, MathMethodDefinition>(
  ALL_METHODS.map((m) => [m.id, m])
);

const HISTORY_LIMIT = 120;
const recentKeys: string[] = [];
const recentSet = new Set<string>();
let problemSeq = 0;

/**
 * Fuente de entropía real (crypto.getRandomValues) con fallback a Math.random().
 */
export function randomUnit(): number {
  const g = globalThis as typeof globalThis & {
    crypto?: { getRandomValues?: (arr: Uint32Array) => Uint32Array };
  };
  if (g.crypto && typeof g.crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    g.crypto.getRandomValues(buf);
    return buf[0] / 4294967296;
  }
  return Math.random();
}

export function randomInt(min: number, max: number): number {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  if (lo === hi) return lo;
  return lo + Math.floor(randomUnit() * (hi - lo + 1));
}

export function pickRandom<T>(items: readonly T[]): T {
  return items[randomInt(0, items.length - 1)];
}

export function shuffleArray<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = randomInt(0, i);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function makeHistoryKey(methodId: MethodId, inputs: MethodInputs): string {
  return `${methodId}:${inputs.a}:${inputs.b}:${inputs.c ?? ''}:${inputs.d ?? ''}`;
}

function recordHistoryKey(key: string): void {
  if (recentSet.has(key)) return;
  recentKeys.push(key);
  recentSet.add(key);
  if (recentKeys.length > HISTORY_LIMIT) {
    const removed = recentKeys.shift();
    if (removed) recentSet.delete(removed);
  }
}

function isLeap(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

function maxDayInMonth(year: number, month: number): number {
  if (month === 2) return isLeap(year) ? 29 : 28;
  if (month === 4 || month === 6 || month === 9 || month === 11) return 30;
  return 31;
}

/**
 * Convierte el rating Elo del usuario en un nivel de dificultad adaptativo 1..5.
 */
export function eloToDifficulty(elo: number): Difficulty {
  if (elo < 900) return 1;
  if (elo < 1050) return 2;
  if (elo < 1220) return 3;
  if (elo < 1420) return 4;
  return 5;
}

/**
 * Calcula la variación de Elo según dificultad del problema, acierto y velocidad.
 */
export function computeEloDelta({
  elo,
  difficulty,
  correct,
  timeMs,
}: {
  elo: number;
  difficulty: Difficulty;
  correct: boolean;
  timeMs: number;
}): number {
  const diffRating = 750 + difficulty * 160;
  const expectedScore = 1 / (1 + Math.pow(10, (diffRating - elo) / 400));
  const actualScore = correct ? 1 : 0;
  const k = 32;
  let delta = Math.round(k * (actualScore - expectedScore));

  if (correct) {
    // Bonus de velocidad para aciertos ágiles (< 4s -> +6, < 8s -> +3, < 15s -> +1)
    const speedBonus = timeMs < 4000 ? 6 : timeMs < 8000 ? 3 : timeMs < 15000 ? 1 : 0;
    delta = Math.max(4, delta + speedBonus);
    delta = Math.min(40, delta);
  } else {
    // Pérdida acotada para mantener la motivación
    delta = Math.min(-4, delta);
    delta = Math.max(-28, delta);
  }

  return delta;
}

/**
 * Genera entradas aleatorias variadas y divertidas para cualquiera de los 35 métodos.
 */
export function generateRandomInputsForMethod(
  methodId: MethodId,
  difficulty: Difficulty = 3
): MethodInputs {
  switch (methodId) {
    /* ---------------------------- Sumas ---------------------------- */
    case 'add-left-to-right': {
      const ranges: Record<Difficulty, [number, number]> = {
        1: [14, 95],
        2: [110, 495],
        3: [230, 999],
        4: [1050, 4999],
        5: [2100, 9899],
      };
      const [lo, hi] = ranges[difficulty];
      return { a: randomInt(lo, hi), b: randomInt(lo, hi) };
    }

    case 'add-compensation': {
      let a: number;
      let b: number;
      if (difficulty <= 2) {
        const base = randomInt(2, 9) * 10;
        a = base - randomInt(1, 3);
        b = randomInt(16, 84);
      } else if (difficulty === 3) {
        const base = randomInt(2, 9) * 100;
        a = base - randomInt(1, 9);
        b = randomInt(45, 589);
      } else if (difficulty === 4) {
        const base = randomInt(3, 12) * 100;
        a = base - randomInt(1, 14);
        b = randomInt(135, 985);
      } else {
        const base = randomInt(1, 8) * 1000;
        a = base - randomInt(2, 39);
        b = randomInt(310, 4899);
      }
      return randomUnit() > 0.5 ? { a, b } : { a: b, b: a };
    }

    case 'add-chain-grouping': {
      let t1: number;
      let t2: number;
      if (difficulty === 1) {
        t1 = 10;
        t2 = 10;
      } else if (difficulty === 2) {
        t1 = randomInt(2, 6) * 10;
        t2 = randomInt(2, 6) * 10;
      } else if (difficulty === 3) {
        t1 = 100;
        t2 = randomInt(4, 10) * 10;
      } else if (difficulty === 4) {
        t1 = 100;
        t2 = 100;
      } else {
        t1 = randomInt(2, 6) * 100;
        t2 = randomInt(1, 5) * 100;
      }
      const m1 = Math.max(1, Math.floor(t1 * 0.12));
      const m2 = Math.max(1, Math.floor(t2 * 0.12));
      const x1 = randomInt(m1, Math.max(m1 + 1, t1 - m1));
      const y1 = randomInt(m2, Math.max(m2 + 1, t2 - m2));
      const [a, b, c, d] = shuffleArray([x1, t1 - x1, y1, t2 - y1]);
      return { a, b, c, d };
    }

    /* ---------------------------- Restas ---------------------------- */
    case 'sub-shopkeeper': {
      const ranges: Record<Difficulty, [number, number]> = {
        1: [35, 100],
        2: [90, 320],
        3: [260, 1000],
        4: [950, 4500],
        5: [2400, 9999],
      };
      const [lo, hi] = ranges[difficulty];
      const a = randomInt(lo, hi);
      const b = randomInt(Math.max(10, Math.floor(lo * 0.25)), a - 7);
      return { a, b };
    }

    case 'sub-vedic-9-10': {
      let a: number;
      if (difficulty === 1) a = 100;
      else if (difficulty === 2) a = pickRandom([100, 200, 300, 500, 1000]);
      else if (difficulty === 3) a = pickRandom([1000, 2000, 3000, 5000]);
      else if (difficulty === 4) a = pickRandom([1000, 4000, 6000, 8000, 10000]);
      else a = 10000;
      const b = randomInt(Math.max(12, Math.floor(a * 0.06)), a - 12);
      return { a, b };
    }

    case 'sub-constant-diff': {
      let b: number;
      let a: number;
      if (difficulty <= 2) {
        const base = randomInt(2, 8) * 10;
        b = base - randomInt(1, 3);
        a = randomInt(b + 13, b + 75);
      } else if (difficulty === 3) {
        const base = randomInt(2, 6) * 100;
        b = base - randomInt(1, 9);
        a = randomInt(b + 45, Math.min(999, b + 490));
      } else if (difficulty === 4) {
        const base = randomInt(3, 18) * 100;
        b = base - randomInt(1, 14);
        a = randomInt(b + 125, Math.min(5999, b + 1800));
      } else {
        const base = randomInt(1, 6) * 1000;
        b = base - randomInt(2, 35);
        a = randomInt(b + 250, Math.min(9999, b + 3600));
      }
      return { a, b };
    }

    /* ------------------------ Multiplicación ------------------------ */
    case 'mul-area-model': {
      const ranges: Record<Difficulty, [[number, number], [number, number]]> = {
        1: [[11, 29], [4, 9]],
        2: [[12, 49], [11, 29]],
        3: [[21, 89], [14, 69]],
        4: [[105, 349], [12, 49]],
        5: [[120, 699], [21, 99]],
      };
      const [[aLo, aHi], [bLo, bHi]] = ranges[difficulty];
      return { a: randomInt(aLo, aHi), b: randomInt(bLo, bHi) };
    }

    case 'mul-japanese-lines': {
      const ranges: Record<Difficulty, [number, number]> = {
        1: [11, 14],
        2: [12, 24],
        3: [13, 34],
        4: [21, 45],
        5: [24, 58],
      };
      const [lo, hi] = ranges[difficulty];
      return { a: randomInt(lo, hi), b: randomInt(lo, hi) };
    }

    case 'mul-halving-doubling': {
      const evens: Record<Difficulty, number[]> = {
        1: [4, 6, 8, 12],
        2: [8, 12, 14, 16, 18],
        3: [12, 16, 18, 22, 24, 28],
        4: [16, 24, 28, 32, 36, 44],
        5: [24, 32, 36, 44, 48, 56, 64],
      };
      const fives: Record<Difficulty, number[]> = {
        1: [15, 25],
        2: [15, 25, 35, 45],
        3: [25, 35, 45, 55, 65],
        4: [35, 45, 55, 65, 75, 85],
        5: [45, 65, 75, 85, 95, 125],
      };
      const a = pickRandom(evens[difficulty]);
      const b = pickRandom(fives[difficulty]);
      return randomUnit() > 0.5 ? { a, b } : { a: b, b: a };
    }

    case 'mul-vedic-crosswise': {
      const ranges: Record<Difficulty, [number, number]> = {
        1: [11, 24],
        2: [14, 42],
        3: [23, 74],
        4: [42, 98],
        5: [104, 295],
      };
      const [lo, hi] = ranges[difficulty];
      return { a: randomInt(lo, hi), b: randomInt(lo, hi) };
    }

    case 'mul-diff-squares': {
      const mids: Record<Difficulty, number[]> = {
        1: [10, 20],
        2: [20, 30, 40, 50],
        3: [30, 40, 50, 60, 70, 80],
        4: [50, 60, 70, 80, 90, 100, 120],
        5: [100, 150, 200, 250, 300],
      };
      const mid = pickRandom(mids[difficulty]);
      const d = randomInt(1, Math.min(9, Math.max(2, Math.floor(mid / 3))));
      return { a: mid - d, b: mid + d };
    }

    case 'mul-near-base': {
      const cfg: Record<Difficulty, { base: number; maxDef: number }> = {
        1: { base: 10, maxDef: 3 },
        2: { base: 100, maxDef: 7 },
        3: { base: 100, maxDef: 12 },
        4: { base: 100, maxDef: 18 },
        5: { base: 1000, maxDef: 25 },
      };
      const { base, maxDef } = cfg[difficulty];
      const mixed = difficulty >= 3 && randomUnit() > 0.55;
      const sA = mixed ? -1 : randomUnit() > 0.4 ? -1 : 1;
      const sB = mixed ? 1 : sA;
      const dA = sA * randomInt(1, maxDef);
      const dB = sB * randomInt(1, maxDef);
      return { a: base + dA, b: base + dB };
    }

    case 'mul-trachtenberg': {
      const mults: Record<Difficulty, Array<11 | 12 | 9 | 5>> = {
        1: [11, 5],
        2: [11, 12, 5],
        3: [11, 12, 9, 5],
        4: [12, 9, 11],
        5: [12, 9],
      };
      const ranges: Record<Difficulty, [number, number]> = {
        1: [12, 79],
        2: [25, 249],
        3: [112, 799],
        4: [315, 2999],
        5: [1124, 9876],
      };
      const [lo, hi] = ranges[difficulty];
      return { a: randomInt(lo, hi), b: pickRandom(mults[difficulty]) };
    }

    /* ------------------- División y Fracciones ------------------- */
    case 'div-chunking': {
      const ranges: Record<Difficulty, [[number, number], [number, number]]> = {
        1: [[4, 15], [3, 9]],
        2: [[12, 32], [6, 12]],
        3: [[18, 52], [8, 16]],
        4: [[25, 92], [12, 24]],
        5: [[40, 150], [15, 38]],
      };
      const [[qLo, qHi], [dLo, dHi]] = ranges[difficulty];
      const b = randomInt(dLo, dHi);
      const q = randomInt(qLo, qHi);
      return { a: q * b, b };
    }

    case 'div-scaling': {
      const divsByDiff: Record<Difficulty, number[]> = {
        1: [5, 2],
        2: [5, 25, 20, 50],
        3: [5, 25, 125, 15],
        4: [25, 125, 4, 8, 250],
        5: [125, 25, 15, 35, 45],
      };
      const b = pickRandom(divsByDiff[difficulty]);
      const mult = difficulty <= 2 ? randomInt(4, 28) : randomInt(10, 72);
      const a =
        b === 125
          ? randomInt(3, 35) * 125
          : b === 25
          ? randomInt(4, 60) * 25
          : b === 15
          ? mult * 15
          : mult * 5;
      return { a, b };
    }

    case 'div-casting-nines': {
      const ranges: Record<Difficulty, [number, number]> = {
        1: [12, 65],
        2: [24, 160],
        3: [105, 520],
        4: [240, 1200],
        5: [512, 5400],
      };
      const [lo, hi] = ranges[difficulty];
      return {
        a: randomInt(lo, hi),
        b: randomInt(Math.max(11, Math.floor(lo * 0.5)), Math.min(hi, 999)),
      };
    }

    case 'frac-visual-butterfly': {
      const maxDen: Record<Difficulty, number> = { 1: 5, 2: 8, 3: 10, 4: 12, 5: 16 };
      const limit = maxDen[difficulty];
      const b = randomInt(2, limit);
      let d = randomInt(2, limit);
      if (d === b) d = d === limit ? 2 : d + 1;
      const a = randomInt(1, Math.max(2, b + (difficulty >= 4 ? 3 : -1)));
      const c = randomInt(1, Math.max(2, d + (difficulty >= 4 ? 3 : -1)));
      return { a, b, c, d };
    }

    /* ------------------------- Porcentajes ------------------------- */
    case 'pct-flip-chunks': {
      if (difficulty === 1) {
        return {
          a: pickRandom([10, 20, 25, 50]),
          b: randomInt(2, 24) * 10,
        };
      }
      if (difficulty === 2) {
        return randomUnit() > 0.35
          ? { a: randomInt(6, 48), b: pickRandom([25, 50, 100, 200]) }
          : { a: pickRandom([15, 25, 30, 75]), b: randomInt(4, 30) * 4 };
      }
      if (difficulty === 3) {
        return {
          a: pickRandom([12, 15, 18, 21, 35, 40, 45]),
          b: randomInt(4, 30) * 20,
        };
      }
      if (difficulty === 4) {
        return {
          a: randomInt(6, 72),
          b: randomInt(1, 10) * 50 + (randomUnit() > 0.5 ? 0 : 25),
        };
      }
      return { a: randomInt(7, 148), b: randomInt(45, 980) };
    }

    case 'pct-compound-change': {
      let a: number;
      let b: number;
      let c: number;
      if (difficulty === 1) {
        a = pickRandom([100, 200, 50]);
        b = pickRandom([10, 20, -10, -20]);
        c = pickRandom([10, -10, 20, -20]);
      } else if (difficulty === 2) {
        a = pickRandom([100, 200, 400, 500]);
        b = pickRandom([20, 25, -20, -25, 30]);
        c = pickRandom([-20, -10, 20, -25, 10]);
      } else if (difficulty === 3) {
        a = randomInt(2, 12) * 100;
        b = pickRandom([-30, -20, -15, 15, 20, 25, 40, 50]);
        c = pickRandom([-30, -20, -10, 10, 20, 25, 30]);
      } else if (difficulty === 4) {
        a = randomInt(1, 20) * 50;
        b = randomInt(-40, 60) || 25;
        c = randomInt(-35, 50) || -20;
      } else {
        a = randomInt(120, 2800);
        b = randomInt(-50, 80) || 35;
        c = randomInt(-45, 70) || -30;
      }
      return { a, b, c };
    }

    /* ---------------------- Potencias y Raíces ---------------------- */
    case 'adv-squares-roots': {
      const isSqrt = difficulty >= 2 && randomUnit() > 0.45;
      if (!isSqrt) {
        let a: number;
        if (difficulty === 1) a = pickRandom([15, 25, 35, 19, 21, 12, 14]);
        else if (difficulty === 2) a = randomInt(12, 52);
        else if (difficulty === 3) a = randomInt(32, 85);
        else if (difficulty === 4) a = randomInt(51, 99);
        else a = randomInt(81, 149);
        return { a, b: 0 };
      }
      if (difficulty <= 3) {
        const root = difficulty === 2 ? randomInt(4, 14) : randomInt(8, 25);
        return { a: root * root, b: 1 };
      }
      return {
        a: difficulty === 4 ? randomInt(50, 320) : randomInt(160, 750),
        b: 1,
      };
    }

    case 'adv-cube-root': {
      const ranges: Record<Difficulty, [number, number]> = {
        1: [2, 14],
        2: [12, 32],
        3: [25, 62],
        4: [45, 85],
        5: [60, 99],
      };
      const [lo, hi] = ranges[difficulty];
      if (difficulty >= 4 && randomUnit() > 0.65) {
        const base = randomInt(lo, hi);
        const offset = randomInt(10, 220) * (randomUnit() > 0.5 ? 1 : -1);
        return { a: Math.max(10, Math.min(999999, base ** 3 + offset)), b: 0 };
      }
      const r = randomInt(lo, hi);
      return { a: r ** 3, b: 0 };
    }

    /* ----------------------- Álgebra y Series ----------------------- */
    case 'alg-balance-equations': {
      const xRanges: Record<Difficulty, [number, number]> = {
        1: [1, 7],
        2: [2, 11],
        3: [-9, 13],
        4: [-14, 18],
        5: [-22, 22],
      };
      const cMax = 4 + difficulty * 3;
      const [xLo, xHi] = xRanges[difficulty];
      let x = randomInt(xLo, xHi);
      if (x === 0) x = 4;
      const diff = randomInt(1, Math.max(2, Math.floor(cMax * 0.6)));
      let c = randomInt(0, Math.min(10, cMax - diff));
      let a = c + diff;
      if (difficulty >= 3 && randomUnit() > 0.5) [a, c] = [c, a];
      const b = randomInt(difficulty >= 3 ? -25 : 1, 25);
      const d = (a - c) * x + b;
      return { a, b, c, d };
    }

    case 'alg-gauss-series': {
      if (difficulty === 1) {
        return { a: 1, b: 1, c: pickRandom([8, 10, 12, 15, 20]) };
      }
      if (difficulty === 2) {
        return { a: 1, b: 1, c: pickRandom([20, 25, 30, 40, 50, 100]) };
      }
      const a = difficulty === 3 ? randomInt(1, 12) : randomInt(2, 30);
      const b = difficulty === 3 ? randomInt(1, 5) : randomInt(2, 9);
      const c =
        difficulty === 3
          ? randomInt(8, 22)
          : difficulty === 4
          ? randomInt(12, 45)
          : randomInt(20, 90);
      return { a, b, c };
    }

    /* ----------------------- Cálculo Aplicado ----------------------- */
    case 'adv-doomsday-calendar': {
      let year: number;
      if (difficulty === 1) year = randomInt(2020, 2029);
      else if (difficulty === 2) year = randomInt(2000, 2040);
      else if (difficulty === 3) year = randomInt(1950, 2050);
      else if (difficulty === 4) year = randomInt(1900, 2099);
      else year = randomInt(1800, 2199);
      const month = randomInt(1, 12);
      const day = randomInt(1, maxDayInMonth(year, month));
      return { a: day, b: month, c: year };
    }

    case 'adv-fermi-log': {
      const isLog = difficulty >= 2 && randomUnit() > 0.5;
      if (!isLog) {
        const ranges: Record<Difficulty, [number, number]> = {
          1: [3, 10],
          2: [6, 14],
          3: [8, 18],
          4: [10, 22],
          5: [12, 28],
        };
        const [lo, hi] = ranges[difficulty];
        return { a: randomInt(lo, hi), b: 0 };
      }
      const vals = [
        2, 3, 4, 5, 8, 10, 20, 30, 50, 100, 200, 300, 500, 1000, 2000, 3000,
        5000, 10000, 20000, 50000, 100000, 500000,
      ];
      const maxIdx = Math.min(vals.length, 5 + difficulty * 4);
      return { a: vals[randomInt(0, maxIdx - 1)], b: 1 };
    }

    /* ----------------- Probabilidad y Estadística ----------------- */
    case 'prob-bayes-visual': {
      if (difficulty <= 2) {
        return {
          a: pickRandom([5, 10, 15, 20, 25]),
          b: pickRandom([80, 90, 95]),
          c: pickRandom([80, 90, 95]),
        };
      }
      return {
        a: randomInt(1, difficulty === 3 ? 15 : 40),
        b: randomInt(difficulty === 3 ? 75 : 55, 99),
        c: randomInt(difficulty === 3 ? 75 : 55, 99),
      };
    }

    case 'prob-combinatorics': {
      const maxN: Record<Difficulty, number> = { 1: 5, 2: 6, 3: 8, 4: 9, 5: 10 };
      const n = randomInt(2, maxN[difficulty]);
      const k = randomInt(0, Math.min(n, difficulty <= 2 ? 3 : difficulty <= 4 ? 5 : n));
      const mode = difficulty === 1 ? 0 : randomInt(0, 1);
      return { a: n, b: k, c: mode };
    }

    case 'prob-expected-value': {
      if (difficulty <= 2) {
        return {
          a: randomInt(2, 20) * 10,
          b: pickRandom([10, 20, 25, 30, 40, 50, 60, 75, 80]),
          c: randomInt(1, 10) * 10,
        };
      }
      return {
        a: randomInt(20, difficulty === 3 ? 250 : 500),
        b: difficulty === 3 ? randomInt(2, 18) * 5 : randomInt(5, 95),
        c: randomInt(10, difficulty === 3 ? 200 : 500),
      };
    }

    case 'stat-distributions': {
      const mu = difficulty <= 2 ? pickRandom([50, 100, 120]) : randomInt(20, 180);
      const sigma = difficulty <= 2 ? pickRandom([10, 15, 20]) : randomInt(4, 30);
      const x =
        difficulty <= 2
          ? Math.max(0, Math.min(260, mu + pickRandom([-2, -1, 0, 1, 2]) * sigma))
          : Math.max(0, Math.min(260, mu + randomInt(-2 * sigma, 2 * sigma)));
      return { a: mu, b: sigma, c: x };
    }

    /* -------------------- Cálculo y Geometría -------------------- */
    case 'calc-derivative-slope': {
      if (difficulty === 1) return { a: 1, b: 0, c: randomInt(1, 4) };
      const limA = difficulty <= 2 ? 2 : 3;
      const limB = difficulty <= 2 ? 3 : 6;
      const a = randomInt(-limA, limA) || 1;
      const b = randomInt(-limB, limB);
      const x0 = randomInt(-4, 4);
      return { a, b, c: x0 };
    }

    case 'calc-integral-area': {
      const a = difficulty === 1 ? 0 : randomInt(1, 2);
      const b = randomInt(0, difficulty <= 2 ? 4 : 10);
      const xEnd = difficulty <= 2 ? randomInt(1, 3) : randomInt(1, 5);
      const slices = pickRandom([4, 8, 16, 32]);
      return { a, b, c: xEnd, d: slices };
    }

    case 'geo-pythagoras-vectors': {
      const lim = difficulty <= 1 ? 3 : difficulty <= 2 ? 4 : difficulty <= 3 ? 5 : 6;
      return {
        a: randomInt(-lim, lim),
        b: randomInt(-lim, lim),
        c: randomInt(-lim, lim),
        d: randomInt(-lim, lim),
      };
    }

    case 'alg-quadratic-visual': {
      if (difficulty <= 3) {
        const lim = difficulty === 1 ? 4 : difficulty === 2 ? 5 : 6;
        for (let i = 0; i < 20; i++) {
          const r1 = randomInt(-lim, lim);
          const r2 = randomInt(-lim, lim);
          const b = -(r1 + r2);
          const c = r1 * r2;
          if (b >= -12 && b <= 12 && c >= -24 && c <= 24) {
            return { a: b, b: c };
          }
        }
      }
      return { a: randomInt(-12, 12), b: randomInt(-24, 24) };
    }

    case 'calc-matrices-2d': {
      const lim = difficulty <= 1 ? 2 : difficulty <= 2 ? 3 : difficulty <= 3 ? 4 : 5;
      return {
        a: randomInt(-lim, lim),
        b: difficulty === 1 ? 0 : randomInt(-lim, lim),
        c: difficulty === 1 ? 0 : randomInt(-lim, lim),
        d: randomInt(-lim, lim),
      };
    }

    case 'applied-trigonometry': {
      const notable: Record<Difficulty, number[]> = {
        1: [0, 30, 90, 180, 270],
        2: [0, 30, 45, 60, 90, 180, 270, 360],
        3: [30, 45, 60, 120, 135, 150, 210, 225, 240, 300, 315, 330],
        4: [15, 30, 45, 60, 75, 120, 135, 150, 210, 240, 270, 300, 330],
        5: Array.from({ length: 24 }, (_, i) => i * 15),
      };
      return { a: pickRandom(notable[difficulty]), b: 0 };
    }
  }
}

function getToleranceForMethod(methodId: MethodId, answer: number): number {
  if (methodId === 'adv-fermi-log') return Number.isInteger(answer) ? 0 : 0.08;
  if (methodId === 'adv-squares-roots' || methodId === 'adv-cube-root') {
    return Number.isInteger(answer) ? 0 : 0.1;
  }
  if (methodId === 'frac-visual-butterfly') return 0.05;
  if (methodId === 'pct-compound-change' || methodId === 'pct-flip-chunks') {
    return Number.isInteger(answer) ? 0 : 0.1;
  }
  if (methodId === 'div-scaling') {
    return Number.isInteger(answer) ? 0 : 0.05;
  }
  if (methodId === 'alg-balance-equations') {
    return Number.isInteger(answer) ? 0 : 0.05;
  }
  if (
    methodId === 'prob-bayes-visual' ||
    methodId === 'stat-distributions'
  ) {
    return 0.2;
  }
  if (
    methodId === 'prob-expected-value' ||
    methodId === 'calc-integral-area' ||
    methodId === 'alg-quadratic-visual' ||
    methodId === 'applied-trigonometry'
  ) {
    return Number.isInteger(answer) ? 0 : 0.05;
  }
  return Number.isInteger(answer) ? 0 : 0.05;
}

function getHintForMethod(methodId: MethodId): string | undefined {
  switch (methodId) {
    case 'adv-doomsday-calendar':
      return '0=Dom, 1=Lun, 2=Mar, 3=Mié, 4=Jue, 5=Vie, 6=Sáb';
    case 'div-casting-nines':
      return 'Introduce el residuo mod 9 (0..8; recuerda 9 ≡ 0)';
    case 'frac-visual-butterfly':
      return 'Puedes responder con el decimal aproximado (ej. 1.42)';
    case 'alg-balance-equations':
      return 'Escribe el valor numérico de x';
    case 'adv-fermi-log':
      return 'Para log₁₀ redondea a 2 decimales';
    case 'prob-bayes-visual':
      return 'Probabilidad posterior en % (redondea a 1 decimal)';
    case 'stat-distributions':
      return 'Percentil acumulado aproximado en % (1 decimal)';
    case 'prob-expected-value':
      return 'Valor esperado E[X] redondeado a 2 decimales';
    case 'calc-derivative-slope':
      return "Pendiente tangente f'(x₀)";
    case 'calc-integral-area':
      return 'Área exacta bajo la curva (2 decimales)';
    case 'geo-pythagoras-vectors':
      return 'Producto escalar u · v';
    case 'alg-quadratic-visual':
      return 'Mayor raíz real (0 si no existen raíces reales)';
    case 'calc-matrices-2d':
      return 'Determinante a·d − b·c';
    case 'applied-trigonometry':
      return 'Valor de sen(θ) redondeado a 2 decimales';
    default:
      return undefined;
  }
}

function resolveCandidateMethods(config: InfiniteDrillConfig): MathMethodDefinition[] {
  if (config.methodIds.length > 0) {
    const selected = config.methodIds
      .map((id) => METHOD_MAP.get(id))
      .filter((m): m is MathMethodDefinition => Boolean(m));
    if (selected.length > 0) return selected;
  }

  if (config.pillarIds.length > 0) {
    const pillarSet = new Set(config.pillarIds);
    const selected = ALL_METHODS.filter((m) => pillarSet.has(m.pillar));
    if (selected.length > 0) return selected;
  }

  return ALL_METHODS;
}

/**
 * Generador procedural infinito con anti-repetición de las últimas 120 claves.
 */
export function generateInfiniteProblem(
  config: InfiniteDrillConfig
): GeneratedDrillProblem {
  const candidates = resolveCandidateMethods(config);

  let chosenMethod = pickRandom(candidates);
  let chosenInputs: MethodInputs = { a: 1, b: 1 };
  let chosenTrace = chosenMethod.solve(chosenInputs);
  let chosenKey = '';

  const maxAttempts = 16;
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const method = pickRandom(candidates);
    const difficulty: Difficulty =
      config.difficulty === 'mixed'
        ? (randomInt(1, 5) as Difficulty)
        : config.difficulty;

    const inputs = generateRandomInputsForMethod(method.id, difficulty);
    const key = makeHistoryKey(method.id, inputs);

    if (recentSet.has(key) && attempt < maxAttempts - 1) {
      continue;
    }

    const trace = method.solve(inputs);

    // If caller disallows decimals, retry decimal-producing answers when possible
    if (
      !config.allowDecimals &&
      !Number.isInteger(trace.answer) &&
      attempt < maxAttempts - 2
    ) {
      continue;
    }

    chosenMethod = method;
    chosenInputs = inputs;
    chosenTrace = trace;
    chosenKey = key;
    break;
  }

  if (!chosenKey) {
    chosenKey = makeHistoryKey(chosenMethod.id, chosenInputs);
  }
  recordHistoryKey(chosenKey);

  problemSeq++;
  const nonce = Math.floor(randomUnit() * 1e6).toString(36);
  const tolerance = getToleranceForMethod(chosenMethod.id, chosenTrace.answer);
  const answerHint = getHintForMethod(chosenMethod.id);

  return {
    id: `inf-${problemSeq}-${nonce}`,
    methodId: chosenMethod.id,
    pillarId: chosenMethod.pillar,
    inputs: chosenInputs,
    prompt: chosenTrace.problemText,
    answer: chosenTrace.answer,
    formattedAnswer: chosenTrace.formattedAnswer,
    tolerance,
    unit: chosenMethod.id === 'pct-compound-change' ? '' : undefined,
    answerHint,
  };
}
