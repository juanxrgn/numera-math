export type PillarId =
  | 'addition'
  | 'subtraction'
  | 'multiplication'
  | 'division'
  | 'percentages'
  | 'powers'
  | 'algebra'
  | 'applied'
  | 'probability'
  | 'calculus';

export type MethodId =
  | 'add-left-to-right'
  | 'add-compensation'
  | 'add-chain-grouping'
  | 'sub-shopkeeper'
  | 'sub-vedic-9-10'
  | 'sub-constant-diff'
  | 'mul-area-model'
  | 'mul-japanese-lines'
  | 'mul-halving-doubling'
  | 'mul-vedic-crosswise'
  | 'mul-diff-squares'
  | 'mul-near-base'
  | 'mul-trachtenberg'
  | 'div-chunking'
  | 'div-scaling'
  | 'div-casting-nines'
  | 'frac-visual-butterfly'
  | 'pct-flip-chunks'
  | 'pct-compound-change'
  | 'adv-squares-roots'
  | 'adv-cube-root'
  | 'alg-balance-equations'
  | 'alg-gauss-series'
  | 'adv-doomsday-calendar'
  | 'adv-fermi-log'
  | 'prob-bayes-visual'
  | 'prob-combinatorics'
  | 'prob-expected-value'
  | 'stat-distributions'
  | 'calc-derivative-slope'
  | 'calc-integral-area'
  | 'geo-pythagoras-vectors'
  | 'alg-quadratic-visual'
  | 'calc-matrices-2d'
  | 'applied-trigonometry';

export type VisualizerKind =
  | 'place-value-merge'
  | 'compensation-magnet'
  | 'chain-pairs'
  | 'number-line-jump'
  | 'vedic-complement'
  | 'area-model'
  | 'japanese-lines'
  | 'halving-doubling'
  | 'crosswise-vedic'
  | 'diff-squares'
  | 'near-base-cross'
  | 'trachtenberg-neighbor'
  | 'chunking-division'
  | 'ratio-scale'
  | 'mod-wheel'
  | 'fraction-butterfly'
  | 'percentage-grid'
  | 'compound-bar'
  | 'square-root-geo'
  | 'cube-root-geo'
  | 'equation-balance'
  | 'gauss-staircase'
  | 'doomsday-wheel'
  | 'fermi-scale'
  | 'bayes-grid'
  | 'combinatorics-pascal'
  | 'expected-value'
  | 'normal-curve'
  | 'derivative-slope'
  | 'integral-riemann'
  | 'pythagoras-vector'
  | 'quadratic-square'
  | 'matrix-transform'
  | 'unit-circle-trig';

export type Difficulty = 1 | 2 | 3 | 4 | 5;

export type AppRoute = 'dashboard' | 'lab' | 'dojo' | 'games' | 'everyday' | 'progress';

export interface MethodInputOption {
  value: number;
  label: string;
}

export interface MethodInputSpec {
  key: 'a' | 'b' | 'c' | 'd';
  label: string;
  min: number;
  max: number;
  step?: number;
  defaultValue: number;
  hint?: string;
  options?: MethodInputOption[];
}

export interface MethodInputs {
  a: number;
  b: number;
  c?: number;
  d?: number;
}

/* ============================================================================
 * Contratos tipados para los 34 visualizadores SVG (unión discriminada)
 * ========================================================================== */

export interface PlaceValueGroup {
  label: string;
  place: number;
  partA: number;
  partB: number;
  sum: number;
  runningTotal: number;
}

export interface PlaceValueMergeData {
  kind: 'place-value-merge';
  a: number;
  b: number;
  total: number;
  groups: PlaceValueGroup[];
}

export interface CompensationMagnetData {
  kind: 'compensation-magnet';
  originalA: number;
  originalB: number;
  targetA: number;
  targetB: number;
  roundedSide: 'a' | 'b';
  delta: number;
  mode: 'transfer' | 'overshoot';
  total: number;
  milestoneLabel: string;
}

export interface ChainPairGroup {
  leftIndex: number;
  rightIndex: number;
  leftVal: number;
  rightVal: number;
  pairSum: number;
  isFriendly: boolean;
  stepIndex: number;
}

export interface ChainPairsData {
  kind: 'chain-pairs';
  values: number[];
  pairs: ChainPairGroup[];
  total: number;
}

