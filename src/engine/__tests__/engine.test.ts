import { describe, expect, it } from 'vitest';
import type { Difficulty, MethodId, MethodInputs, PillarId } from '../../types/math';
import {
  EVERYDAY_CATEGORIES,
  METHODS,
  PILLARS,
  buildStepCheckpoints,
  calcCompoundGrowth,
  calcRecipeScale,
  calcRuleOf72,
  calcSequentialDiscount,
  calcTipSplit,
  calcTripMetrics,
  calcUnitPrice,
  calcVatForward,
  calcVatInverse,
  computeEloDelta,
  detectBestStrategy,
  diagnoseError,
  eloToDifficulty,
  generateCompareDuelRound,
  generateEstimationRound,
  generateEverydayChallenges,
  generateFlashMentalRound,
  generateInfiniteProblem,
  generateRandomInputsForMethod,
  generateStrategyChallenge,
  generateStrategyMatchBoard,
  getDailyChallenge,
  getMethodById,
  getMethodTipsAndFormula,
  getMethodsByPillar,
  getPillarById,
} from '../index';

const EXPECTED_PILLAR_ORDER: PillarId[] = [
  'addition',
  'subtraction',
  'multiplication',
  'division',
  'percentages',
  'powers',
  'algebra',
  'applied',
  'probability',
  'calculus',
];

const EXPECTED_METHOD_ORDER: MethodId[] = [
  'add-left-to-right',
  'add-compensation',
  'add-chain-grouping',
  'sub-shopkeeper',
  'sub-vedic-9-10',
  'sub-constant-diff',
  'mul-area-model',
  'mul-japanese-lines',
  'mul-halving-doubling',
  'mul-vedic-crosswise',
  'mul-diff-squares',
  'mul-near-base',
  'mul-trachtenberg',
  'div-chunking',
  'div-scaling',
  'div-casting-nines',
  'frac-visual-butterfly',
  'pct-flip-chunks',
  'pct-compound-change',
  'adv-squares-roots',
  'adv-cube-root',
  'alg-balance-equations',
  'alg-gauss-series',
  'adv-doomsday-calendar',
  'adv-fermi-log',
  'prob-bayes-visual',
  'prob-combinatorics',
  'prob-expected-value',
  'stat-distributions',
  'calc-derivative-slope',
  'calc-integral-area',
  'geo-pythagoras-vectors',
  'alg-quadratic-visual',
  'calc-matrices-2d',
  'applied-trigonometry',
];

function fact(n: number): number {
  let acc = 1;
  for (let i = 2; i <= n; i++) acc *= i;
  return acc;
}

function erfTest(x: number): number {
  const s = x < 0 ? -1 : 1;
  const ax = Math.abs(x);
  const t = 1 / (1 + 0.3275911 * ax);
  const y =
    1 -
    (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t +
      0.254829592) *
      t) *
      Math.exp(-ax * ax);
  return s * y;
}

function computeTrueAnswer(methodId: MethodId, inputs: MethodInputs): number {
  const { a, b, c = 0, d = 0 } = inputs;
  switch (methodId) {
    case 'add-left-to-right':
    case 'add-compensation':
      return a + b;
    case 'add-chain-grouping':
      return a + b + c + d;
    case 'sub-shopkeeper':
    case 'sub-vedic-9-10':
    case 'sub-constant-diff':
      return a - b;
    case 'mul-area-model':
    case 'mul-japanese-lines':
    case 'mul-halving-doubling':
    case 'mul-vedic-crosswise':
    case 'mul-diff-squares':
    case 'mul-near-base':
    case 'mul-trachtenberg':
      return a * b;
    case 'div-chunking':
      return Math.floor(a / b);
    case 'div-scaling':
      return Number((a / b).toFixed(4));
    case 'div-casting-nines':
      return (((a * b) % 9) + 9) % 9;
    case 'frac-visual-butterfly':
      return Number((a / b + c / d).toFixed(2));
    case 'pct-flip-chunks':
      return Number(((a * b) / 100).toFixed(4));
    case 'pct-compound-change':
      return Math.round((a * (1 + b / 100) * (1 + c / 100) + Number.EPSILON) * 100) / 100;
    case 'adv-squares-roots':
      if (b === 1) {
        const root = Math.sqrt(a);
        return Number.isInteger(root) ? root : Number(root.toFixed(2));
      }
      return a * a;
    case 'adv-cube-root': {
      const r = Math.cbrt(a);
      const ri = Math.round(r);
      return ri ** 3 === a ? ri : Number(r.toFixed(2));
    }
    case 'alg-balance-equations':
      return a === c ? 0 : Number(((d - b) / (a - c)).toFixed(2));
    case 'alg-gauss-series':
      return (c * (2 * a + (c - 1) * b)) / 2;
    case 'adv-doomsday-calendar':
      return new Date(Date.UTC(c, b - 1, a)).getUTCDay();
    case 'adv-fermi-log':
      return b === 1 ? Number(Math.log10(Math.max(1, a)).toFixed(2)) : Math.pow(2, a);
    case 'prob-bayes-visual': {
      const sick = Math.round(1000 * (a / 100));
      const healthy = 1000 - sick;
      const tp = Math.round(sick * (b / 100));
      const tn = Math.round(healthy * (c / 100));
      const fp = healthy - tn;
      return Number(((tp / Math.max(1, tp + fp)) * 100).toFixed(1));
    }
    case 'prob-combinatorics': {
      const n = Math.max(2, Math.min(10, Math.round(a)));
      const k = Math.max(0, Math.min(n, Math.round(b)));
      return c === 1 ? fact(n) / fact(n - k) : fact(n) / (fact(k) * fact(n - k));
    }
    case 'prob-expected-value': {
      const p = b / 100;
      const q = (100 - b) / 100;
      return Number((p * a - q * c).toFixed(2));
    }
    case 'stat-distributions': {
      const z = (c - a) / b;
      return Number((0.5 * (1 + erfTest(z / Math.SQRT2)) * 100).toFixed(1));
    }
    case 'calc-derivative-slope':
      return 2 * a * c + b;
    case 'calc-integral-area':
      return Number(((a * Math.pow(c, 3)) / 3 + b * c).toFixed(2));
    case 'geo-pythagoras-vectors':
      return a * c + b * d;
    case 'alg-quadratic-visual': {
      const disc = a * a - 4 * b;
      if (disc < 0) return 0;
      return Number(Math.max((-a + Math.sqrt(disc)) / 2, (-a - Math.sqrt(disc)) / 2).toFixed(2));
    }
    case 'calc-matrices-2d':
      return a * d - b * c;
    case 'applied-trigonometry': {
      const s = Math.sin((a * Math.PI) / 180);
      return Number((Math.abs(s) < 1e-10 ? 0 : s).toFixed(2));
    }
  }
}

