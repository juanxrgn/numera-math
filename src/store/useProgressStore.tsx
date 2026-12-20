import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  Achievement,
  Difficulty,
  GameHighScores,
  GameId,
  MethodId,
  MethodProgress,
  PillarId,
  PracticeSessionRecord,
  ProgressState,
} from '../types/math';
import { computeEloDelta, eloToDifficulty } from '../engine';

const STORAGE_KEY = 'numera_progress_v1';
const THEME_PREF_KEY = 'numera_theme_v2';
const DEFAULT_ELO = 1000;
const MIN_ELO = 400;
const MAX_ELO = 2600;

export const ALL_GAME_IDS: readonly GameId[] = [
  'flash-mental',
  'estimation-radar',
  'strategy-match',
  'quick-compare',
] as const;

export const ALL_METHOD_IDS: readonly MethodId[] = [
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
  'alg-quadratic-visual',
  'adv-doomsday-calendar',
  'adv-fermi-log',
  'geo-pythagoras-vectors',
  'applied-trigonometry',
  'prob-bayes-visual',
  'prob-combinatorics',
  'prob-expected-value',
  'stat-distributions',
  'calc-derivative-slope',
  'calc-integral-area',
  'calc-matrices-2d',
] as const;

const PILLAR_METHOD_MAP: Record<PillarId, MethodId[]> = {
  addition: ['add-left-to-right', 'add-compensation', 'add-chain-grouping'],
  subtraction: ['sub-shopkeeper', 'sub-vedic-9-10', 'sub-constant-diff'],
  multiplication: [
    'mul-area-model',
    'mul-japanese-lines',
    'mul-halving-doubling',
    'mul-vedic-crosswise',
    'mul-diff-squares',
    'mul-near-base',
    'mul-trachtenberg',
  ],
  division: ['div-chunking', 'div-scaling', 'div-casting-nines'],
  percentages: ['frac-visual-butterfly', 'pct-flip-chunks', 'pct-compound-change'],
  powers: ['adv-squares-roots', 'adv-cube-root'],
  algebra: ['alg-balance-equations', 'alg-gauss-series', 'alg-quadratic-visual'],
  applied: [
    'adv-doomsday-calendar',
    'adv-fermi-log',
    'geo-pythagoras-vectors',
    'applied-trigonometry',
  ],
  probability: [
    'prob-bayes-visual',
    'prob-combinatorics',
    'prob-expected-value',
    'stat-distributions',
  ],
  calculus: ['calc-derivative-slope', 'calc-integral-area', 'calc-matrices-2d'],
};