export interface NumberLineJump {
  from: number;
  to: number;
  delta: number;
  label: string;
}

export interface NumberLineJumpData {
  kind: 'number-line-jump';
  variant: 'shopkeeper' | 'constant-shift';
  originalMinuend: number;
  originalSubtrahend: number;
  shiftAmount?: number;
  shiftedMinuend?: number;
  shiftedSubtrahend?: number;
  jumps: NumberLineJump[];
  result: number;
}

export interface VedicDigitPair {
  position: number;
  topDigit: number;
  baseRule: 9 | 10;
  complement: number;
  isFirstNonZeroFromRight: boolean;
}

export interface VedicComplementData {
  kind: 'vedic-complement';
  minuend: number;
  subtrahend: number;
  powerBase: number;
  leadingResultDigit?: number;
  digits: VedicDigitPair[];
  result: number;
}

export interface AreaCell {
  rowIndex: number;
  colIndex: number;
  rowVal: number;
  colVal: number;
  product: number;
  stepIndex: number;
}

export interface AreaModelData {
  kind: 'area-model';
  a: number;
  b: number;
  rows: number[];
  cols: number[];
  cells: AreaCell[];
  total: number;
}

export interface JapaneseDigitGroup {
  digit: number;
  placeIndex: number;
}

export interface JapaneseZone {
  zoneIndex: number;
  placePower: number;
  count: number;
  carryIn: number;
  subtotal: number;
  digitOut: number;
  carryOut: number;
  stepIndex: number;
}

export interface JapaneseLinesData {
  kind: 'japanese-lines';
  a: number;
  b: number;
  digitsA: JapaneseDigitGroup[];
  digitsB: JapaneseDigitGroup[];
  zones: JapaneseZone[];
  total: number;
}

export interface HalvingDoublingStage {
  a: number;
  b: number;
  operationLabel: string;
  product: number;
  stepIndex: number;
}

export interface HalvingDoublingData {
  kind: 'halving-doubling';
  stages: HalvingDoublingStage[];
  extraRemainderNote?: string;
  total: number;
}

export interface CrosswisePair {
  label: string;
  formula: string;
  rawValue: number;
  carryIn: number;
  combined: number;
  digitOut: number;
  carryOut: number;
  links: Array<[number, number]>;
  stepIndex: number;
}

export interface CrosswiseVedicData {
  kind: 'crosswise-vedic';
  a: number;
  b: number;
  digitsA: number[];
  digitsB: number[];
  stages: CrosswisePair[];
  total: number;
}

export interface DiffSquaresData {
  kind: 'diff-squares';
  a: number;
  b: number;
  midpoint: number;
  distance: number;
  midpointSquare: number;
  distanceSquare: number;
  parityAdjustment?: {
    baseA: number;
    baseB: number;
    addedTerm: number;
    label: string;
  };
  total: number;
}

export interface NearBaseCrossData {
  kind: 'near-base-cross';
  a: number;
  b: number;
  base: number;
  deficitA: number;
  deficitB: number;
  crossLeft: number;
  rightProduct: number;
  baseDigits: number;
  leftAdjusted: number;
  rightPadded: string;
  total: number;
}

export interface TrachtenbergDigitStep {
  digitIndexFromRight: number;
  currentDigit: number;
  neighborDigit: number;
  carryIn: number;
  formula: string;
  rawValue: number;
  digitOut: number;
  carryOut: number;
  stepIndex: number;
}

export interface TrachtenbergNeighborData {
  kind: 'trachtenberg-neighbor';
  multiplicand: number;
  multiplier: number;
  paddedDigits: number[];
  steps: TrachtenbergDigitStep[];
  ruleSummary: string;
  total: number;
}

export interface DivisionChunk {
  multiplier: number;
  chunkValue: number;
  remainingAfter: number;
  label: string;
  stepIndex: number;
}

export interface ChunkingDivisionData {
  kind: 'chunking-division';
  dividend: number;
  divisor: number;
  chunks: DivisionChunk[];
  quotient: number;
  remainder: number;
}

export interface RatioScaleData {
  kind: 'ratio-scale';
  originalDividend: number;
  originalDivisor: number;
  factor: number;
  scaledDividend: number;
  scaledDivisor: number;
  quotient: number;
  exactQuotientText: string;
  shortcutLabel: string;
}