describe('Pilares y registro de métodos v3', () => {
  it('exporta los 10 pilares en el orden exacto con paleta mineral e iconos', () => {
    expect(PILLARS).toHaveLength(10);
    expect(PILLARS.map((p) => p.id)).toEqual(EXPECTED_PILLAR_ORDER);
    expect(PILLARS.map((p) => p.title)).toEqual([
      'Sumas',
      'Restas',
      'Multiplicación',
      'División y Fracciones',
      'Porcentajes',
      'Potencias y Raíces',
      'Álgebra y Series',
      'Cálculo Aplicado',
      'Probabilidad y Estadística',
      'Cálculo y Geometría',
    ]);
    expect(PILLARS.map((p) => p.color)).toEqual([
      '#0071e3',
      '#b45309',
      '#0f766e',
      '#4f46e5',
      '#be123c',
      '#0369a1',
      '#6d28d9',
      '#047857',
      '#7c3aed',
      '#0284c7',
    ]);
    expect(PILLARS.map((p) => p.icon)).toEqual([
      'Plus',
      'Minus',
      'X',
      'Divide',
      'Percent',
      'Radical',
      'Sigma',
      'Calendar',
      'BarChart2',
      'TrendingUp',
    ]);
    for (const id of EXPECTED_PILLAR_ORDER) {
      expect(getPillarById(id).id).toBe(id);
    }
  });

  it('exporta los 35 métodos en el orden exacto y lookups consistentes', () => {
    expect(METHODS).toHaveLength(35);
    expect(METHODS.map((m) => m.id)).toEqual(EXPECTED_METHOD_ORDER);
    for (const id of EXPECTED_METHOD_ORDER) {
      expect(getMethodById(id).id).toBe(id);
    }
    expect(getMethodsByPillar('addition')).toHaveLength(3);
    expect(getMethodsByPillar('subtraction')).toHaveLength(3);
    expect(getMethodsByPillar('multiplication')).toHaveLength(7);
    expect(getMethodsByPillar('division')).toHaveLength(4);
    expect(getMethodsByPillar('percentages')).toHaveLength(2);
    expect(getMethodsByPillar('powers')).toHaveLength(2);
    expect(getMethodsByPillar('algebra')).toHaveLength(2);
    expect(getMethodsByPillar('applied')).toHaveLength(2);
    expect(getMethodsByPillar('probability')).toHaveLength(4);
    expect(getMethodsByPillar('calculus')).toHaveLength(6);
  });
});

describe('Exactitud matemática de los 35 métodos', () => {
  for (const method of METHODS) {
    describe(method.id, () => {
      it('resuelve todos sus presets con exactitud y payload visual válido', () => {
        for (const preset of method.presets) {
          const trace = method.solve(preset.inputs);
          const expected = computeTrueAnswer(method.id, preset.inputs);
          expect(trace.methodId).toBe(method.id);
          expect(trace.visualizer).toBe(method.visualizer);
          expect(trace.visual.kind).toBe(method.visualizer);
          expect(trace.steps.length).toBeGreaterThan(0);
          expect(trace.answer).toBeCloseTo(expected, 2);
        }
      });

      it('resuelve 10 problemas aleatorios por dificultad 1..5 exactamente', () => {
        const difficulties: Difficulty[] = [1, 2, 3, 4, 5];
        for (const diff of difficulties) {
          for (let i = 0; i < 10; i++) {
            const problem = method.generateProblem(diff);
            const trace = method.solve(problem.inputs);
            const expected = computeTrueAnswer(method.id, problem.inputs);
            expect(trace.answer).toBeCloseTo(problem.answer, 2);
            expect(trace.answer).toBeCloseTo(expected, 2);
            expect(trace.visual.kind).toBe(method.visualizer);
            expect(trace.steps.length).toBeGreaterThan(0);
          }
        }
      });
    });
  }
});