export const ACHIEVEMENTS: Achievement[] = [
  {
    id: 'first-step',
    title: 'Primer Paso',
    description: 'Completa tu primera respuesta correcta en Numera.',
    icon: 'Award',
    color: '#0071e3',
  },
  {
    id: 'lab-explorer',
    title: 'Explorador Visual',
    description: 'Visita y experimenta con 8 métodos distintos en el Laboratorio.',
    icon: 'Compass',
    color: '#4f46e5',
  },
  {
    id: 'light-speed',
    title: 'Reflejo Rápido',
    description: 'Responde correctamente una operación en menos de 4 segundos.',
    icon: 'Zap',
    color: '#b45309',
  },
  {
    id: 'master-addition',
    title: 'Dominio de Sumas',
    description: 'Alcanza al menos 75% de maestría media en el pilar de Sumas.',
    icon: 'Plus',
    color: '#0f766e',
  },
  {
    id: 'master-subtraction',
    title: 'Dominio de Restas',
    description: 'Alcanza al menos 75% de maestría media en el pilar de Restas.',
    icon: 'Minus',
    color: '#0071e3',
  },
  {
    id: 'master-multiplication',
    title: 'Dominio de Multiplicación',
    description: 'Alcanza al menos 75% de maestría media en Multiplicación.',
    icon: 'X',
    color: '#b45309',
  },
  {
    id: 'master-division',
    title: 'Dominio de División',
    description: 'Alcanza al menos 75% de maestría media en División.',
    icon: 'Divide',
    color: '#4f46e5',
  },
  {
    id: 'percentage-king',
    title: 'Porcentajes y Fracciones',
    description: 'Alcanza al menos 75% de maestría media en Fracciones y Porcentajes.',
    icon: 'Percent',
    color: '#0f766e',
  },
  {
    id: 'powers-master',
    title: 'Potencias y Raíces',
    description: 'Alcanza al menos 75% de maestría media en Potencias y Raíces.',
    icon: 'Sigma',
    color: '#be123c',
  },
  {
    id: 'algebra-architect',
    title: 'Álgebra y Series',
    description: 'Alcanza al menos 75% de maestría media en Álgebra y Series.',
    icon: 'Trophy',
    color: '#4f46e5',
  },
  {
    id: 'applied-navigator',
    title: 'Calendario y Escala',
    description: 'Alcanza al menos 75% de maestría media en Métodos Aplicados.',
    icon: 'ShoppingBag',
    color: '#0f766e',
  },
  {
    id: 'infinite-flow',
    title: 'Flujo Infinito',
    description: 'Completa una tanda en el Generador Infinito con al menos 5 aciertos.',
    icon: 'Zap',
    color: '#0071e3',
  },
  {
    id: 'streak-3',
    title: 'Constancia de 3 Días',
    description: 'Mantén tu práctica activa durante 3 días consecutivos.',
    icon: 'Flame',
    color: '#b45309',
  },
  {
    id: 'born-strategist',
    title: 'Criterio Estratégico',
    description: 'Completa una ronda de Estrategia con al menos 80% de precisión.',
    icon: 'Brain',
    color: '#4f46e5',
  },
  {
    id: 'probability-master',
    title: 'Mente Probabilística',
    description: 'Alcanza al menos 75% de maestría media en Probabilidad y Estadística.',
    icon: 'BarChart3',
    color: '#0f766e',
  },
  {
    id: 'calculus-master',
    title: 'Visión de Cálculo',
    description: 'Alcanza al menos 75% de maestría media en Cálculo y Matrices.',
    icon: 'TrendingUp',
    color: '#4f46e5',
  },
  {
    id: 'games-champion',
    title: 'Campeón de Arena',
    description: 'Juega al menos 3 partidas en la sección de Juegos o supera 150 puntos en un minijuego.',
    icon: 'Gamepad2',
    color: '#b45309',
  },
];

interface LevelThreshold {
  level: number;
  title: string;
  minXp: number;
}

const LEVEL_THRESHOLDS: LevelThreshold[] = [
  { level: 1, title: 'Aprendiz Curioso', minXp: 0 },
  { level: 2, title: 'Calculista Ágil', minXp: 150 },
  { level: 3, title: 'Alquimista Numérico', minXp: 400 },
  { level: 4, title: 'Estratega Mental', minXp: 800 },
  { level: 5, title: 'Maestro Geométrico', minXp: 1400 },
  { level: 6, title: 'Arquitecto de Numera', minXp: 2300 },
];

export function getLevelInfo(xp: number): {
  level: number;
  title: string;
  currentLevelXp: number;
  nextLevelXp: number;
  progressPct: number;
} {
  const safeXp = Math.max(0, Math.floor(xp));
  let current = LEVEL_THRESHOLDS[0];
  let next: LevelThreshold | null = LEVEL_THRESHOLDS[1];

  for (let i = 0; i < LEVEL_THRESHOLDS.length; i += 1) {
    if (safeXp >= LEVEL_THRESHOLDS[i].minXp) {
      current = LEVEL_THRESHOLDS[i];
      next = LEVEL_THRESHOLDS[i + 1] ?? null;
    } else {
      break;
    }
  }

  if (!next) {
    return {
      level: current.level,
      title: current.title,
      currentLevelXp: safeXp - current.minXp,
      nextLevelXp: 1000,
      progressPct: 100,
    };
  }

  const span = Math.max(1, next.minXp - current.minXp);
  const currentLevelXp = safeXp - current.minXp;
  const progressPct = Math.min(100, Math.max(0, Math.round((currentLevelXp / span) * 100)));

  return {
    level: current.level,
    title: current.title,
    currentLevelXp,
    nextLevelXp: span,
    progressPct,
  };
}