export interface DivisibilityCheck {
  divisor: number;
  divisible: boolean;
  ruleText: string;
}

export interface ModWheelData {
  kind: 'mod-wheel';
  a: number;
  b: number;
  product: number;
  rootA: number;
  rootB: number;
  rootProductOfRoots: number;
  rootActualProduct: number;
  matches: boolean;
  divisibilityChecks: DivisibilityCheck[];
}

export interface FractionButterflyData {
  kind: 'fraction-butterfly';
  numA: number;
  denA: number;
  numB: number;
  denB: number;
  wingLeft: number;
  wingRight: number;
  commonDen: number;
  rawNumSum: number;
  gcd: number;
  reducedNum: number;
  reducedDen: number;
  decimalResult: number;
}

export interface PercentageChunk {
  label: string;
  percent: number;
  value: number;
  stepIndex: number;
}

export interface PercentageGridData {
  kind: 'percentage-grid';
  percent: number;
  base: number;
  usedFlip: boolean;
  displayPercent: number;
  displayBase: number;
  chunks: PercentageChunk[];
  result: number;
}

export interface CompoundBarData {
  kind: 'compound-bar';
  baseValue: number;
  change1Pct: number;
  change2Pct: number;
  afterFirst: number;
  finalValue: number;
  netChangePct: number;
  naiveSumPct: number;
  inverseRecoveryPct: number;
}

export interface SquareRootGeoData {
  kind: 'square-root-geo';
  mode: 'square' | 'sqrt';
  input: number;
  base: number;
  offset: number;
  baseSquare: number;
  remainder: number;
  result: number;
  exactResult: number;
  isExact: boolean;
  formulaLabel: string;
}

export interface CubeRootGeoData {
  kind: 'cube-root-geo';
  input: number;
  millionsOrThousandsGroup: number;
  lastDigit: number;
  mappedLastDigit: number;
  tensDigit: number;
  estimate: number;
  exactResult: number;
  isExact: boolean;
  newtonRefined: number;
}

export interface BalanceStage {
  label: string;
  leftX: number;
  leftConst: number;
  rightX: number;
  rightConst: number;
  actionText: string;
  stepIndex: number;
}

export interface EquationBalanceData {
  kind: 'equation-balance';
  a: number;
  b: number;
  c: number;
  d: number;
  stages: BalanceStage[];
  solutionX: number;
  solutionText: string;
}

export interface GaussStaircaseData {
  kind: 'gauss-staircase';
  firstTerm: number;
  step: number;
  numTerms: number;
  lastTerm: number;
  pairSum: number;
  terms: number[];
  total: number;
}

export interface DoomsdayWheelData {
  kind: 'doomsday-wheel';
  day: number;
  month: number;
  year: number;
  centuryAnchorDay: number;
  centuryAnchorName: string;
  yearInCentury: number;
  q12: number;
  rem12: number;
  q4: number;
  yearDoomsday: number;
  yearDoomsdayName: string;
  monthDoomsdayDate: number;
  dayOffset: number;
  finalWeekday: number;
  finalWeekdayName: string;
}

export interface FermiScaleStep {
  label: string;
  exponentLabel: string;
  valueText: string;
  positionRatio: number;
  highlight?: boolean;
}

export interface FermiScaleData {
  kind: 'fermi-scale';
  mode: 'power2' | 'log10';
  input: number;
  exactResult: number;
  mentalApprox: number;
  summaryText: string;
  markers: FermiScaleStep[];
}

/* ---- Nuevos 10 contratos v3 (Probabilidad, Estadística, Cálculo y Geometría) ---- */

export interface BayesGridData {
  kind: 'bayes-grid';
  population: number;
  prevalencePct: number;
  sensitivityPct: number;
  specificityPct: number;
  truePositives: number;
  falsePositives: number;
  falseNegatives: number;
  trueNegatives: number;
  posteriorPct: number;
}

export interface CombinatoricsPascalData {
  kind: 'combinatorics-pascal';
  n: number;
  k: number;
  mode: 'combinations' | 'permutations';
  result: number;
  pascalRows: number[][];
  formulaText: string;
}

export interface ExpectedValueOutcome {
  label: string;
  value: number;
  probPct: number;
}