describe('Casos límite específicos (v1 + v2)', () => {
  it('add-chain-grouping empareja múltiplos de 10 y 100 correctamente', () => {
    const method = getMethodById('add-chain-grouping');
    const trace = method.solve({ a: 37, b: 24, c: 63, d: 76 });
    expect(trace.answer).toBe(200);
    if (trace.visual.kind === 'chain-pairs') {
      expect(trace.visual.total).toBe(200);
      expect(trace.visual.pairs).toHaveLength(2);
      expect(trace.visual.pairs.every((p) => p.isFriendly)).toBe(true);
      expect(trace.visual.pairs.map((p) => p.pairSum).sort((x, y) => x - y)).toEqual([100, 100]);
    }

    const arbitrary = method.solve({ a: 13, b: 29, c: 41, d: 52 });
    expect(arbitrary.answer).toBe(13 + 29 + 41 + 52);
  });

  it('mul-near-base (Nikhilam) es exacto debajo, encima, mixto y con llevadas', () => {
    const method = getMethodById('mul-near-base');
    const cases: Array<[number, number, number]> = [
      [98, 97, 100],
      [104, 107, 100],
      [96, 104, 100],
      [85, 115, 100],
      [88, 89, 100],
      [996, 992, 1000],
      [1005, 994, 1000],
      [12, 14, 10],
      [9, 8, 10],
    ];
    for (const [a, b, expectedBase] of cases) {
      const trace = method.solve({ a, b });
      expect(trace.answer).toBe(a * b);
      if (trace.visual.kind === 'near-base-cross') {
        expect(trace.visual.base).toBe(expectedBase);
        const reconstructed =
          trace.visual.leftAdjusted * trace.visual.base + Number(trace.visual.rightPadded);
        expect(reconstructed).toBe(a * b);
        expect(trace.visual.total).toBe(a * b);
      }
    }
  });

  it('mul-trachtenberg es 100% exacto para ×11, ×12, ×9 y ×5 incluyendo ceros y llevadas', () => {
    const method = getMethodById('mul-trachtenberg');
    const nums = [12, 37, 99, 100, 120, 342, 789, 999, 1024, 5432, 9876];
    const mults = [11, 12, 9, 5];

    for (const a of nums) {
      for (const b of mults) {
        const trace = method.solve({ a, b });
        expect(trace.answer).toBe(a * b);
        if (trace.visual.kind === 'trachtenberg-neighbor') {
          expect(trace.visual.total).toBe(a * b);
          expect(trace.visual.multiplier).toBe(b);
          // Reconstruct product directly from step digits + final carry
          let recon = 0;
          trace.visual.steps.forEach((st, idx) => {
            recon += st.digitOut * Math.pow(10, idx);
          });
          const last = trace.visual.steps.at(-1)!;
          recon += last.carryOut * Math.pow(10, trace.visual.steps.length);
          expect(recon).toBe(a * b);
        }
      }
    }
  });

  it('div-casting-nines calcula raíces mod 9 y divisibilidad real para 8 divisores', () => {
    const method = getMethodById('div-casting-nines');
    const trace = method.solve({ a: 396, b: 46 });
    expect(trace.answer).toBe(0); // 396 is divisible by 9
    if (trace.visual.kind === 'mod-wheel') {
      expect(trace.visual.matches).toBe(true);
      expect(trace.visual.divisibilityChecks).toHaveLength(8);
      for (const chk of trace.visual.divisibilityChecks) {
        expect(chk.divisible).toBe(396 % chk.divisor === 0);
      }
    }

    const t2 = method.solve({ a: 123, b: 456 });
    expect(t2.answer).toBe((123 * 456) % 9);
    if (t2.visual.kind === 'mod-wheel') {
      expect(t2.visual.matches).toBe(true);
    }
  });

  it('frac-visual-butterfly calcula alas, MCD, reducción y decimal exactos', () => {
    const method = getMethodById('frac-visual-butterfly');
    const t1 = method.solve({ a: 2, b: 3, c: 3, d: 4 });
    expect(t1.formattedAnswer).toBe('17/12');
    expect(t1.answer).toBe(1.42);
    if (t1.visual.kind === 'fraction-butterfly') {
      expect(t1.visual.wingLeft).toBe(8);
      expect(t1.visual.wingRight).toBe(9);
      expect(t1.visual.commonDen).toBe(12);
      expect(t1.visual.reducedNum).toBe(17);
      expect(t1.visual.reducedDen).toBe(12);
    }

    const t2 = method.solve({ a: 1, b: 2, c: 1, d: 2 });
    expect(t2.formattedAnswer).toBe('1');
    expect(t2.answer).toBe(1);

    const t3 = method.solve({ a: 1, b: 4, c: 1, d: 6 });
    expect(t3.formattedAnswer).toBe('5/12');
  });

  it('pct-compound-change calcula variación neta e inversa exactamente', () => {
    const method = getMethodById('pct-compound-change');
    const trace = method.solve({ a: 100, b: 20, c: -20 });
    expect(trace.answer).toBe(96);
    if (trace.visual.kind === 'compound-bar') {
      expect(trace.visual.afterFirst).toBe(120);
      expect(trace.visual.finalValue).toBe(96);
      expect(trace.visual.netChangePct).toBe(-4);
      expect(trace.visual.naiveSumPct).toBe(0);
      expect(trace.visual.inverseRecoveryPct).toBeCloseTo(4.17, 2);
    }
  });

  it('adv-squares-roots está en pilar powers y tiene options en b', () => {
    const method = getMethodById('adv-squares-roots');
    expect(method.pillar).toBe('powers');
    const bSpec = method.inputSpecs.find((s) => s.key === 'b');
    expect(bSpec?.options).toEqual([
      { value: 0, label: 'Cuadrado (n²)' },
      { value: 1, label: 'Raíz (√n)' },
    ]);
  });

  it('adv-cube-root acierta cubos perfectos y refina no exactos con Newton-Raphson', () => {
    const method = getMethodById('adv-cube-root');
    const exact = method.solve({ a: 175616, b: 0 });
    expect(exact.answer).toBe(56);
    if (exact.visual.kind === 'cube-root-geo') {
      expect(exact.visual.isExact).toBe(true);
      expect(exact.visual.tensDigit).toBe(5);
      expect(exact.visual.mappedLastDigit).toBe(6);
      expect(exact.visual.estimate).toBe(56);
    }

    const exact2 = method.solve({ a: 389017, b: 0 });
    expect(exact2.answer).toBe(73);

    const approx = method.solve({ a: 200000, b: 0 });
    expect(approx.answer).toBeCloseTo(Math.cbrt(200000), 2);
    if (approx.visual.kind === 'cube-root-geo') {
      expect(approx.visual.isExact).toBe(false);
      expect(Math.abs(approx.visual.newtonRefined - Math.cbrt(200000))).toBeLessThan(2);
    }

    const smallApprox = method.solve({ a: 500, b: 0 });
    expect(Number.isFinite(smallApprox.answer)).toBe(true);
    expect(smallApprox.answer).toBeCloseTo(Math.cbrt(500), 2);
  });

  it('alg-balance-equations resuelve ecuaciones únicas y maneja a === c sin NaN', () => {
    const method = getMethodById('alg-balance-equations');
    const t1 = method.solve({ a: 5, b: 3, c: 2, d: 15 });
    expect(t1.answer).toBe(4);
    if (t1.visual.kind === 'equation-balance') {
      expect(t1.visual.solutionX).toBe(4);
      expect(t1.visual.stages.length).toBeGreaterThanOrEqual(3);
    }

    const noSol = method.solve({ a: 4, b: 5, c: 4, d: 12 });
    expect(Number.isFinite(noSol.answer)).toBe(true);
    if (noSol.visual.kind === 'equation-balance') {
      expect(noSol.visual.solutionText).toBe('Sin solución');
    }

    const identity = method.solve({ a: 3, b: 7, c: 3, d: 7 });
    expect(Number.isFinite(identity.answer)).toBe(true);
    if (identity.visual.kind === 'equation-balance') {
      expect(identity.visual.solutionText).toContain('Infinitas');
    }
  });

  it('alg-gauss-series suma 1..100 y progresiones arbitrarias exactamente', () => {
    const method = getMethodById('alg-gauss-series');
    const g100 = method.solve({ a: 1, b: 1, c: 100 });
    expect(g100.answer).toBe(5050);
    if (g100.visual.kind === 'gauss-staircase') {
      expect(g100.visual.lastTerm).toBe(100);
      expect(g100.visual.pairSum).toBe(101);
      expect(g100.visual.terms.length).toBe(12); // first 8 + last 4
    }

    const g10 = method.solve({ a: 1, b: 1, c: 10 });
    expect(g10.answer).toBe(55);
    if (g10.visual.kind === 'gauss-staircase') {
      expect(g10.visual.terms).toHaveLength(10);
    }

    const arith = method.solve({ a: 5, b: 5, c: 15 });
    expect(arith.answer).toBe(600);
  });

  it('adv-doomsday-calendar coincide 100% con Date.UTC en siglos 1800..2199 y bisiestos', () => {
    const method = getMethodById('adv-doomsday-calendar');
    const dates: Array<[number, number, number]> = [
      [20, 7, 1969], // Apollo 11 - Domingo (0)
      [1, 1, 2000],  // Milenio - Sábado (6)
      [29, 2, 2000], // Bisiesto secular - Martes (2)
      [28, 2, 1900], // 1900 NO bisiesto
      [1, 3, 1900],
      [29, 2, 2024], // Bisiesto moderno
      [14, 3, 1879], // Einstein
      [4, 7, 1850],
      [31, 12, 1999],
      [15, 8, 2045],
      [1, 1, 2100],
      [28, 2, 2100], // 2100 NO bisiesto
      [1, 3, 2100],
      [25, 12, 2199],
      [1, 1, 1800],
    ];

    for (const [day, month, year] of dates) {
      const expected = new Date(Date.UTC(year, month - 1, day)).getUTCDay();
      const trace = method.solve({ a: day, b: month, c: year });
      expect(trace.answer).toBe(expected);
      if (trace.visual.kind === 'doomsday-wheel') {
        expect(trace.visual.finalWeekday).toBe(expected);
      }
    }

    // Also clamp invalid day (e.g. Feb 29 in non-leap 1900 -> Feb 28)
    const clamped = method.solve({ a: 29, b: 2, c: 1900 });
    expect(clamped.answer).toBe(new Date(Date.UTC(1900, 1, 28)).getUTCDay());
    if (clamped.visual.kind === 'doomsday-wheel') {
      expect(clamped.visual.day).toBe(28);
    }

    // 40 extra random dates across 1800..2199
    for (let i = 0; i < 40; i++) {
      const p = method.generateProblem(5);
      const t = method.solve(p.inputs);
      const expected = new Date(
        Date.UTC(p.inputs.c!, p.inputs.b - 1, p.inputs.a)
      ).getUTCDay();
      expect(t.answer).toBe(expected);
    }
  });

  it('adv-fermi-log resuelve potencias de 2 y log10 con marcadores normalizados', () => {
    const method = getMethodById('adv-fermi-log');
    const p16 = method.solve({ a: 16, b: 0 });
    expect(p16.answer).toBe(65536);
    if (p16.visual.kind === 'fermi-scale') {
      expect(p16.visual.mode).toBe('power2');
      expect(p16.visual.markers.every((m) => m.positionRatio >= 0 && m.positionRatio <= 1)).toBe(true);
    }

    const l200 = method.solve({ a: 200, b: 1 });
    expect(l200.answer).toBe(2.3);
    if (l200.visual.kind === 'fermi-scale') {
      expect(l200.visual.mode).toBe('log10');
      expect(Math.abs(l200.visual.mentalApprox - Math.log10(200))).toBeLessThan(0.05);
    }
  });

  it('casos límite clásicos v1 siguen 100% exactos', () => {
    expect(getMethodById('add-left-to-right').solve({ a: 1005, b: 23 }).answer).toBe(1028);
    expect(getMethodById('add-compensation').solve({ a: 398, b: 247 }).answer).toBe(645);
    expect(getMethodById('sub-shopkeeper').solve({ a: 1000, b: 367 }).answer).toBe(633);
    expect(getMethodById('sub-vedic-9-10').solve({ a: 3000, b: 462 }).answer).toBe(2538);
    expect(getMethodById('sub-constant-diff').solve({ a: 842, b: 397 }).answer).toBe(445);
    expect(getMethodById('mul-japanese-lines').solve({ a: 30, b: 24 }).answer).toBe(720);
    expect(getMethodById('mul-halving-doubling').solve({ a: 15, b: 17 }).answer).toBe(255);
    expect(getMethodById('mul-vedic-crosswise').solve({ a: 123, b: 214 }).answer).toBe(26322);
    expect(getMethodById('mul-diff-squares').solve({ a: 38, b: 43 }).answer).toBe(1634);
    expect(getMethodById('div-chunking').solve({ a: 437, b: 12 }).answer).toBe(36);
    expect(getMethodById('div-scaling').solve({ a: 3000, b: 125 }).answer).toBe(24);
    expect(getMethodById('pct-flip-chunks').solve({ a: 18, b: 50 }).answer).toBe(9);
  });
});