function getTodayKey(): string {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getDateOffsetIso(daysFromNow: number): string {
  const d = new Date();
  d.setHours(9, 0, 0, 0);
  d.setDate(d.getDate() + daysFromNow);
  return d.toISOString();
}

function createEmptyMethodProgress(methodId: MethodId): MethodProgress {
  return {
    methodId,
    attempts: 0,
    correct: 0,
    mastery: 0,
    bestTimeMs: null,
    avgTimeMs: null,
    lastPracticedAt: null,
    nextReviewAt: null,
    streak: 0,
  };
}

function createDefaultMethodProgressMap(): Record<MethodId, MethodProgress> {
  const map = {} as Record<MethodId, MethodProgress>;
  for (const id of ALL_METHOD_IDS) {
    map[id] = createEmptyMethodProgress(id);
  }
  return map;
}

function readStoredThemePreference(): 'light' | 'dark' | null {
  if (typeof window === 'undefined') return null;
  try {
    const saved = window.localStorage.getItem(THEME_PREF_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage failures
  }
  return null;
}

function saveThemePreference(theme: 'light' | 'dark'): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_PREF_KEY, theme);
  } catch {
    // Ignore storage failures
  }
}

function createDefaultGameHighScores(): GameHighScores {
  return {
    'flash-mental': { bestScore: 0, bestStreak: 0, gamesPlayed: 0 },
    'estimation-radar': { bestScore: 0, bestStreak: 0, gamesPlayed: 0 },
    'strategy-match': { bestScore: 0, bestStreak: 0, gamesPlayed: 0 },
    'quick-compare': { bestScore: 0, bestStreak: 0, gamesPlayed: 0 },
  };
}

function createDefaultState(): ProgressState {
  return {
    xp: 0,
    eloRating: DEFAULT_ELO,
    streakDays: 0,
    lastActiveDate: null,
    theme: 'light',
    methodProgress: createDefaultMethodProgressMap(),
    sessions: [],
    unlockedAchievementIds: [],
    dailyChallengeCompletedDate: null,
    labMethodsVisited: [],
    everydayChallengesCompleted: 0,
    gameHighScores: createDefaultGameHighScores(),
  };
}