export interface ExpectedValueData {
  kind: 'expected-value';
  outcomes: ExpectedValueOutcome[];
  expectedValue: number;
  variance: number;
  stdDev: number;
}

export interface NormalCurveData {
  kind: 'normal-curve';
  mean: number;
  stdDev: number;
  targetX: number;
  zScore: number;
  approxPercentile: number;
  medianExample: number;
  outlierMeanExample: number;
  band68: [number, number];
  band95: [number, number];
}

export interface DerivativeSlopeData {
  kind: 'derivative-slope';
  coeffA: number;
  coeffB: number;
  coeffC: number;
  x0: number;
  y0: number;
  slope: number;
  formulaFx: string;
  formulaDeriv: string;
  samplePoints: Array<{ x: number; y: number }>;
}

export interface IntegralRiemannData {
  kind: 'integral-riemann';
  coeffA: number;
  coeffB: number;
  xStart: number;
  xEnd: number;
  slices: number;
  riemannSum: number;
  exactArea: number;
  rects: Array<{ x: number; w: number; h: number }>;
  curvePoints: Array<{ x: number; y: number }>;
}

export interface PythagorasVectorData {
  kind: 'pythagoras-vector';
  ux: number;
  uy: number;
  vx: number;
  vy: number;
  normU: number;
  normV: number;
  dotProduct: number;
  angleDeg: number;
  sumX: number;
  sumY: number;
}

export interface QuadraticSquareData {
  kind: 'quadratic-square';
  b: number;
  c: number;
  halfB: number;
  halfBSquared: number;
  rhsAfterComplete: number;
  discriminant: number;
  root1: number | null;
  root2: number | null;
  hasRealRoots: boolean;
}

export interface MatrixTransformData {
  kind: 'matrix-transform';
  a: number;
  b: number;
  c: number;
  d: number;
  determinant: number;
  isFlipped: boolean;
  iHat: [number, number];
  jHat: [number, number];
}

export interface UnitCircleTrigData {
  kind: 'unit-circle-trig';
  angleDeg: number;
  radiansText: string;
  cosVal: number;
  sinVal: number;
  tanVal: number | null;
  quadrant: 1 | 2 | 3 | 4;
}

export type VisualPayload =
  | PlaceValueMergeData
  | CompensationMagnetData
  | ChainPairsData
  | NumberLineJumpData
  | VedicComplementData
  | AreaModelData
  | JapaneseLinesData
  | HalvingDoublingData
  | CrosswiseVedicData
  | DiffSquaresData
  | NearBaseCrossData
  | TrachtenbergNeighborData
  | ChunkingDivisionData
  | RatioScaleData
  | ModWheelData
  | FractionButterflyData
  | PercentageGridData
  | CompoundBarData
  | SquareRootGeoData
  | CubeRootGeoData
  | EquationBalanceData
  | GaussStaircaseData
  | DoomsdayWheelData
  | FermiScaleData
  | BayesGridData
  | CombinatoricsPascalData
  | ExpectedValueData
  | NormalCurveData
  | DerivativeSlopeData
  | IntegralRiemannData
  | PythagorasVectorData
  | QuadraticSquareData
  | MatrixTransformData
  | UnitCircleTrigData;

/* ============================================================================
 * Definiciones del motor matemático
 * ========================================================================== */

export interface TraceStep {
  index: number;
  title: string;
  narration: string;
  expression: string;
  runningValue?: number | string;
  highlightKey?: string;
  visualData: Record<string, unknown>;
}

export interface SchoolComparison {
  schoolTitle: string;
  schoolSteps: string[];
  schoolCognitiveLoad: string;
  numeraAdvantage: string;
  mentalStepsSaved: string;
}

export interface MethodTrace {
  methodId: MethodId;
  visualizer: VisualizerKind;
  inputs: MethodInputs;
  problemText: string;
  answer: number;
  formattedAnswer: string;
  exactNote?: string;
  steps: TraceStep[];
  visual: VisualPayload;
  visualSummary: Record<string, unknown>;
}