describe('Generador procedural infinito', () => {
  it('generateRandomInputsForMethod produce entradas válidas para los 35 métodos', () => {
    for (const method of METHODS) {
      for (const diff of [1, 2, 3, 4, 5] as Difficulty[]) {
        const inputs = generateRandomInputsForMethod(method.id, diff);
        const trace = method.solve(inputs);
        expect(Number.isFinite(trace.answer)).toBe(true);
        expect(trace.visual.kind).toBe(method.visualizer);
      }
    }
  });

  it('generateInfiniteProblem produce 50 problemas consecutivos casi sin duplicados', () => {
    const prompts = new Set<string>();
    const methodIdsSeen = new Set<MethodId>();
    for (let i = 0; i < 50; i++) {
      const prob = generateInfiniteProblem({
        pillarIds: [],
        methodIds: [],
        difficulty: 'mixed',
        allowDecimals: true,
      });
      expect(prob.prompt.length).toBeGreaterThan(0);
      expect(Number.isFinite(prob.answer)).toBe(true);
      expect(prob.tolerance).toBeGreaterThanOrEqual(0);
      prompts.add(`${prob.methodId}:${prob.prompt}`);
      methodIdsSeen.add(prob.methodId);
    }
    expect(prompts.size).toBeGreaterThanOrEqual(48);
    expect(methodIdsSeen.size).toBeGreaterThanOrEqual(10);
  });

  it('generateInfiniteProblem respeta filtro de pillarIds y methodIds', () => {
    const byPillar = generateInfiniteProblem({
      pillarIds: ['algebra'],
      methodIds: [],
      difficulty: 2,
      allowDecimals: true,
    });
    expect(byPillar.pillarId).toBe('algebra');

    const byMethod = generateInfiniteProblem({
      pillarIds: [],
      methodIds: ['mul-near-base'],
      difficulty: 3,
      allowDecimals: false,
    });
    expect(byMethod.methodId).toBe('mul-near-base');
  });
});