function sanitizeState(raw: unknown, useExplicitThemePref = false): ProgressState {
  const fallback = createDefaultState();
  if (!raw || typeof raw !== 'object') return fallback;

  const obj = raw as Record<string, unknown>;
  const methodProgress = createDefaultMethodProgressMap();

  if (obj.methodProgress && typeof obj.methodProgress === 'object') {
    const rawMap = obj.methodProgress as Record<string, unknown>;
    for (const id of ALL_METHOD_IDS) {
      const candidate = rawMap[id];
      if (candidate && typeof candidate === 'object') {
        const c = candidate as Partial<MethodProgress>;
        methodProgress[id] = {
          methodId: id,
          attempts: typeof c.attempts === 'number' && Number.isFinite(c.attempts) ? Math.max(0, Math.floor(c.attempts)) : 0,
          correct: typeof c.correct === 'number' && Number.isFinite(c.correct) ? Math.max(0, Math.floor(c.correct)) : 0,
          mastery:
            typeof c.mastery === 'number' && Number.isFinite(c.mastery)
              ? Math.min(100, Math.max(0, Math.round(c.mastery)))
              : 0,
          bestTimeMs:
            typeof c.bestTimeMs === 'number' && Number.isFinite(c.bestTimeMs)
              ? Math.max(0, Math.round(c.bestTimeMs))
              : null,
          avgTimeMs:
            typeof c.avgTimeMs === 'number' && Number.isFinite(c.avgTimeMs)
              ? Math.max(0, Math.round(c.avgTimeMs))
              : null,
          lastPracticedAt: typeof c.lastPracticedAt === 'string' ? c.lastPracticedAt : null,
          nextReviewAt: typeof c.nextReviewAt === 'string' ? c.nextReviewAt : null,
          streak: typeof c.streak === 'number' && Number.isFinite(c.streak) ? Math.max(0, Math.floor(c.streak)) : 0,
        };
      }
    }
  }

  const validMethodSet = new Set<string>(ALL_METHOD_IDS);
  const validAchievementSet = new Set<string>(ACHIEVEMENTS.map((a) => a.id));

  const sessions: PracticeSessionRecord[] = Array.isArray(obj.sessions)
    ? obj.sessions
        .filter((s): s is PracticeSessionRecord => Boolean(s && typeof s === 'object' && typeof (s as { id?: unknown }).id === 'string'))
        .slice(0, 120)
    : [];

  const labMethodsVisited: MethodId[] = Array.isArray(obj.labMethodsVisited)
    ? Array.from(new Set(obj.labMethodsVisited.filter((id): id is MethodId => validMethodSet.has(String(id)))))
    : [];

  const unlockedAchievementIds: string[] = Array.isArray(obj.unlockedAchievementIds)
    ? Array.from(
        new Set(
          obj.unlockedAchievementIds.filter((id): id is string => typeof id === 'string' && validAchievementSet.has(id))
        )
      )
    : [];

  let resolvedTheme: 'light' | 'dark' = 'light';
  if (useExplicitThemePref) {
    const explicitPref = readStoredThemePreference();
    resolvedTheme = explicitPref ?? 'light';
  } else if (obj.theme === 'dark' || obj.theme === 'light') {
    resolvedTheme = obj.theme;
  }

  const gameHighScores = createDefaultGameHighScores();
  if (obj.gameHighScores && typeof obj.gameHighScores === 'object') {
    const rawGames = obj.gameHighScores as Record<string, unknown>;
    for (const gameId of ALL_GAME_IDS) {
      const candidate = rawGames[gameId];
      if (candidate && typeof candidate === 'object') {
        const entry = candidate as Partial<GameHighScores[GameId]>;
        gameHighScores[gameId] = {
          bestScore:
            typeof entry.bestScore === 'number' && Number.isFinite(entry.bestScore)
              ? Math.max(0, Math.round(entry.bestScore))
              : 0,
          bestStreak:
            typeof entry.bestStreak === 'number' && Number.isFinite(entry.bestStreak)
              ? Math.max(0, Math.floor(entry.bestStreak))
              : 0,
          gamesPlayed:
            typeof entry.gamesPlayed === 'number' && Number.isFinite(entry.gamesPlayed)
              ? Math.max(0, Math.floor(entry.gamesPlayed))
              : 0,
        };
      }
    }
  }

  const eloRating =
    typeof obj.eloRating === 'number' && Number.isFinite(obj.eloRating)
      ? Math.min(MAX_ELO, Math.max(MIN_ELO, Math.round(obj.eloRating)))
      : DEFAULT_ELO;

  return {
    xp: typeof obj.xp === 'number' && Number.isFinite(obj.xp) ? Math.max(0, Math.floor(obj.xp)) : 0,
    eloRating,
    streakDays:
      typeof obj.streakDays === 'number' && Number.isFinite(obj.streakDays)
        ? Math.max(0, Math.floor(obj.streakDays))
        : 0,
    lastActiveDate: typeof obj.lastActiveDate === 'string' ? obj.lastActiveDate : null,
    theme: resolvedTheme,
    methodProgress,
    sessions,
    unlockedAchievementIds,
    dailyChallengeCompletedDate:
      typeof obj.dailyChallengeCompletedDate === 'string' ? obj.dailyChallengeCompletedDate : null,
    labMethodsVisited,
    everydayChallengesCompleted:
      typeof obj.everydayChallengesCompleted === 'number' && Number.isFinite(obj.everydayChallengesCompleted)
        ? Math.max(0, Math.floor(obj.everydayChallengesCompleted))
        : 0,
    gameHighScores,
  };
}

function loadStateFromStorage(): ProgressState {
  if (typeof window === 'undefined') return createDefaultState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = createDefaultState();
      const explicitPref = readStoredThemePreference();
      if (explicitPref) fresh.theme = explicitPref;
      return fresh;
    }
    const parsed = JSON.parse(raw) as unknown;
    return sanitizeState(parsed, true);
  } catch {
    return createDefaultState();
  }
}