export interface MathMethodDefinition {
  id: MethodId;
  pillar: PillarId;
  name: string;
  shortName: string;
  tagline: string;
  difficulty: Difficulty;
  everydayScore: 1 | 2 | 3 | 4 | 5;
  visualizer: VisualizerKind;
  inputSpecs: MethodInputSpec[];
  presets: Array<{ label: string; inputs: MethodInputs }>;
  whenToUse: string[];
  mentalTrigger: string;
  formulaCard?: string;
  proTips?: string[];
  schoolComparison: SchoolComparison;
  solve: (inputs: MethodInputs) => MethodTrace;
  generateProblem: (difficulty: Difficulty) => {
    inputs: MethodInputs;
    prompt: string;
    answer: number;
  };
}

export interface PillarInfo {
  id: PillarId;
  title: string;
  subtitle: string;
  color: string;
  icon: string;
  description: string;
}

export interface StrategyRecommendation {
  problemText: string;
  inputs: MethodInputs;
  operation:
    | '+'
    | '-'
    | '×'
    | '÷'
    | '%'
    | '²'
    | '∛'
    | 'frac'
    | 'eq'
    | 'series'
    | 'date'
    | 'mod'
    | 'log'
    | 'prob'
    | 'calc'
    | 'geo'
    | 'matrix'
    | 'trig';
  bestMethodId: MethodId;
  candidateMethodIds: MethodId[];
  reason: string;
  answer: number;
}

/* ============================================================================
 * Diagnóstico inteligente, construcción guiada y juegos
 * ========================================================================== */

export interface ErrorDiagnosis {
  code: string;
  headline: string;
  explanation: string;
  tip: string;
}

export interface StepCheckpoint {
  stepIndex: number;
  question: string;
  expectedValue: number;
  tolerance: number;
  hint: string;
  options?: number[];
}

export type GameId = 'flash-mental' | 'estimation-radar' | 'strategy-match' | 'quick-compare';

export interface GameScoreEntry {
  bestScore: number;
  bestStreak: number;
  gamesPlayed: number;
}

export type GameHighScores = Record<GameId, GameScoreEntry>;

export interface EstimationRound {
  id: string;
  prompt: string;
  expression: string;
  exactAnswer: number;
  minSlider: number;
  maxSlider: number;
  step: number;
  unit?: string;
  mentalTrick: string;
  methodId: MethodId;
}

export interface MatchPairItem {
  pairId: string;
  expression: string;
  strategyLabel: string;
  equivalent: string;
  methodId: MethodId;
}

export interface CompareDuelRound {
  id: string;
  leftExpr: string;
  rightExpr: string;
  leftValue: number;
  rightValue: number;
  correctRelation: '<' | '=' | '>';
  shortcutExplanation: string;
  methodId: MethodId;
}

/* ============================================================================
 * Generador infinito procedural
 * ========================================================================== */

export interface InfiniteDrillConfig {
  pillarIds: PillarId[];
  methodIds: MethodId[];
  difficulty: Difficulty | 'mixed';
  allowDecimals: boolean;
}

export interface GeneratedDrillProblem {
  id: string;
  methodId: MethodId;
  pillarId: PillarId;
  inputs: MethodInputs;
  prompt: string;
  answer: number;
  formattedAnswer: string;
  tolerance: number;
  unit?: string;
  answerHint?: string;
}

/* ============================================================================
 * Tipos de progreso, logros y analítica
 * ========================================================================== */

export interface MethodProgress {
  methodId: MethodId;
  attempts: number;
  correct: number;
  mastery: number;
  bestTimeMs: number | null;
  avgTimeMs: number | null;
  lastPracticedAt: string | null;
  nextReviewAt: string | null;
  streak: number;
}

export interface PracticeSessionRecord {
  id: string;
  mode: 'guided' | 'strategy' | 'sprint' | 'everyday' | 'daily' | 'infinite' | 'game' | 'adaptive';
  methodId?: MethodId;
  date: string;
  totalQuestions: number;
  correctAnswers: number;
  avgTimeMs: number;
  xpEarned: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  color: string;
  unlockedAt?: string;
}

export interface ProgressState {
  xp: number;
  eloRating: number;
  streakDays: number;
  lastActiveDate: string | null;
  theme: 'dark' | 'light';
  methodProgress: Record<MethodId, MethodProgress>;
  sessions: PracticeSessionRecord[];
  unlockedAchievementIds: string[];
  dailyChallengeCompletedDate: string | null;
  labMethodsVisited: MethodId[];
  everydayChallengesCompleted: number;
  gameHighScores: GameHighScores;
}