describe('strategyDetector v2', () => {
  it('detecta estrategias óptimas para operaciones clásicas y nuevas v2', () => {
    expect(detectBestStrategy('+', 398, 247).bestMethodId).toBe('add-compensation');
    expect(detectBestStrategy('+', 234, 142).bestMethodId).toBe('add-left-to-right');
    expect(detectBestStrategy('+', 37, 24, 63, 76).bestMethodId).toBe('add-chain-grouping');
    expect(detectBestStrategy('-', 1000, 367).bestMethodId).toBe('sub-vedic-9-10');
    expect(detectBestStrategy('-', 842, 397).bestMethodId).toBe('sub-constant-diff');
    expect(detectBestStrategy('-', 542, 123).bestMethodId).toBe('sub-shopkeeper');
    expect(detectBestStrategy('×', 38, 42).bestMethodId).toBe('mul-diff-squares');
    expect(detectBestStrategy('×', 16, 35).bestMethodId).toBe('mul-halving-doubling');
    expect(detectBestStrategy('×', 98, 97).bestMethodId).toBe('mul-near-base');
    expect(detectBestStrategy('×', 342, 11).bestMethodId).toBe('mul-trachtenberg');
    expect(detectBestStrategy('÷', 450, 25).bestMethodId).toBe('div-scaling');
    expect(detectBestStrategy('÷', 437, 13).bestMethodId).toBe('div-chunking');
    expect(detectBestStrategy('%', 18, 50).bestMethodId).toBe('pct-flip-chunks');
    expect(detectBestStrategy('∛', 175616, 0).bestMethodId).toBe('adv-cube-root');
    expect(detectBestStrategy('frac', 2, 3, 3, 4).bestMethodId).toBe('frac-visual-butterfly');
    expect(detectBestStrategy('eq', 5, 3, 2, 15).bestMethodId).toBe('alg-balance-equations');
    expect(detectBestStrategy('series', 1, 1, 100).bestMethodId).toBe('alg-gauss-series');
    expect(detectBestStrategy('mod', 378, 46).bestMethodId).toBe('div-casting-nines');
    expect(detectBestStrategy('date', 20, 7, 1969).bestMethodId).toBe('adv-doomsday-calendar');
    expect(detectBestStrategy('log', 200, 1).bestMethodId).toBe('adv-fermi-log');
  });

  it('generateStrategyChallenge es procedural e infinito', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 30; i++) {
      const challenge = generateStrategyChallenge(((i % 5) + 1) as Difficulty);
      expect(challenge.problemText.length).toBeGreaterThan(0);
      expect(Number.isFinite(challenge.answer)).toBe(true);
      expect(challenge.candidateMethodIds).toContain(challenge.bestMethodId);
      seen.add(challenge.problemText);
    }
    expect(seen.size).toBeGreaterThanOrEqual(25);
  });

  it('getDailyChallenge es determinista para la misma fecha', () => {
    const a = getDailyChallenge('2026-12-20');
    const b = getDailyChallenge('2026-12-20');
    expect(a).toEqual(b);

    const otherDates = [
      '2026-12-21',
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
    ].map((d) => getDailyChallenge(d).problemText);
    expect(new Set([a.problemText, ...otherDates]).size).toBeGreaterThan(1);
  });
});