function computeNextStreak(lastActiveDate: string | null, currentStreak: number): { streakDays: number; lastActiveDate: string } {
  const today = getTodayKey();
  if (lastActiveDate === today) {
    return { streakDays: Math.max(1, currentStreak), lastActiveDate: today };
  }
  if (!lastActiveDate) {
    return { streakDays: 1, lastActiveDate: today };
  }

  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(
    yesterday.getDate()
  ).padStart(2, '0')}`;

  if (lastActiveDate === yKey) {
    return { streakDays: currentStreak + 1, lastActiveDate: today };
  }

  return { streakDays: 1, lastActiveDate: today };
}

function getSpacedRepetitionDays(streak: number): number {
  if (streak <= 1) return 1;
  if (streak === 2) return 3;
  if (streak === 3) return 7;
  if (streak === 4) return 14;
  return 30;
}

function averagePillarMastery(state: ProgressState, pillar: PillarId): number {
  const ids = PILLAR_METHOD_MAP[pillar];
  if (!ids || ids.length === 0) return 0;
  const sum = ids.reduce((acc, id) => acc + (state.methodProgress[id]?.mastery ?? 0), 0);
  return Math.round(sum / ids.length);
}

function evaluateNewAchievements(state: ProgressState, lastFastCorrectMs?: number): string[] {
  const unlocked = new Set(state.unlockedAchievementIds);
  const newlyUnlocked: string[] = [];

  const check = (id: string, condition: boolean) => {
    if (condition && !unlocked.has(id)) {
      unlocked.add(id);
      newlyUnlocked.push(id);
    }
  };

  const totalCorrect = ALL_METHOD_IDS.reduce((acc, id) => acc + (state.methodProgress[id]?.correct ?? 0), 0);
  const hasAnyFastCorrect =
    (typeof lastFastCorrectMs === 'number' && lastFastCorrectMs > 0 && lastFastCorrectMs < 4000) ||
    ALL_METHOD_IDS.some((id) => {
      const best = state.methodProgress[id]?.bestTimeMs;
      return best !== null && best < 4000;
    });

  const hasStrategyMasterySession = state.sessions.some(
    (s) => s.mode === 'strategy' && s.totalQuestions >= 4 && s.correctAnswers / s.totalQuestions >= 0.8
  );
  const hasInfiniteFlowSession = state.sessions.some(
    (s) => s.mode === 'infinite' && s.correctAnswers >= 5
  );

  const totalGamesPlayed = ALL_GAME_IDS.reduce(
    (acc, id) => acc + (state.gameHighScores[id]?.gamesPlayed ?? 0),
    0
  );
  const hasHighGameScore = ALL_GAME_IDS.some(
    (id) => (state.gameHighScores[id]?.bestScore ?? 0) >= 150
  );

  check('first-step', totalCorrect >= 1);
  check('lab-explorer', state.labMethodsVisited.length >= 8);
  check('light-speed', hasAnyFastCorrect);
  check('master-addition', averagePillarMastery(state, 'addition') >= 75);
  check('master-subtraction', averagePillarMastery(state, 'subtraction') >= 75);
  check('master-multiplication', averagePillarMastery(state, 'multiplication') >= 75);
  check('master-division', averagePillarMastery(state, 'division') >= 75);
  check('percentage-king', averagePillarMastery(state, 'percentages') >= 75);
  check('powers-master', averagePillarMastery(state, 'powers') >= 75);
  check('algebra-architect', averagePillarMastery(state, 'algebra') >= 75);
  check('applied-navigator', averagePillarMastery(state, 'applied') >= 75);
  check('probability-master', averagePillarMastery(state, 'probability') >= 75);
  check('calculus-master', averagePillarMastery(state, 'calculus') >= 75);
  check('games-champion', totalGamesPlayed >= 3 || hasHighGameScore);
  check('infinite-flow', hasInfiniteFlowSession);
  check('streak-3', state.streakDays >= 3);
  check('born-strategist', hasStrategyMasterySession);

  return newlyUnlocked;
}

interface RecordAnswerParams {
  methodId: MethodId;
  correct: boolean;
  timeMs: number;
  mode: 'guided' | 'strategy' | 'sprint' | 'daily' | 'infinite' | 'game' | 'adaptive';
  difficulty?: Difficulty;
  xpBonus?: number;
}

interface RecordGameResultParams {
  gameId: GameId;
  score: number;
  streak: number;
  xpEarned: number;
  questions?: number;
  correct?: number;
  avgTimeMs?: number;
}

interface ProgressContextValue {
  state: ProgressState;
  globalMastery: number;
  lastEloDelta: number | null;
  levelInfo: ReturnType<typeof getLevelInfo>;
  pendingAchievement: Achievement | null;
  dismissAchievement: () => void;
  toggleTheme: () => void;
  markLabVisited: (methodId: MethodId) => void;
  recordAnswer: (params: RecordAnswerParams) => { eloDelta: number };
  recordSession: (record: Omit<PracticeSessionRecord, 'id' | 'date'>) => void;
  recordGameResult: (params: RecordGameResultParams) => void;
  completeDailyChallenge: (correct: boolean) => void;
  completeEverydayChallenge: (xp?: number) => void;
  getWeakMethods: (limit?: number) => MethodProgress[];
  exportProgressJson: () => string;
  importProgressJson: (json: string) => boolean;
  resetProgress: () => void;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<ProgressState>(() => loadStateFromStorage());
  const [achievementQueue, setAchievementQueue] = useState<Achievement[]>([]);
  const [lastEloDelta, setLastEloDelta] = useState<number | null>(null);
  const lastFastTimeRef = useRef<number | undefined>(undefined);
  const eloRef = useRef<number>(state.eloRating);

  useEffect(() => {
    eloRef.current = state.eloRating;
  }, [state.eloRating]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', state.theme);
    }
  }, [state.theme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota / private browsing errors gracefully
    }
  }, [state]);

  const enqueueAchievements = useCallback((ids: string[]) => {
    if (ids.length === 0) return;
    const found = ids
      .map((id) => ACHIEVEMENTS.find((a) => a.id === id))
      .filter((a): a is Achievement => Boolean(a))
      .map((a) => ({ ...a, unlockedAt: new Date().toISOString() }));
    if (found.length > 0) {
      setAchievementQueue((prev) => [...prev, ...found]);
    }
  }, []);

  const updateWithAchievements = useCallback(
    (updater: (prev: ProgressState) => ProgressState, fastCorrectMs?: number) => {
      if (typeof fastCorrectMs === 'number') {
        lastFastTimeRef.current = fastCorrectMs;
      }
      setState((prev) => {
        const next = updater(prev);
        const newlyUnlocked = evaluateNewAchievements(next, lastFastTimeRef.current);
        lastFastTimeRef.current = undefined;
        if (newlyUnlocked.length > 0) {
          queueMicrotask(() => enqueueAchievements(newlyUnlocked));
          return {
            ...next,
            unlockedAchievementIds: [...next.unlockedAchievementIds, ...newlyUnlocked],
          };
        }
        return next;
      });
    },
    [enqueueAchievements]
  );

  const dismissAchievement = useCallback(() => {
    setAchievementQueue((prev) => prev.slice(1));
  }, []);

  const toggleTheme = useCallback(() => {
    setState((prev) => {
      const nextTheme: 'light' | 'dark' = prev.theme === 'dark' ? 'light' : 'dark';
      saveThemePreference(nextTheme);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', nextTheme);
      }
      return { ...prev, theme: nextTheme };
    });
  }, []);

  const markLabVisited = useCallback(
    (methodId: MethodId) => {
      updateWithAchievements((prev) => {
        if (prev.labMethodsVisited.includes(methodId)) return prev;
        const streakUpdate = computeNextStreak(prev.lastActiveDate, prev.streakDays);
        return {
          ...prev,
          xp: prev.xp + 10,
          streakDays: streakUpdate.streakDays,
          lastActiveDate: streakUpdate.lastActiveDate,
          labMethodsVisited: [...prev.labMethodsVisited, methodId],
        };
      });
    },
    [updateWithAchievements]
  );

  const recordAnswer = useCallback(
    ({ methodId, correct, timeMs, mode, difficulty, xpBonus = 0 }: RecordAnswerParams): { eloDelta: number } => {
      const safeTimeMs = Math.max(150, Math.round(timeMs));
      const baseElo = eloRef.current;
      const resolvedDifficulty: Difficulty = difficulty ?? eloToDifficulty(baseElo);
      const eloDelta = computeEloDelta({
        elo: baseElo,
        difficulty: resolvedDifficulty,
        correct,
        timeMs: safeTimeMs,
      });
      const clampedNextElo = Math.min(MAX_ELO, Math.max(MIN_ELO, baseElo + eloDelta));
      eloRef.current = clampedNextElo;
      setLastEloDelta(eloDelta);

      updateWithAchievements(
        (prev) => {
          const current = prev.methodProgress[methodId] ?? createEmptyMethodProgress(methodId);
          const attempts = current.attempts + 1;
          const totalCorrect = current.correct + (correct ? 1 : 0);
          const streak = correct ? current.streak + 1 : 0;

          const avgTimeMs =
            current.avgTimeMs === null
              ? safeTimeMs
              : Math.round((current.avgTimeMs * current.attempts + safeTimeMs) / attempts);

          const bestTimeMs = correct
            ? current.bestTimeMs === null
              ? safeTimeMs
              : Math.min(current.bestTimeMs, safeTimeMs)
            : current.bestTimeMs;

          let mastery = current.mastery;
          if (correct) {
            const speedBonus = safeTimeMs < 5000 ? 4 : safeTimeMs < 9000 ? 2 : 0;
            const modeGain =
              mode === 'sprint' || mode === 'game'
                ? 10
                : mode === 'daily'
                ? 16
                : mode === 'strategy'
                ? 12
                : mode === 'infinite' || mode === 'adaptive'
                ? 13
                : 14;
            mastery = Math.min(100, current.mastery + modeGain + speedBonus + Math.min(6, streak));
          } else {
            mastery = Math.max(0, current.mastery - 8);
          }

          const nextReviewAt = correct
            ? getDateOffsetIso(getSpacedRepetitionDays(streak))
            : getDateOffsetIso(0);

          const baseXp = correct
            ? (mode === 'daily'
                ? 35
                : mode === 'sprint' || mode === 'game'
                ? 14
                : mode === 'strategy'
                ? 18
                : mode === 'infinite' || mode === 'adaptive'
                ? 16
                : 15) +
              (safeTimeMs < 4000 ? 5 : 0) +
              xpBonus
            : 3;

          const prevElo = prev.eloRating ?? DEFAULT_ELO;
          const nextElo = Math.min(MAX_ELO, Math.max(MIN_ELO, prevElo + eloDelta));
          const streakUpdate = computeNextStreak(prev.lastActiveDate, prev.streakDays);

          return {
            ...prev,
            xp: prev.xp + baseXp,
            eloRating: nextElo,
            streakDays: streakUpdate.streakDays,
            lastActiveDate: streakUpdate.lastActiveDate,
            methodProgress: {
              ...prev.methodProgress,
              [methodId]: {
                methodId,
                attempts,
                correct: totalCorrect,
                mastery,
                bestTimeMs,
                avgTimeMs,
                lastPracticedAt: new Date().toISOString(),
                nextReviewAt,
                streak,
              },
            },
          };
        },
        correct ? safeTimeMs : undefined
      );

      return { eloDelta };
    },
    [updateWithAchievements]
  );

  const recordGameResult = useCallback(
    ({ gameId, score, streak, xpEarned, questions = 0, correct = 0, avgTimeMs = 0 }: RecordGameResultParams) => {
      updateWithAchievements((prev) => {
        const streakUpdate = computeNextStreak(prev.lastActiveDate, prev.streakDays);
        const safeScore = Math.max(0, Math.round(score));
        const safeStreak = Math.max(0, Math.floor(streak));
        const safeXp = Math.max(0, Math.round(xpEarned));
        const existing = prev.gameHighScores?.[gameId] ?? { bestScore: 0, bestStreak: 0, gamesPlayed: 0 };

        const updatedGameScores: GameHighScores = {
          ...createDefaultGameHighScores(),
          ...prev.gameHighScores,
          [gameId]: {
            bestScore: Math.max(existing.bestScore, safeScore),
            bestStreak: Math.max(existing.bestStreak, safeStreak),
            gamesPlayed: existing.gamesPlayed + 1,
          },
        };

        const sessionRecord: PracticeSessionRecord | null =
          questions > 0
            ? {
                id: `ses_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
                mode: 'game',
                date: new Date().toISOString(),
                totalQuestions: Math.max(1, Math.round(questions)),
                correctAnswers: Math.max(0, Math.round(correct)),
                avgTimeMs: Math.max(0, Math.round(avgTimeMs)),
                xpEarned: safeXp,
              }
            : null;

        return {
          ...prev,
          xp: prev.xp + safeXp,
          streakDays: streakUpdate.streakDays,
          lastActiveDate: streakUpdate.lastActiveDate,
          gameHighScores: updatedGameScores,
          sessions: sessionRecord ? [sessionRecord, ...prev.sessions].slice(0, 120) : prev.sessions,
        };
      });
    },
    [updateWithAchievements]
  );

  const recordSession = useCallback(
    (record: Omit<PracticeSessionRecord, 'id' | 'date'>) => {
      updateWithAchievements((prev) => {
        const streakUpdate = computeNextStreak(prev.lastActiveDate, prev.streakDays);
        const session: PracticeSessionRecord = {
          ...record,
          id: `ses_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          date: new Date().toISOString(),
        };
        return {
          ...prev,
          xp: prev.xp + Math.max(0, Math.round(record.xpEarned)),
          streakDays: streakUpdate.streakDays,
          lastActiveDate: streakUpdate.lastActiveDate,
          sessions: [session, ...prev.sessions].slice(0, 120),
        };
      });
    },
    [updateWithAchievements]
  );

  const completeDailyChallenge = useCallback(
    (correct: boolean) => {
      const today = getTodayKey();
      updateWithAchievements((prev) => {
        const alreadyDone = prev.dailyChallengeCompletedDate === today;
        const streakUpdate = computeNextStreak(prev.lastActiveDate, prev.streakDays);
        return {
          ...prev,
          xp: prev.xp + (alreadyDone ? 0 : correct ? 60 : 15),
          streakDays: streakUpdate.streakDays,
          lastActiveDate: streakUpdate.lastActiveDate,
          dailyChallengeCompletedDate: today,
        };
      });
    },
    [updateWithAchievements]
  );

  const completeEverydayChallenge = useCallback(
    (xp = 30) => {
      updateWithAchievements((prev) => {
        const streakUpdate = computeNextStreak(prev.lastActiveDate, prev.streakDays);
        return {
          ...prev,
          xp: prev.xp + Math.max(0, Math.round(xp)),
          streakDays: streakUpdate.streakDays,
          lastActiveDate: streakUpdate.lastActiveDate,
          everydayChallengesCompleted: prev.everydayChallengesCompleted + 1,
        };
      });
    },
    [updateWithAchievements]
  );

  const getWeakMethods = useCallback(
    (limit = 4): MethodProgress[] => {
      const now = Date.now();
      const items = ALL_METHOD_IDS.map((id) => state.methodProgress[id]);
      return [...items]
        .sort((a, b) => {
          const aDue = a.nextReviewAt ? new Date(a.nextReviewAt).getTime() <= now : false;
          const bDue = b.nextReviewAt ? new Date(b.nextReviewAt).getTime() <= now : false;
          if (aDue !== bDue) return aDue ? -1 : 1;
          if (a.mastery !== b.mastery) return a.mastery - b.mastery;
          return a.attempts - b.attempts;
        })
        .slice(0, limit);
    },
    [state.methodProgress]
  );

  const exportProgressJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importProgressJson = useCallback((json: string): boolean => {
    try {
      const parsed = JSON.parse(json) as unknown;
      if (!parsed || typeof parsed !== 'object') return false;
      const sanitized = sanitizeState(parsed, false);
      saveThemePreference(sanitized.theme);
      eloRef.current = sanitized.eloRating;
      setLastEloDelta(null);
      setState(sanitized);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', sanitized.theme);
      }
      return true;
    } catch {
      return false;
    }
  }, []);

  const resetProgress = useCallback(() => {
    setAchievementQueue([]);
    setLastEloDelta(null);
    eloRef.current = DEFAULT_ELO;
    setState((prev) => {
      const fresh = createDefaultState();
      fresh.theme = prev.theme;
      return fresh;
    });
  }, []);

  const globalMastery = useMemo(() => {
    const sum = ALL_METHOD_IDS.reduce((acc, id) => acc + (state.methodProgress[id]?.mastery ?? 0), 0);
    return Math.round(sum / ALL_METHOD_IDS.length);
  }, [state.methodProgress]);

  const levelInfo = useMemo(() => getLevelInfo(state.xp), [state.xp]);

  const value = useMemo<ProgressContextValue>(
    () => ({
      state,
      globalMastery,
      lastEloDelta,
      levelInfo,
      pendingAchievement: achievementQueue[0] ?? null,
      dismissAchievement,
      toggleTheme,
      markLabVisited,
      recordAnswer,
      recordSession,
      recordGameResult,
      completeDailyChallenge,
      completeEverydayChallenge,
      getWeakMethods,
      exportProgressJson,
      importProgressJson,
      resetProgress,
    }),
    [
      state,
      globalMastery,
      lastEloDelta,
      levelInfo,
      achievementQueue,
      dismissAchievement,
      toggleTheme,
      markLabVisited,
      recordAnswer,
      recordSession,
      recordGameResult,
      completeDailyChallenge,
      completeEverydayChallenge,
      getWeakMethods,
      exportProgressJson,
      importProgressJson,
      resetProgress,
    ]
  );

  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
};

export function useProgressStore(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) {
    throw new Error('useProgressStore debe utilizarse dentro de un ProgressProvider.');
  }
  return ctx;
}