describe('everyday.ts procedural', () => {
  it('expone 6 categorías y generateEverydayChallenges(12) produce lotes distintos', () => {
    expect(EVERYDAY_CATEGORIES).toHaveLength(6);
    const batchA = generateEverydayChallenges(12);
    const batchB = generateEverydayChallenges(12);

    expect(batchA).toHaveLength(12);
    expect(batchB).toHaveLength(12);

    for (const cat of EVERYDAY_CATEGORIES) {
      expect(batchA.filter((c) => c.category === cat.id)).toHaveLength(2);
    }
    for (const ch of [...batchA, ...batchB]) {
      expect(Number.isFinite(ch.answer)).toBe(true);
      expect(ch.prompt.length).toBeGreaterThan(10);
    }

    const sigA = batchA.map((c) => c.prompt).join('|');
    const sigB = batchB.map((c) => c.prompt).join('|');
    expect(sigA).not.toBe(sigB);
  });

  it('mantiene calculadoras exactas', () => {
    const disc = calcSequentialDiscount(100, 20, 10);
    expect(disc.finalPrice).toBe(72);
    expect(disc.effectiveDiscountPct).toBe(28);

    const unit = calcUnitPrice(4, 250, 7.5, 500);
    expect(unit.winner).toBe('B');

    const tip = calcTipSplit(80, 15, 4);
    expect(tip.perPerson).toBe(23);

    expect(calcVatForward(200, 21).gross).toBe(242);
    expect(calcVatInverse(121, 21).net).toBe(100);
    expect(calcRuleOf72(8).rule72Years).toBe(9);
    expect(calcCompoundGrowth(1000, 10, 2).finalAmount).toBe(1210);
    expect(calcTripMetrics(150, 100, 6, 1.5).fuelCost).toBe(13.5);
    expect(
      calcRecipeScale(4, 6, [{ name: 'Harina', amount: 240, unit: 'g' }]).scaled[0].amount
    ).toBe(360);
  });
});

describe('Casos límite v3: Probabilidad, Estadística, Cálculo y Geometría', () => {
  it('prob-bayes-visual suma exactamente 1000 personas y revela la tasa base', () => {
    const m = getMethodById('prob-bayes-visual');
    const trace = m.solve({ a: 5, b: 95, c: 90 });
    expect(trace.visual.kind).toBe('bayes-grid');
    if (trace.visual.kind === 'bayes-grid') {
      const { truePositives, falsePositives, falseNegatives, trueNegatives, posteriorPct } = trace.visual;
      expect(truePositives + falsePositives + falseNegatives + trueNegatives).toBe(1000);
      expect(posteriorPct).toBeCloseTo((truePositives / (truePositives + falsePositives)) * 100, 1);
      expect(posteriorPct).toBeLessThan(40);
      expect(trace.answer).toBe(posteriorPct);
    }
  });

  it('prob-combinatorics genera Triángulo de Pascal exacto y clampa k <= n', () => {
    const m = getMethodById('prob-combinatorics');
    const comb = m.solve({ a: 6, b: 2, c: 0 });
    expect(comb.answer).toBe(15);
    if (comb.visual.kind === 'combinatorics-pascal') {
      expect(comb.visual.pascalRows).toHaveLength(7);
      expect(comb.visual.pascalRows[6]).toEqual([1, 6, 15, 20, 15, 6, 1]);
      expect(comb.visual.mode).toBe('combinations');
    }

    const clamped = m.solve({ a: 5, b: 9, c: 0 });
    expect(clamped.answer).toBe(1);
    if (clamped.visual.kind === 'combinatorics-pascal') {
      expect(clamped.visual.k).toBe(5);
    }

    const perm = m.solve({ a: 6, b: 2, c: 1 });
    expect(perm.answer).toBe(30);
  });

  it('prob-expected-value calcula E[X], varianza y desviación típica exactos', () => {
    const m = getMethodById('prob-expected-value');
    const trace = m.solve({ a: 100, b: 30, c: 30 });
    expect(trace.answer).toBe(9);
    if (trace.visual.kind === 'expected-value') {
      expect(trace.visual.outcomes).toHaveLength(2);
      expect(trace.visual.expectedValue).toBe(9);
      expect(trace.visual.variance).toBeCloseTo(0.3 * 0.7 * 130 * 130, 2);
      expect(trace.visual.stdDev).toBeCloseTo(Math.sqrt(trace.visual.variance), 1);
    }
  });

  it('stat-distributions usa erf exacta en hitos z=0, +1, +2 y -1', () => {
    const m = getMethodById('stat-distributions');
    const z0 = m.solve({ a: 100, b: 15, c: 100 });
    expect(z0.answer).toBeCloseTo(50, 1);

    const z1 = m.solve({ a: 100, b: 15, c: 115 });
    expect(z1.answer).toBeCloseTo(84.1, 1);

    const z2 = m.solve({ a: 100, b: 15, c: 130 });
    expect(z2.answer).toBeCloseTo(97.7, 1);

    const zn1 = m.solve({ a: 100, b: 15, c: 85 });
    expect(zn1.answer).toBeCloseTo(15.9, 1);
    if (zn1.visual.kind === 'normal-curve') {
      expect(zn1.visual.band68).toEqual([85, 115]);
      expect(zn1.visual.band95).toEqual([70, 130]);
      expect(zn1.visual.outlierMeanExample).toBeGreaterThan(zn1.visual.medianExample);
    }
  });

  it('calc-derivative-slope devuelve 33 puntos en [-5, 5] y pendiente exacta', () => {
    const m = getMethodById('calc-derivative-slope');
    const trace = m.solve({ a: 2, b: -3, c: 4 });
    expect(trace.answer).toBe(13); // 2*2*4 - 3
    if (trace.visual.kind === 'derivative-slope') {
      expect(trace.visual.samplePoints).toHaveLength(33);
      expect(trace.visual.samplePoints[0].x).toBe(-5);
      expect(trace.visual.samplePoints[32].x).toBe(5);
      expect(trace.visual.y0).toBe(20);
      expect(trace.visual.coeffC).toBe(0);
    }
  });

  it('calc-integral-area converge con sumas de Riemann por punto medio', () => {
    const m = getMethodById('calc-integral-area');
    const t4 = m.solve({ a: 1, b: 1, c: 3, d: 4 });
    const t32 = m.solve({ a: 1, b: 1, c: 3, d: 32 });
    expect(t4.answer).toBe(12); // 27/3 + 3 = 12
    expect(t32.answer).toBe(12);
    if (t4.visual.kind === 'integral-riemann' && t32.visual.kind === 'integral-riemann') {
      expect(t4.visual.rects).toHaveLength(4);
      expect(t32.visual.rects).toHaveLength(32);
      const err4 = Math.abs(t4.visual.exactArea - t4.visual.riemannSum);
      const err32 = Math.abs(t32.visual.exactArea - t32.visual.riemannSum);
      expect(err32).toBeLessThan(err4);
    }
  });

  it('geo-pythagoras-vectors maneja perpendicularidad y vector nulo sin NaN', () => {
    const m = getMethodById('geo-pythagoras-vectors');
    const perp = m.solve({ a: 2, b: 3, c: -3, d: 2 });
    expect(perp.answer).toBe(0);
    if (perp.visual.kind === 'pythagoras-vector') {
      expect(perp.visual.angleDeg).toBe(90);
      expect(perp.visual.sumX).toBe(-1);
      expect(perp.visual.sumY).toBe(5);
    }

    const zero = m.solve({ a: 0, b: 0, c: 4, d: 3 });
    expect(zero.answer).toBe(0);
    if (zero.visual.kind === 'pythagoras-vector') {
      expect(Number.isFinite(zero.visual.angleDeg)).toBe(true);
      expect(zero.visual.normV).toBe(5);
    }
  });

  it('alg-quadratic-visual resuelve dos raíces, raíz doble y complejas', () => {
    const m = getMethodById('alg-quadratic-visual');
    const two = m.solve({ a: 6, b: -7 });
    expect(two.answer).toBe(1);
    if (two.visual.kind === 'quadratic-square') {
      expect(two.visual.hasRealRoots).toBe(true);
      expect(two.visual.root1).toBe(1);
      expect(two.visual.root2).toBe(-7);
      expect(two.visual.halfB).toBe(3);
      expect(two.visual.rhsAfterComplete).toBe(16);
    }

    const dbl = m.solve({ a: -6, b: 9 });
    expect(dbl.answer).toBe(3);

    const complex = m.solve({ a: 2, b: 5 });
    expect(complex.answer).toBe(0);
    if (complex.visual.kind === 'quadratic-square') {
      expect(complex.visual.hasRealRoots).toBe(false);
      expect(complex.visual.root1).toBeNull();
      expect(complex.visual.root2).toBeNull();
    }
  });

  it('calc-matrices-2d calcula determinante, flip e iHat/jHat', () => {
    const m = getMethodById('calc-matrices-2d');
    const pos = m.solve({ a: 2, b: 1, c: 0, d: 3 });
    expect(pos.answer).toBe(6);
    if (pos.visual.kind === 'matrix-transform') {
      expect(pos.visual.isFlipped).toBe(false);
      expect(pos.visual.iHat).toEqual([2, 0]);
      expect(pos.visual.jHat).toEqual([1, 3]);
    }

    const flip = m.solve({ a: -1, b: 0, c: 0, d: 1 });
    expect(flip.answer).toBe(-1);
    if (flip.visual.kind === 'matrix-transform') {
      expect(flip.visual.isFlipped).toBe(true);
    }
  });

  it('applied-trigonometry devuelve radianes exactos y tan null en 90°/270°', () => {
    const m = getMethodById('applied-trigonometry');
    const d30 = m.solve({ a: 30, b: 0 });
    expect(d30.answer).toBe(0.5);
    if (d30.visual.kind === 'unit-circle-trig') {
      expect(d30.visual.radiansText).toBe('π/6');
      expect(d30.visual.quadrant).toBe(1);
    }

    const d90 = m.solve({ a: 90, b: 0 });
    expect(d90.answer).toBe(1);
    if (d90.visual.kind === 'unit-circle-trig') {
      expect(d90.visual.tanVal).toBeNull();
      expect(d90.visual.radiansText).toBe('π/2');
    }

    const d270 = m.solve({ a: 270, b: 0 });
    expect(d270.answer).toBe(-1);
    if (d270.visual.kind === 'unit-circle-trig') {
      expect(d270.visual.tanVal).toBeNull();
      expect(d270.visual.radiansText).toBe('3π/2');
    }
  });
});

describe('Diagnóstico de errores, checkpoints y tips (35/35)', () => {
  it('getMethodTipsAndFormula cubre los 35 métodos sin huecos', () => {
    for (const method of METHODS) {
      const info = getMethodTipsAndFormula(method.id);
      expect(info.formulaCard.length).toBeGreaterThan(3);
      expect(info.proTips.length).toBeGreaterThanOrEqual(2);
    }
  });

  it('diagnoseError detecta todos los patrones clave en español', () => {
    expect(
      diagnoseError({
        methodId: 'sub-constant-diff',
        inputs: { a: 100, b: 140 },
        submitted: 40,
        expected: -40,
      }).code
    ).toBe('opposite-sign');

    expect(
      diagnoseError({
        methodId: 'mul-area-model',
        inputs: { a: 12, b: 3 },
        submitted: 360,
        expected: 36,
      }).code
    ).toBe('factor-10x');

    expect(
      diagnoseError({
        methodId: 'mul-area-model',
        inputs: { a: 12, b: 30 },
        submitted: 36,
        expected: 360,
      }).code
    ).toBe('factor-0.1x');

    expect(
      diagnoseError({
        methodId: 'add-left-to-right',
        inputs: { a: 25, b: 35 },
        submitted: 50,
        expected: 60,
      }).code
    ).toBe('carry-10');

    expect(
      diagnoseError({
        methodId: 'pct-compound-change',
        inputs: { a: 100, b: 20, c: -20 },
        submitted: 100,
        expected: 96,
      }).code
    ).toBe('naive-compound-sum');

    expect(
      diagnoseError({
        methodId: 'prob-combinatorics',
        inputs: { a: 6, b: 2, c: 0 },
        submitted: 30,
        expected: 15,
      }).code
    ).toBe('confused-npr-ncr');

    expect(
      diagnoseError({
        methodId: 'calc-matrices-2d',
        inputs: { a: 2, b: 3, c: 1, d: 4 },
        submitted: 11,
        expected: 5,
      }).code
    ).toBe('matrix-added-diagonals');

    expect(
      diagnoseError({
        methodId: 'prob-bayes-visual',
        inputs: { a: 5, b: 95, c: 90 },
        submitted: 95,
        expected: 33.3,
      }).code
    ).toBe('bayes-base-rate-fallacy');

    expect(
      diagnoseError({
        methodId: 'alg-quadratic-visual',
        inputs: { a: 6, b: -7 },
        submitted: -7,
        expected: 1,
      }).code
    ).toBe('quadratic-other-root');

    expect(
      diagnoseError({
        methodId: 'alg-quadratic-visual',
        inputs: { a: 6, b: -7 },
        submitted: -3,
        expected: 1,
      }).code
    ).toBe('quadratic-midpoint-only');

    expect(
      diagnoseError({
        methodId: 'adv-squares-roots',
        inputs: { a: 50, b: 1 },
        submitted: 7.3,
        expected: 7.07,
      }).code
    ).toBe('rounding-close');
  });

  it('buildStepCheckpoints genera checkpoints con 4 opciones plausibles incluyendo la correcta', () => {
    for (const method of METHODS) {
      const trace = method.solve(method.presets[0].inputs);
      const checkpoints = buildStepCheckpoints(trace);
      expect(checkpoints.length).toBeGreaterThanOrEqual(1);
      expect(checkpoints.length).toBeLessThanOrEqual(4);
      for (const cp of checkpoints) {
        expect(cp.options).toHaveLength(4);
        expect(cp.options).toContain(cp.expectedValue);
        expect(Number.isFinite(cp.expectedValue)).toBe(true);
      }
    }
  });
});

describe('Elo adaptativo y motores procedurales de juegos', () => {
  it('eloToDifficulty mapea todos los rangos correctamente', () => {
    expect(eloToDifficulty(750)).toBe(1);
    expect(eloToDifficulty(899)).toBe(1);
    expect(eloToDifficulty(900)).toBe(2);
    expect(eloToDifficulty(1050)).toBe(3);
    expect(eloToDifficulty(1220)).toBe(4);
    expect(eloToDifficulty(1420)).toBe(5);
    expect(eloToDifficulty(1800)).toBe(5);
  });

  it('computeEloDelta premia aciertos rápidos y acota pérdidas', () => {
    const fastWin = computeEloDelta({ elo: 1000, difficulty: 3, correct: true, timeMs: 2500 });
    const slowWin = computeEloDelta({ elo: 1000, difficulty: 3, correct: true, timeMs: 20000 });
    const loss = computeEloDelta({ elo: 1000, difficulty: 3, correct: false, timeMs: 5000 });
    expect(fastWin).toBeGreaterThan(slowWin);
    expect(fastWin).toBeGreaterThan(0);
    expect(loss).toBeLessThan(0);
    expect(loss).toBeGreaterThanOrEqual(-28);
  });

  it('los 4 juegos generan rondas válidas y variadas', () => {
    for (let i = 0; i < 10; i++) {
      const flash = generateFlashMentalRound(1100, true);
      expect(Number.isFinite(flash.answer)).toBe(true);
      expect(flash.prompt.length).toBeGreaterThan(0);

      const est = generateEstimationRound('mixed');
      expect(est.minSlider).toBeLessThan(est.maxSlider);
      expect(est.exactAnswer).toBeGreaterThanOrEqual(est.minSlider);
      expect(est.exactAnswer).toBeLessThanOrEqual(est.maxSlider);
      expect(est.mentalTrick.length).toBeGreaterThan(5);

      const cmp = generateCompareDuelRound('mixed');
      const expectedRel =
        Math.abs(cmp.leftValue - cmp.rightValue) < 1e-6
          ? '='
          : cmp.leftValue < cmp.rightValue
          ? '<'
          : '>';
      expect(cmp.correctRelation).toBe(expectedRel);
      expect(cmp.shortcutExplanation.length).toBeGreaterThan(5);
    }

    const board = generateStrategyMatchBoard(6);
    expect(board).toHaveLength(6);
    expect(new Set(board.map((b) => b.pairId)).size).toBe(6);
  });

  it('detectBestStrategy soporta las nuevas operaciones v3', () => {
    expect(detectBestStrategy('prob', 5, 95, 90).bestMethodId).toBe('prob-bayes-visual');
    expect(detectBestStrategy('calc', 2, -3, 4).bestMethodId).toBe('calc-derivative-slope');
    expect(detectBestStrategy('geo', 3, 4, 5, 0).bestMethodId).toBe('geo-pythagoras-vectors');
    expect(detectBestStrategy('matrix', 2, 1, 0, 3).bestMethodId).toBe('calc-matrices-2d');
    expect(detectBestStrategy('trig', 30, 0).bestMethodId).toBe('applied-trigonometry');
  });
});
