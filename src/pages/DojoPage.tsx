import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Infinity as InfinityIcon,
  Lightbulb,
  Play,
  RotateCcw,
  SkipForward,
  Target,
  TrendingUp,
  Trophy,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  METHODS,
  PILLARS,
  diagnoseError,
  eloToDifficulty,
  generateInfiniteProblem,
  generateRandomInputsForMethod,
  generateStrategyChallenge,
  getMethodById,
  getPillarById,
} from '../engine';
import { VisualizerRenderer } from '../visualizers/VisualizerRenderer';
import type {
  Difficulty,
  ErrorDiagnosis,
  GeneratedDrillProblem,
  InfiniteDrillConfig,
  MethodId,
  MethodInputs,
  PillarId,
  StrategyRecommendation,
} from '../types/math';
import { useProgressStore } from '../store/useProgressStore';

interface DojoPageProps {
  initialMethodId?: MethodId | null;
  onOpenInLab: (methodId: MethodId) => void;
}

type DojoMode = 'infinite' | 'guided' | 'strategy' | 'sprint';

interface PracticeProblem {
  methodId: MethodId;
  inputs: MethodInputs;
  prompt: string;
  answer: number;
}

interface SprintMistake {
  prompt: string;
  userAnswer: string;
  correctAnswer: number;
  methodId: MethodId;
}

const SPRINT_DURATION_SEC = 60;
const SPRINT_BEST_KEY = 'numera_sprint_best_v1';

type InfiniteDifficultySetting = Difficulty | 'mixed' | 'adaptive';

const ALL_PILLAR_IDS: PillarId[] = [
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

function parseSmartAnswer(raw: string): number | null {
  const cleaned = raw.trim().replace(/\s+/g, '').replace(/%$/, '').replace(',', '.');
  if (!cleaned) return null;
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return null;
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

function createProblem(methodFilter: 'all' | MethodId, difficulty: Difficulty): PracticeProblem {
  const chosenMethod =
    methodFilter === 'all'
      ? METHODS[Math.floor(Math.random() * METHODS.length)]
      : getMethodById(methodFilter) ?? METHODS[0];
  try {
    const inputs = generateRandomInputsForMethod(chosenMethod.id, difficulty);
    const trace = chosenMethod.solve(inputs);
    return {
      methodId: chosenMethod.id,
      inputs,
      prompt: trace.problemText,
      answer: trace.answer,
    };
  } catch {
    const generated = chosenMethod.generateProblem(difficulty);
    return {
      methodId: chosenMethod.id,
      inputs: generated.inputs,
      prompt: generated.prompt,
      answer: generated.answer,
    };
  }
}

function loadSprintBest(): number {
  try {
    const raw = window.localStorage.getItem(SPRINT_BEST_KEY);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? Math.floor(num) : 0;
  } catch {
    return 0;
  }
}

function saveSprintBest(score: number): void {
  try {
    window.localStorage.setItem(SPRINT_BEST_KEY, String(score));
  } catch {
    // Ignore storage failures
  }
}

function generateFreshInfiniteProblem(
  config: InfiniteDrillConfig,
  recentPrompts: Set<string>
): GeneratedDrillProblem {
  let candidate = generateInfiniteProblem(config);
  for (let i = 0; i < 8; i += 1) {
    if (!recentPrompts.has(candidate.prompt)) break;
    candidate = generateInfiniteProblem(config);
  }
  return candidate;
}

export const DojoPage: React.FC<DojoPageProps> = ({ initialMethodId, onOpenInLab }) => {
  const { state, recordAnswer, recordSession } = useProgressStore();

  const [mode, setMode] = useState<DojoMode>(() => {
    try {
      const requested = window.sessionStorage.getItem('numera_dojo_mode');
      if (requested === 'infinite') {
        window.sessionStorage.removeItem('numera_dojo_mode');
        return 'infinite';
      }
    } catch {
      // Ignore storage access errors
    }
    return 'infinite';
  });

  /* ==================== INFINITE GENERATOR MODE ==================== */
  const [selectedPillars, setSelectedPillars] = useState<PillarId[]>(() => ALL_PILLAR_IDS);
  const [infDifficulty, setInfDifficulty] = useState<InfiniteDifficultySetting>('adaptive');
  const [allowDecimals, setAllowDecimals] = useState(true);
  const recentPromptsRef = useRef<Set<string>>(new Set());

  const resolvedInfDifficulty: Difficulty | 'mixed' = useMemo(
    () => (infDifficulty === 'adaptive' ? eloToDifficulty(state.eloRating) : infDifficulty),
    [infDifficulty, state.eloRating]
  );

  const infiniteConfig = useMemo<InfiniteDrillConfig>(
    () => ({
      pillarIds: selectedPillars.length > 0 ? selectedPillars : ALL_PILLAR_IDS,
      methodIds: [],
      difficulty: resolvedInfDifficulty,
      allowDecimals,
    }),
    [selectedPillars, resolvedInfDifficulty, allowDecimals]
  );

  const [infProblem, setInfProblem] = useState<GeneratedDrillProblem>(() =>
    generateInfiniteProblem({
      pillarIds: ALL_PILLAR_IDS,
      methodIds: [],
      difficulty: eloToDifficulty(state.eloRating),
      allowDecimals: true,
    })
  );
  const [infInput, setInfInput] = useState('');
  const [infFeedback, setInfFeedback] = useState<null | {
    correct: boolean;
    submitted: string;
    timeMs: number;
    xpEarned: number;
    eloDelta: number;
    diagnosis: ErrorDiagnosis | null;
  }>(null);
  const [infShowVisual, setInfShowVisual] = useState(false);
  const [infVisualStep, setInfVisualStep] = useState(0);
  const [infStats, setInfStats] = useState({
    attempts: 0,
    correct: 0,
    streak: 0,
    roundCount: 0,
    roundCorrect: 0,
    roundTimeMs: 0,
  });
  const [infElapsedSec, setInfElapsedSec] = useState(0);
  const infStartRef = useRef<number>(Date.now());
  const infInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    recentPromptsRef.current.add(infProblem.prompt);
    if (recentPromptsRef.current.size > 40) {
      const arr = Array.from(recentPromptsRef.current);
      recentPromptsRef.current = new Set(arr.slice(arr.length - 25));
    }
  }, [infProblem.prompt]);

  useEffect(() => {
    if (mode !== 'infinite' || infFeedback) return;
    const id = window.setInterval(() => {
      setInfElapsedSec(Math.floor((Date.now() - infStartRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, infFeedback, infProblem]);

  const infMethod = useMemo(
    () => getMethodById(infProblem.methodId) ?? METHODS[0],
    [infProblem.methodId]
  );
  const infPillar = useMemo(
    () => getPillarById(infProblem.pillarId) ?? PILLARS[0],
    [infProblem.pillarId]
  );
  const infTrace = useMemo(
    () => infMethod.solve(infProblem.inputs),
    [infMethod, infProblem.inputs]
  );

  const handleOpenExactInLab = useCallback(
    (methodId: MethodId, inputs?: MethodInputs) => {
      if (inputs) {
        try {
          window.sessionStorage.setItem('numera_lab_inputs', JSON.stringify({ methodId, inputs }));
        } catch {
          // Ignore storage failures
        }
      }
      onOpenInLab(methodId);
    },
    [onOpenInLab]
  );

  const loadNextInfinite = useCallback(
    (overrideConfig?: InfiniteDrillConfig) => {
      const cfg = overrideConfig ?? infiniteConfig;
      const next = generateFreshInfiniteProblem(cfg, recentPromptsRef.current);
      setInfProblem(next);
      setInfInput('');
      setInfFeedback(null);
      setInfShowVisual(false);
      setInfVisualStep(0);
      infStartRef.current = Date.now();
      setInfElapsedSec(0);
      window.setTimeout(() => infInputRef.current?.focus(), 40);
    },
    [infiniteConfig]
  );

  const handleTogglePillar = (pillarId: PillarId) => {
    const exists = selectedPillars.includes(pillarId);
    const next = exists ? selectedPillars.filter((id) => id !== pillarId) : [...selectedPillars, pillarId];
    const safeNext = next.length === 0 ? [pillarId] : next;
    setSelectedPillars(safeNext);
    loadNextInfinite({
      pillarIds: safeNext,
      methodIds: [],
      difficulty: resolvedInfDifficulty,
      allowDecimals,
    });
  };

  const handleSelectAllPillars = () => {
    setSelectedPillars(ALL_PILLAR_IDS);
    loadNextInfinite({
      pillarIds: ALL_PILLAR_IDS,
      methodIds: [],
      difficulty: resolvedInfDifficulty,
      allowDecimals,
    });
  };

  const handleInfiniteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (infFeedback) {
      loadNextInfinite();
      return;
    }
    const parsed = parseSmartAnswer(infInput);
    if (parsed === null) return;

    const timeMs = Date.now() - infStartRef.current;
    const tolerance = Math.max(0.01, infProblem.tolerance ?? 0.01);
    const correct = Math.abs(parsed - infProblem.answer) <= tolerance;
    const xpEarned = correct ? 16 + (timeMs < 4000 ? 5 : 0) + (infShowVisual ? 0 : 4) : 3;
    const diagnosis = correct
      ? null
      : diagnoseError({
          methodId: infProblem.methodId,
          inputs: infProblem.inputs,
          submitted: parsed,
          expected: infProblem.answer,
        });

    const { eloDelta } = recordAnswer({
      methodId: infProblem.methodId,
      correct,
      timeMs,
      mode: infDifficulty === 'adaptive' ? 'adaptive' : 'infinite',
      difficulty: resolvedInfDifficulty === 'mixed' ? undefined : resolvedInfDifficulty,
      xpBonus: correct && !infShowVisual ? 4 : 0,
    });

    setInfFeedback({ correct, submitted: infInput.trim(), timeMs, xpEarned, eloDelta, diagnosis });

    const nextRoundCount = infStats.roundCount + 1;
    const nextRoundCorrect = infStats.roundCorrect + (correct ? 1 : 0);
    const nextRoundTimeMs = infStats.roundTimeMs + timeMs;

    if (nextRoundCount >= 5) {
      recordSession({
        mode: infDifficulty === 'adaptive' ? 'adaptive' : 'infinite',
        totalQuestions: nextRoundCount,
        correctAnswers: nextRoundCorrect,
        avgTimeMs: Math.round(nextRoundTimeMs / nextRoundCount),
        xpEarned: nextRoundCorrect * 6,
      });
      setInfStats((prev) => ({
        attempts: prev.attempts + 1,
        correct: prev.correct + (correct ? 1 : 0),
        streak: correct ? prev.streak + 1 : 0,
        roundCount: 0,
        roundCorrect: 0,
        roundTimeMs: 0,
      }));
    } else {
      setInfStats((prev) => ({
        attempts: prev.attempts + 1,
        correct: prev.correct + (correct ? 1 : 0),
        streak: correct ? prev.streak + 1 : 0,
        roundCount: nextRoundCount,
        roundCorrect: nextRoundCorrect,
        roundTimeMs: nextRoundTimeMs,
      }));
    }
  };

  const infAccuracyPct =
    infStats.attempts === 0 ? 0 : Math.round((infStats.correct / infStats.attempts) * 100);

  /* ==================== GUIDED MODE ==================== */
  const [guidedMethodFilter, setGuidedMethodFilter] = useState<'all' | MethodId>(
    initialMethodId ?? 'all'
  );
  const [difficulty, setDifficulty] = useState<Difficulty>(2);
  const [guidedProblem, setGuidedProblem] = useState<PracticeProblem>(() =>
    createProblem(initialMethodId ?? 'all', 2)
  );
  const [guidedInput, setGuidedInput] = useState('');
  const [guidedFeedback, setGuidedFeedback] = useState<null | {
    correct: boolean;
    submitted: string;
    timeMs: number;
    xpEarned: number;
    eloDelta: number;
    diagnosis: ErrorDiagnosis | null;
  }>(null);
  const [guidedStreak, setGuidedStreak] = useState(0);
  const [showHint, setShowHint] = useState(false);
  const [hintStep, setHintStep] = useState(0);
  const [guidedElapsedSec, setGuidedElapsedSec] = useState(0);
  const guidedStartRef = useRef<number>(Date.now());
  const guidedInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (initialMethodId) {
      setGuidedMethodFilter(initialMethodId);
      setMode('guided');
      setGuidedProblem(createProblem(initialMethodId, difficulty));
      setGuidedInput('');
      setGuidedFeedback(null);
      setShowHint(false);
      setHintStep(0);
      guidedStartRef.current = Date.now();
      setGuidedElapsedSec(0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMethodId]);

  useEffect(() => {
    if (mode !== 'guided' || guidedFeedback) return;
    const id = window.setInterval(() => {
      setGuidedElapsedSec(Math.floor((Date.now() - guidedStartRef.current) / 1000));
    }, 1000);
    return () => window.clearInterval(id);
  }, [mode, guidedFeedback, guidedProblem]);

  const guidedMethod = useMemo(
    () => getMethodById(guidedProblem.methodId) ?? METHODS[0],
    [guidedProblem.methodId]
  );
  const guidedPillar = useMemo(
    () => getPillarById(guidedMethod.pillar) ?? PILLARS[0],
    [guidedMethod.pillar]
  );
  const guidedTrace = useMemo(
    () => guidedMethod.solve(guidedProblem.inputs),
    [guidedMethod, guidedProblem.inputs]
  );

  const loadNextGuided = useCallback(
    (nextFilter: 'all' | MethodId = guidedMethodFilter, nextDiff: Difficulty = difficulty) => {
      setGuidedProblem(createProblem(nextFilter, nextDiff));
      setGuidedInput('');
      setGuidedFeedback(null);
      setShowHint(false);
      setHintStep(0);
      guidedStartRef.current = Date.now();
      setGuidedElapsedSec(0);
      window.setTimeout(() => guidedInputRef.current?.focus(), 40);
    },
    [guidedMethodFilter, difficulty]
  );

  const handleGuidedSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (guidedFeedback) {
      loadNextGuided();
      return;
    }
    const parsed = parseSmartAnswer(guidedInput);
    if (parsed === null) return;

    const timeMs = Date.now() - guidedStartRef.current;
    const tolerance = Math.abs(guidedProblem.answer % 1) > 0 ? 0.15 : 0.01;
    const correct = Math.abs(parsed - guidedProblem.answer) <= tolerance;
    const xpEarned = correct ? 15 + (timeMs < 4000 ? 5 : 0) + (showHint ? 0 : 4) : 3;
    const diagnosis = correct
      ? null
      : diagnoseError({
          methodId: guidedProblem.methodId,
          inputs: guidedProblem.inputs,
          submitted: parsed,
          expected: guidedProblem.answer,
        });

    const { eloDelta } = recordAnswer({
      methodId: guidedProblem.methodId,
      correct,
      timeMs,
      mode: 'guided',
      difficulty,
      xpBonus: correct && !showHint ? 4 : 0,
    });

    setGuidedStreak((prev) => (correct ? prev + 1 : 0));
    setGuidedFeedback({ correct, submitted: guidedInput.trim(), timeMs, xpEarned, eloDelta, diagnosis });
  };

  /* ==================== STRATEGY MODE ==================== */
  const [strategyChallenge, setStrategyChallenge] = useState<StrategyRecommendation>(() =>
    generateStrategyChallenge(2)
  );
  const [strategyPick, setStrategyPick] = useState<MethodId | null>(null);
  const [strategyStats, setStrategyStats] = useState({
    total: 0,
    correct: 0,
    roundCount: 0,
    roundCorrect: 0,
    roundTimeMs: 0,
  });
  const strategyStartRef = useRef<number>(Date.now());

  const loadNextStrategy = useCallback(
    (nextDiff: Difficulty = difficulty) => {
      setStrategyChallenge(generateStrategyChallenge(nextDiff));
      setStrategyPick(null);
      strategyStartRef.current = Date.now();
    },
    [difficulty]
  );

  const handleStrategySelect = (methodId: MethodId) => {
    if (strategyPick !== null) return;
    const timeMs = Date.now() - strategyStartRef.current;
    const correct = methodId === strategyChallenge.bestMethodId;
    setStrategyPick(methodId);

    recordAnswer({
      methodId: strategyChallenge.bestMethodId,
      correct,
      timeMs,
      mode: 'strategy',
    });

    const nextRoundCount = strategyStats.roundCount + 1;
    const nextRoundCorrect = strategyStats.roundCorrect + (correct ? 1 : 0);
    const nextRoundTimeMs = strategyStats.roundTimeMs + timeMs;

    if (nextRoundCount >= 5) {
      recordSession({
        mode: 'strategy',
        totalQuestions: nextRoundCount,
        correctAnswers: nextRoundCorrect,
        avgTimeMs: Math.round(nextRoundTimeMs / nextRoundCount),
        xpEarned: 30,
      });
      setStrategyStats((prev) => ({
        total: prev.total + 1,
        correct: prev.correct + (correct ? 1 : 0),
        roundCount: 0,
        roundCorrect: 0,
        roundTimeMs: 0,
      }));
    } else {
      setStrategyStats((prev) => ({
        total: prev.total + 1,
        correct: prev.correct + (correct ? 1 : 0),
        roundCount: nextRoundCount,
        roundCorrect: nextRoundCorrect,
        roundTimeMs: nextRoundTimeMs,
      }));
    }
  };

  const strategyOptions = useMemo(() => {
    const ids = new Set<MethodId>(strategyChallenge.candidateMethodIds);
    ids.add(strategyChallenge.bestMethodId);
    for (const m of METHODS) {
      if (ids.size >= 4) break;
      ids.add(m.id);
    }
    return Array.from(ids).slice(0, 4);
  }, [strategyChallenge]);

  /* ==================== SPRINT MODE ==================== */
  const [sprintPhase, setSprintPhase] = useState<'idle' | 'running' | 'finished'>('idle');
  const [timeLeft, setTimeLeft] = useState(SPRINT_DURATION_SEC);
  const [sprintProblem, setSprintProblem] = useState<PracticeProblem>(() => createProblem('all', 2));
  const [sprintInput, setSprintInput] = useState('');
  const [sprintScore, setSprintScore] = useState(0);
  const [sprintCombo, setSprintCombo] = useState(0);
  const [sprintAttempts, setSprintAttempts] = useState(0);
  const [sprintCorrect, setSprintCorrect] = useState(0);
  const [sprintTotalTimeMs, setSprintTotalTimeMs] = useState(0);
  const [sprintMistakes, setSprintMistakes] = useState<SprintMistake[]>([]);
  const [sprintBest, setSprintBest] = useState<number>(() => loadSprintBest());
  const [lastFlash, setLastFlash] = useState<'ok' | 'err' | null>(null);
  const sprintQuestionStartRef = useRef<number>(Date.now());
  const sprintInputRef = useRef<HTMLInputElement | null>(null);
  const sprintRecordedRef = useRef(false);

  const startSprint = () => {
    sprintRecordedRef.current = false;
    setSprintPhase('running');
    setTimeLeft(SPRINT_DURATION_SEC);
    setSprintScore(0);
    setSprintCombo(0);
    setSprintAttempts(0);
    setSprintCorrect(0);
    setSprintTotalTimeMs(0);
    setSprintMistakes([]);
    setSprintInput('');
    setLastFlash(null);
    setSprintProblem(createProblem(guidedMethodFilter, difficulty));
    sprintQuestionStartRef.current = Date.now();
    window.setTimeout(() => sprintInputRef.current?.focus(), 60);
  };

  useEffect(() => {
    if (sprintPhase !== 'running') return;
    if (timeLeft <= 0) {
      setSprintPhase('finished');
      return;
    }
    const timer = window.setTimeout(() => setTimeLeft((t) => t - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [sprintPhase, timeLeft]);

  useEffect(() => {
    if (sprintPhase === 'finished' && !sprintRecordedRef.current) {
      sprintRecordedRef.current = true;
      if (sprintScore > sprintBest) {
        setSprintBest(sprintScore);
        saveSprintBest(sprintScore);
      }
      if (sprintAttempts > 0) {
        recordSession({
          mode: 'sprint',
          totalQuestions: sprintAttempts,
          correctAnswers: sprintCorrect,
          avgTimeMs: Math.round(sprintTotalTimeMs / sprintAttempts),
          xpEarned: Math.max(15, sprintScore),
        });
      }
    }
  }, [
    sprintPhase,
    sprintScore,
    sprintBest,
    sprintAttempts,
    sprintCorrect,
    sprintTotalTimeMs,
    recordSession,
  ]);

  const handleSprintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sprintPhase !== 'running') return;
    const parsed = parseSmartAnswer(sprintInput);
    if (parsed === null) return;

    const timeMs = Date.now() - sprintQuestionStartRef.current;
    const tolerance = Math.abs(sprintProblem.answer % 1) > 0 ? 0.15 : 0.01;
    const correct = Math.abs(parsed - sprintProblem.answer) <= tolerance;

    setSprintAttempts((a) => a + 1);
    setSprintTotalTimeMs((t) => t + timeMs);

    if (correct) {
      const nextCombo = sprintCombo + 1;
      const multiplier = nextCombo >= 8 ? 3 : nextCombo >= 4 ? 2 : 1;
      setSprintCombo(nextCombo);
      setSprintCorrect((c) => c + 1);
      setSprintScore((s) => s + 10 * multiplier);
      setLastFlash('ok');
    } else {
      setSprintCombo(0);
      setLastFlash('err');
      setSprintMistakes((prev) => [
        ...prev,
        {
          prompt: sprintProblem.prompt,
          userAnswer: sprintInput.trim(),
          correctAnswer: sprintProblem.answer,
          methodId: sprintProblem.methodId,
        },
      ]);
    }

    recordAnswer({
      methodId: sprintProblem.methodId,
      correct,
      timeMs,
      mode: 'sprint',
    });

    setSprintInput('');
    setSprintProblem(createProblem(guidedMethodFilter, difficulty));
    sprintQuestionStartRef.current = Date.now();
    window.setTimeout(() => setLastFlash(null), 320);
  };

  const comboMultiplier = sprintCombo >= 8 ? 3 : sprintCombo >= 4 ? 2 : 1;
  const sprintAccuracy = sprintAttempts === 0 ? 0 : Math.round((sprintCorrect / sprintAttempts) * 100);
  const sprintAvgMs = sprintAttempts === 0 ? 0 : Math.round(sprintTotalTimeMs / sprintAttempts);

  const MODE_TABS: Array<{ id: DojoMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'infinite', label: 'Generador Infinito', icon: InfinityIcon },
    { id: 'guided', label: 'Práctica Guiada', icon: Target },
    { id: 'strategy', label: 'Estrategia', icon: Brain },
    { id: 'sprint', label: 'Sprint 60s', icon: Zap },
  ];

  return (
    <div className="space-y-6 anim-slide">
      {/* Header + 4-Mode Liquid Glass Segmented Selector */}
      <header className="space-y-5">
        <div className="px-1">
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Entrenamiento procedural
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            Dojo de Práctica
          </h1>
        </div>

        <div
          className="liquid-glass-strong rounded-[24px] lg:rounded-full p-1.5 grid grid-cols-2 lg:grid-cols-4 gap-1"
          role="tablist"
          aria-label="Modos del Dojo"
        >
          {MODE_TABS.map((tab) => {
            const Icon = tab.icon;
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setMode(tab.id);
                  if (tab.id !== 'sprint' && sprintPhase === 'running') {
                    setSprintPhase('idle');
                  }
                }}
                className="min-h-[42px] px-2.5 py-2 rounded-[18px] lg:rounded-full inline-flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-[13px] font-medium transition-all duration-200 cursor-pointer whitespace-normal sm:whitespace-nowrap text-center leading-tight min-w-0"
                style={{
                  backgroundColor: active ? 'var(--bg-surface-strong)' : 'transparent',
                  color: active ? 'var(--text-primary)' : 'var(--text-secondary)',
                  boxShadow: active ? 'var(--glass-shadow-pill)' : 'none',
                }}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* ==================== 1. GENERADOR INFINITO ==================== */}
      {mode === 'infinite' && (
        <div className="space-y-5">
          {/* Config Panel */}
          <section className="liquid-glass rounded-[28px] p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
                  Pilares activos ({selectedPillars.length}/{PILLARS.length})
                </span>
                <button
                  type="button"
                  onClick={handleSelectAllPillars}
                  className="text-xs font-medium min-h-[38px] px-2 inline-flex items-center cursor-pointer hover:underline"
                  style={{ color: 'var(--accent-cyan)' }}
                >
                  Activar todos
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                {/* Adaptive (Elo) Chip */}
                <button
                  type="button"
                  onClick={() => {
                    setInfDifficulty('adaptive');
                    loadNextInfinite({
                      pillarIds: selectedPillars,
                      methodIds: [],
                      difficulty: eloToDifficulty(state.eloRating),
                      allowDecimals,
                    });
                  }}
                  aria-pressed={infDifficulty === 'adaptive'}
                  className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                  style={{
                    backgroundColor:
                      infDifficulty === 'adaptive' ? 'var(--accent-violet-soft)' : undefined,
                    borderColor:
                      infDifficulty === 'adaptive'
                        ? 'color-mix(in srgb, var(--accent-violet) 42%, transparent)'
                        : undefined,
                    color:
                      infDifficulty === 'adaptive' ? 'var(--accent-violet)' : 'var(--text-secondary)',
                  }}
                >
                  <TrendingUp className="w-3.5 h-3.5" />
                  Adaptativo (Elo {state.eloRating})
                </button>

                {/* Difficulty */}
                <div className="liquid-glass-inset rounded-full p-1 inline-flex items-center gap-0.5 max-w-full overflow-x-auto no-scrollbar">
                  {(['mixed', 1, 2, 3, 4, 5] as Array<Difficulty | 'mixed'>).map((diff) => {
                    const active = infDifficulty === diff;
                    return (
                      <button
                        key={String(diff)}
                        type="button"
                        onClick={() => {
                          setInfDifficulty(diff);
                          loadNextInfinite({
                            pillarIds: selectedPillars,
                            methodIds: [],
                            difficulty: diff,
                            allowDecimals,
                          });
                        }}
                        className="min-h-[38px] min-w-[38px] px-2.5 rounded-full text-xs font-medium font-mono-num transition-all cursor-pointer shrink-0"
                        style={{
                          backgroundColor: active ? 'var(--bg-surface-strong)' : 'transparent',
                          color: active ? 'var(--text-primary)' : 'var(--text-muted)',
                          boxShadow: active ? 'var(--glass-shadow-pill)' : 'none',
                        }}
                      >
                        {diff === 'mixed' ? 'Mixto' : diff}
                      </button>
                    );
                  })}
                </div>

                {/* Decimals toggle */}
                <button
                  type="button"
                  onClick={() => {
                    const next = !allowDecimals;
                    setAllowDecimals(next);
                    loadNextInfinite({
                      pillarIds: selectedPillars,
                      methodIds: [],
                      difficulty: resolvedInfDifficulty,
                      allowDecimals: next,
                    });
                  }}
                  aria-pressed={allowDecimals}
                  className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-2 text-xs font-medium cursor-pointer"
                  style={{
                    color: allowDecimals ? 'var(--accent-cyan)' : 'var(--text-muted)',
                  }}
                >
                  <span
                    className="w-2 h-2 rounded-full"
                    style={{
                      backgroundColor: allowDecimals ? 'var(--accent-cyan)' : 'var(--border-strong)',
                    }}
                  />
                  Incluir decimales
                </button>
              </div>
            </div>

            {/* Pillar Toggle Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {PILLARS.map((pillar) => {
                const active = selectedPillars.includes(pillar.id);
                return (
                  <button
                    key={pillar.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleTogglePillar(pillar.id)}
                    className="min-h-[38px] px-3.5 rounded-full text-xs font-medium inline-flex items-center gap-2 transition-all cursor-pointer"
                    style={{
                      backgroundColor: active
                        ? `color-mix(in srgb, ${pillar.color} 14%, var(--bg-surface-strong))`
                        : 'var(--bg-inset)',
                      border: active
                        ? `1px solid color-mix(in srgb, ${pillar.color} 38%, transparent)`
                        : '1px solid var(--border-subtle)',
                      color: active ? pillar.color : 'var(--text-muted)',
                    }}
                  >
                    <span
                      className="w-1.5 h-1.5 rounded-full"
                      style={{
                        backgroundColor: active ? pillar.color : 'var(--border-strong)',
                      }}
                    />
                    {pillar.title}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Problem Card */}
          <section className="liquid-glass-strong rounded-[30px] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full"
                  style={{
                    backgroundColor: `color-mix(in srgb, ${infPillar.color} 12%, transparent)`,
                    color: infPillar.color,
                  }}
                >
                  {infPillar.title} · {infMethod.shortName}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-4 font-mono-num text-xs font-medium">
                <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--accent-amber)' }}>
                  <Flame className="w-3.5 h-3.5 fill-current" />
                  Racha {infStats.streak}
                </span>
                <span style={{ color: 'var(--accent-emerald)' }}>
                  Precisión {infAccuracyPct}% ({infStats.correct}/{infStats.attempts})
                </span>
                <span className="inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                  <Clock className="w-3.5 h-3.5" />
                  {infElapsedSec}s
                </span>
              </div>
            </div>

            <div className="liquid-glass-inset rounded-[26px] px-4 sm:px-5 py-9 text-center space-y-2.5 min-w-0">
              <p
                className="font-mono-num text-3xl sm:text-5xl font-semibold tracking-tight break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {infProblem.prompt}
              </p>
              {infProblem.answerHint && (
                <p className="text-xs font-medium" style={{ color: 'var(--accent-cyan)' }}>
                  {infProblem.answerHint}
                </p>
              )}
              <p className="text-xs max-w-xl mx-auto" style={{ color: 'var(--text-muted)' }}>
                {infMethod.mentalTrigger}
              </p>
            </div>

            <form onSubmit={handleInfiniteSubmit} className="max-w-xl mx-auto flex flex-col sm:flex-row gap-2.5 min-w-0">
              <input
                ref={infInputRef}
                type="text"
                inputMode="decimal"
                value={infInput}
                onChange={(e) => setInfInput(e.target.value)}
                disabled={Boolean(infFeedback)}
                placeholder={
                  infProblem.unit
                    ? `Resultado (${infProblem.unit})...`
                    : 'Ej: 42,5 o 3/4...'
                }
                aria-label="Respuesta del generador infinito"
                className="liquid-glass-inset w-full sm:flex-1 sm:min-w-0 h-12 shrink-0 px-5 rounded-full font-mono-num text-base font-medium text-center outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
              {!infFeedback ? (
                <button
                  type="submit"
                  className="h-12 min-h-[48px] px-6 rounded-full text-sm font-medium text-white cursor-pointer transition-transform active:scale-95 shrink-0"
                  style={{ backgroundColor: 'var(--accent-cyan)' }}
                >
                  Comprobar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => loadNextInfinite()}
                  className="h-12 min-h-[48px] px-6 rounded-full text-sm font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95 shrink-0"
                  style={{ backgroundColor: 'var(--accent-emerald)' }}
                >
                  Siguiente
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </form>

            {/* Quick Utility Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => setInfShowVisual((prev) => !prev)}
                className="liquid-glass-pill min-h-[40px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                style={{ color: infShowVisual ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
              >
                {infShowVisual ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {infShowVisual ? 'Ocultar método visual' : 'Ver método visual'}
              </button>

              <button
                type="button"
                onClick={() => loadNextInfinite()}
                className="liquid-glass-pill min-h-[40px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                <SkipForward className="w-3.5 h-3.5" />
                Saltar / Otra
              </button>
            </div>

            {infFeedback && (
              <div className="space-y-3 anim-slide">
                <div
                  className="rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{
                    backgroundColor: infFeedback.correct
                      ? 'var(--accent-emerald-soft)'
                      : 'var(--accent-rose-soft)',
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {infFeedback.correct ? (
                        <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--accent-emerald)' }} />
                      ) : (
                        <XCircle className="w-5 h-5" style={{ color: 'var(--accent-rose)' }} />
                      )}
                      <span className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                        {infFeedback.correct
                          ? `Correcto · +${infFeedback.xpEarned} XP`
                          : `Resultado: ${infProblem.formattedAnswer}${infProblem.unit ? ` ${infProblem.unit}` : ''}`}
                      </span>
                      <span
                        className="font-mono-num text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: 'var(--bg-surface-strong)',
                          color: infFeedback.eloDelta >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                        }}
                      >
                        {infFeedback.eloDelta >= 0 ? `+${infFeedback.eloDelta}` : infFeedback.eloDelta} Elo
                      </span>
                      <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                        {(infFeedback.timeMs / 1000).toFixed(1)}s
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {infTrace.steps[infTrace.steps.length - 1]?.narration}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenExactInLab(infProblem.methodId, infProblem.inputs)}
                    className="liquid-glass-pill min-h-[40px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium shrink-0 cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Abrir en Laboratorio
                  </button>
                </div>

                {!infFeedback.correct && infFeedback.diagnosis && (
                  <div className="liquid-glass-inset rounded-[20px] p-4 flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-amber)' }} />
                    <div className="space-y-1 text-xs sm:text-sm">
                      <p className="font-display font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Diagnóstico Inteligente · {infFeedback.diagnosis.headline}
                      </p>
                      <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {infFeedback.diagnosis.explanation}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs pt-0.5 font-medium" style={{ color: 'var(--accent-amber)' }}>
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                        <span>{infFeedback.diagnosis.tip}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Inline Visual Method Drawer */}
            {infShowVisual && (
              <div className="liquid-glass-inset rounded-[24px] p-4 sm:p-6 space-y-4 anim-slide min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: infPillar.color }}>
                    {infMethod.name} · Paso {infVisualStep + 1} de {infTrace.steps.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setInfVisualStep((s) => Math.max(0, s - 1))}
                      disabled={infVisualStep === 0}
                      className="liquid-glass-pill min-h-[38px] px-3.5 rounded-full text-xs disabled:opacity-40 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setInfVisualStep((s) => Math.min(infTrace.steps.length - 1, s + 1))
                      }
                      disabled={infVisualStep >= infTrace.steps.length - 1}
                      className="liquid-glass-pill min-h-[38px] px-3.5 rounded-full text-xs disabled:opacity-40 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Siguiente paso
                    </button>
                  </div>
                </div>

                <div className="w-full min-w-0 overflow-x-auto">
                  <VisualizerRenderer
                    visual={infTrace.visual}
                    activeStep={infVisualStep}
                    totalSteps={infTrace.steps.length}
                    problemText={infTrace.problemText}
                  />
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-center" style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {infTrace.steps[infVisualStep]?.title}:
                  </strong>{' '}
                  {infTrace.steps[infVisualStep]?.narration}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== 2. PRÁCTICA GUIADA ==================== */}
      {mode === 'guided' && (
        <div className="space-y-5 min-w-0">
          <div className="liquid-glass rounded-[24px] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 min-w-0">
            <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto min-w-0">
                <label htmlFor="dojo-method-select" className="text-xs font-medium shrink-0" style={{ color: 'var(--text-muted)' }}>
                  Método:
                </label>
                <select
                  id="dojo-method-select"
                  value={guidedMethodFilter}
                  onChange={(e) => {
                    const next = e.target.value as 'all' | MethodId;
                    setGuidedMethodFilter(next);
                    loadNextGuided(next, difficulty);
                  }}
                  className="liquid-glass-inset min-h-[42px] w-full sm:w-auto max-w-full py-1.5 px-3.5 rounded-full text-base sm:text-xs font-medium outline-none cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <option value="all">Todos los métodos ({METHODS.length})</option>
                  {METHODS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.shortName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="liquid-glass-inset rounded-full p-1 inline-flex items-center gap-0.5">
                {([1, 2, 3, 4, 5] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDifficulty(d);
                      loadNextGuided(guidedMethodFilter, d);
                    }}
                    className="min-h-[38px] min-w-[38px] rounded-full font-mono-num text-xs font-medium transition-all cursor-pointer"
                    style={{
                      backgroundColor: difficulty === d ? 'var(--bg-surface-strong)' : 'transparent',
                      color: difficulty === d ? 'var(--text-primary)' : 'var(--text-muted)',
                      boxShadow: difficulty === d ? 'var(--glass-shadow-pill)' : 'none',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-4 font-mono-num text-xs font-medium">
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--accent-amber)' }}>
                <Flame className="w-3.5 h-3.5 fill-current" />
                Racha {guidedStreak}
              </span>
              <span className="inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                <Clock className="w-3.5 h-3.5" />
                {guidedElapsedSec}s
              </span>
            </div>
          </div>

          <section className="liquid-glass-strong rounded-[30px] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full"
                style={{
                  backgroundColor: `color-mix(in srgb, ${guidedPillar.color} 13%, transparent)`,
                  color: guidedPillar.color,
                }}
              >
                {guidedMethod.shortName}
              </span>

              <button
                type="button"
                onClick={() => setShowHint((prev) => !prev)}
                className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                style={{ color: showHint ? 'var(--accent-cyan)' : 'var(--text-secondary)' }}
              >
                {showHint ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {showHint ? 'Ocultar pista visual' : 'Ver pista visual'}
              </button>
            </div>

            <div className="liquid-glass-inset rounded-[26px] px-4 sm:px-5 py-8 text-center min-w-0">
              <p
                className="font-mono-num text-3xl sm:text-5xl font-semibold tracking-tight break-words"
                style={{ color: 'var(--text-primary)' }}
              >
                {guidedProblem.prompt}
              </p>
              <p className="text-xs mt-2.5" style={{ color: 'var(--text-muted)' }}>
                {guidedMethod.mentalTrigger}
              </p>
            </div>

            <form onSubmit={handleGuidedSubmit} className="max-w-md mx-auto flex flex-col sm:flex-row gap-2.5 min-w-0">
              <input
                ref={guidedInputRef}
                type="text"
                inputMode="decimal"
                value={guidedInput}
                onChange={(e) => setGuidedInput(e.target.value)}
                disabled={Boolean(guidedFeedback)}
                placeholder="Tu respuesta..."
                aria-label="Respuesta numérica"
                className="liquid-glass-inset w-full sm:min-w-0 sm:flex-1 h-12 shrink-0 px-5 rounded-full font-mono-num text-base font-medium text-center outline-none"
                style={{ color: 'var(--text-primary)' }}
              />
              {!guidedFeedback ? (
                <button
                  type="submit"
                  className="h-12 min-h-[48px] px-6 rounded-full text-sm font-medium text-white cursor-pointer transition-transform active:scale-95 shrink-0"
                  style={{ backgroundColor: 'var(--accent-cyan)' }}
                >
                  Comprobar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => loadNextGuided()}
                  className="h-12 min-h-[48px] px-6 rounded-full text-sm font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95 shrink-0"
                  style={{ backgroundColor: 'var(--accent-emerald)' }}
                >
                  Siguiente
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </form>

            {guidedFeedback && (
              <div className="space-y-3 anim-slide">
                <div
                  className="rounded-[22px] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  style={{
                    backgroundColor: guidedFeedback.correct
                      ? 'var(--accent-emerald-soft)'
                      : 'var(--accent-rose-soft)',
                  }}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {guidedFeedback.correct ? (
                        <CheckCircle2 className="w-5 h-5" style={{ color: 'var(--accent-emerald)' }} />
                      ) : (
                        <XCircle className="w-5 h-5" style={{ color: 'var(--accent-rose)' }} />
                      )}
                      <span className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                        {guidedFeedback.correct
                          ? `Correcto · +${guidedFeedback.xpEarned} XP`
                          : `Resultado: ${guidedTrace.formattedAnswer}`}
                      </span>
                      <span
                        className="font-mono-num text-xs font-semibold px-2.5 py-0.5 rounded-full"
                        style={{
                          backgroundColor: 'var(--bg-surface-strong)',
                          color: guidedFeedback.eloDelta >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                        }}
                      >
                        {guidedFeedback.eloDelta >= 0 ? `+${guidedFeedback.eloDelta}` : guidedFeedback.eloDelta} Elo
                      </span>
                      <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                        ({(guidedFeedback.timeMs / 1000).toFixed(1)}s)
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                      {guidedTrace.steps[guidedTrace.steps.length - 1]?.narration}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleOpenExactInLab(guidedMethod.id, guidedProblem.inputs)}
                    className="liquid-glass-pill min-h-[40px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium shrink-0 cursor-pointer"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Compass className="w-3.5 h-3.5" />
                    Ver en Laboratorio
                  </button>
                </div>

                {!guidedFeedback.correct && guidedFeedback.diagnosis && (
                  <div className="liquid-glass-inset rounded-[20px] p-4 flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-amber)' }} />
                    <div className="space-y-1 text-xs sm:text-sm">
                      <p className="font-display font-semibold" style={{ color: 'var(--text-primary)' }}>
                        Diagnóstico Inteligente · {guidedFeedback.diagnosis.headline}
                      </p>
                      <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {guidedFeedback.diagnosis.explanation}
                      </p>
                      <p className="inline-flex items-center gap-1.5 text-xs pt-0.5 font-medium" style={{ color: 'var(--accent-amber)' }}>
                        <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                        <span>{guidedFeedback.diagnosis.tip}</span>
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {showHint && (
              <div className="liquid-glass-inset rounded-[24px] p-4 sm:p-6 space-y-4 anim-slide min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium" style={{ color: 'var(--accent-cyan)' }}>
                    Paso {hintStep + 1} de {guidedTrace.steps.length}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setHintStep((s) => Math.max(0, s - 1))}
                      disabled={hintStep === 0}
                      className="liquid-glass-pill min-h-[38px] px-3.5 rounded-full text-xs disabled:opacity-40 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setHintStep((s) => Math.min(guidedTrace.steps.length - 1, s + 1))
                      }
                      disabled={hintStep >= guidedTrace.steps.length - 1}
                      className="liquid-glass-pill min-h-[38px] px-3.5 rounded-full text-xs disabled:opacity-40 cursor-pointer"
                      style={{ color: 'var(--text-secondary)' }}
                    >
                      Siguiente paso
                    </button>
                  </div>
                </div>

                <div className="w-full min-w-0 overflow-x-auto">
                  <VisualizerRenderer
                    visual={guidedTrace.visual}
                    activeStep={hintStep}
                    totalSteps={guidedTrace.steps.length}
                    problemText={guidedTrace.problemText}
                  />
                </div>

                <p className="text-xs sm:text-sm leading-relaxed text-center" style={{ color: 'var(--text-secondary)' }}>
                  <strong style={{ color: 'var(--text-primary)' }}>
                    {guidedTrace.steps[hintStep]?.title}:
                  </strong>{' '}
                  {guidedTrace.steps[hintStep]?.narration}
                </p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* ==================== 3. ESTRATEGIA ==================== */}
      {mode === 'strategy' && (
        <section className="liquid-glass-strong rounded-[30px] p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
              <span
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full"
                style={{
                  backgroundColor: 'var(--accent-violet-soft)',
                  color: 'var(--accent-violet)',
                }}
              >
                <Brain className="w-3.5 h-3.5" />
                Criterio estratégico
              </span>

              <div className="liquid-glass-inset rounded-full p-1 inline-flex items-center gap-0.5">
                {([1, 2, 3, 4, 5] as Difficulty[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => {
                      setDifficulty(d);
                      loadNextStrategy(d);
                    }}
                    className="min-h-[38px] min-w-[38px] rounded-full font-mono-num text-xs font-medium cursor-pointer"
                    style={{
                      backgroundColor: difficulty === d ? 'var(--bg-surface-strong)' : 'transparent',
                      color: difficulty === d ? 'var(--text-primary)' : 'var(--text-muted)',
                      boxShadow: difficulty === d ? 'var(--glass-shadow-pill)' : 'none',
                    }}
                  >
                    {d}
                  </button>
                ))}
              </div>
            </div>

            <div className="font-mono-num text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
              Aciertos:{' '}
              <span style={{ color: 'var(--accent-emerald)' }}>
                {strategyStats.correct}/{strategyStats.total}
              </span>
            </div>
          </div>

          <div className="liquid-glass-inset rounded-[26px] px-4 sm:px-5 py-8 text-center space-y-2 min-w-0">
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              ¿Qué método ofrece el camino mental más directo?
            </p>
            <p
              className="font-mono-num text-3xl sm:text-5xl font-semibold tracking-tight break-words"
              style={{ color: 'var(--text-primary)' }}
            >
              {strategyChallenge.problemText}
            </p>
          </div>

          <div className="grid sm:grid-cols-2 gap-3.5 min-w-0">
            {strategyOptions.map((optionId) => {
              const method = getMethodById(optionId);
              if (!method) return null;
              const pillar = getPillarById(method.pillar) ?? PILLARS[0];
              const isSelected = strategyPick === optionId;
              const isBest = optionId === strategyChallenge.bestMethodId;
              const revealed = strategyPick !== null;

              let bgStyle: string | undefined;
              let borderStyle: string | undefined;
              if (revealed) {
                if (isBest) {
                  bgStyle = 'var(--accent-emerald-soft)';
                  borderStyle = 'color-mix(in srgb, var(--accent-emerald) 45%, transparent)';
                } else if (isSelected && !isBest) {
                  bgStyle = 'var(--accent-rose-soft)';
                  borderStyle = 'color-mix(in srgb, var(--accent-rose) 45%, transparent)';
                }
              }

              return (
                <button
                  key={optionId}
                  type="button"
                  disabled={revealed}
                  onClick={() => handleStrategySelect(optionId)}
                  className="liquid-glass text-left rounded-[22px] p-5 transition-all duration-150 cursor-pointer disabled:cursor-default hover:-translate-y-0.5"
                  style={{
                    background: bgStyle,
                    borderColor: borderStyle,
                  }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-[11px] font-medium" style={{ color: pillar.color }}>
                        {pillar.title}
                      </span>
                      <h3 className="font-display text-base font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
                        {method.name}
                      </h3>
                      <p className="text-xs mt-1.5 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                        {method.mentalTrigger}
                      </p>
                    </div>

                    {revealed && isBest && (
                      <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
                    )}
                    {revealed && isSelected && !isBest && (
                      <XCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-rose)' }} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {strategyPick !== null && (
            <div
              className="rounded-[22px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 anim-slide"
              style={{
                backgroundColor:
                  strategyPick === strategyChallenge.bestMethodId
                    ? 'var(--accent-emerald-soft)'
                    : 'var(--accent-amber-soft)',
              }}
            >
              <div className="space-y-1 max-w-2xl">
                <p className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                  {strategyPick === strategyChallenge.bestMethodId
                    ? 'Buen ojo estratégico (+18 XP)'
                    : `Camino más directo: ${getMethodById(strategyChallenge.bestMethodId)?.name ?? ''}`}
                </p>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  {strategyChallenge.reason} (Resultado:{' '}
                  <strong className="font-mono-num">{strategyChallenge.answer}</strong>)
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenExactInLab(strategyChallenge.bestMethodId, strategyChallenge.inputs)}
                  className="liquid-glass-pill h-10 px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Compass className="w-3.5 h-3.5" />
                  Ver método
                </button>

                <button
                  type="button"
                  onClick={() => loadNextStrategy()}
                  className="h-10 px-5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-violet)' }}
                >
                  Siguiente
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* ==================== 4. SPRINT 60S ==================== */}
      {mode === 'sprint' && (
        <section className="liquid-glass-strong rounded-[30px] p-6 sm:p-8">
          {sprintPhase === 'idle' && (
            <div className="max-w-lg mx-auto text-center py-8 space-y-5">
              <div
                className="w-16 h-16 rounded-[20px] mx-auto flex items-center justify-center"
                style={{
                  backgroundColor: 'var(--accent-amber-soft)',
                  color: 'var(--accent-amber)',
                }}
              >
                <Zap className="w-7 h-7" />
              </div>
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Sprint 60 segundos
                </h2>
                <p className="text-sm mt-2 leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                  Resuelve tantas cuentas como puedas antes de que termine el tiempo.
                  Encadena aciertos para multiplicar tu puntuación (×2 y ×3).
                </p>
              </div>

              <div className="liquid-glass-inset inline-flex items-center gap-2 px-4 py-2 rounded-full font-mono-num text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
                <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--accent-amber)' }} />
                Récord personal: <strong style={{ color: 'var(--text-primary)' }}>{sprintBest} pts</strong>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={startSprint}
                  className="h-12 px-8 rounded-full inline-flex items-center gap-2 text-sm font-medium text-white cursor-pointer transition-transform active:scale-95"
                  style={{ backgroundColor: 'var(--accent-amber)' }}
                >
                  <Play className="w-4 h-4 fill-current" />
                  Comenzar
                </button>
              </div>
            </div>
          )}

          {sprintPhase === 'running' && (
            <div className="space-y-6">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-4">
                    <span
                      className="font-mono-num text-2xl font-semibold"
                      style={{ color: timeLeft <= 10 ? 'var(--accent-rose)' : 'var(--accent-amber)' }}
                    >
                      {timeLeft}s
                    </span>
                    <span className="font-mono-num text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {sprintScore} pts
                    </span>
                    {sprintCombo >= 2 && (
                      <span
                        className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full font-mono-num text-xs font-semibold"
                        style={{
                          backgroundColor: 'var(--accent-cyan-soft)',
                          color: 'var(--accent-cyan)',
                        }}
                      >
                        Combo ×{comboMultiplier} ({sprintCombo})
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setSprintPhase('finished')}
                    className="text-xs font-medium min-h-[38px] px-2 cursor-pointer hover:underline"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    Terminar
                  </button>
                </div>

                <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--border-subtle)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-700 ease-linear"
                    style={{
                      width: `${(timeLeft / SPRINT_DURATION_SEC) * 100}%`,
                      backgroundColor: timeLeft <= 10 ? 'var(--accent-rose)' : 'var(--accent-amber)',
                    }}
                  />
                </div>
              </div>

              <div
                className="rounded-[26px] py-10 px-4 sm:px-6 text-center transition-colors duration-200 min-w-0"
                style={{
                  backgroundColor:
                    lastFlash === 'ok'
                      ? 'var(--accent-emerald-soft)'
                      : lastFlash === 'err'
                      ? 'var(--accent-rose-soft)'
                      : 'var(--bg-inset)',
                  border:
                    lastFlash === 'ok'
                      ? '1px solid var(--accent-emerald)'
                      : lastFlash === 'err'
                      ? '1px solid var(--accent-rose)'
                      : '1px solid var(--border-subtle)',
                }}
              >
                <p
                  className="font-mono-num text-3xl sm:text-6xl font-semibold tracking-tight break-words"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {sprintProblem.prompt}
                </p>

                <form onSubmit={handleSprintSubmit} className="mt-6 w-full max-w-xs mx-auto flex gap-2 min-w-0">
                  <input
                    ref={sprintInputRef}
                    type="text"
                    inputMode="decimal"
                    value={sprintInput}
                    onChange={(e) => setSprintInput(e.target.value)}
                    placeholder="Enter para enviar"
                    aria-label="Respuesta rápida del sprint"
                    className="liquid-glass min-w-0 flex-1 h-12 px-4 rounded-full font-mono-num text-base font-medium text-center outline-none"
                    style={{ color: 'var(--text-primary)' }}
                  />
                  <button
                    type="submit"
                    className="h-12 min-h-[48px] px-5 rounded-full text-sm font-semibold text-white cursor-pointer shrink-0"
                    style={{ backgroundColor: 'var(--accent-amber)' }}
                  >
                    OK
                  </button>
                </form>
              </div>
            </div>
          )}

          {sprintPhase === 'finished' && (
            <div className="space-y-6 anim-slide">
              <div className="text-center space-y-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    color: 'var(--accent-amber)',
                  }}
                >
                  <Trophy className="w-3.5 h-3.5" />
                  Sprint finalizado
                </span>
                <h2 className="font-display text-3xl font-semibold" style={{ color: 'var(--text-primary)' }}>
                  {sprintScore} puntos
                </h2>
                {sprintScore >= sprintBest && sprintScore > 0 && (
                  <p className="text-xs font-medium" style={{ color: 'var(--accent-emerald)' }}>
                    Nuevo récord personal
                  </p>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="liquid-glass-inset rounded-[22px] p-4 text-center">
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>Aciertos</span>
                  <span className="font-mono-num text-xl font-semibold mt-1 block" style={{ color: 'var(--text-primary)' }}>
                    {sprintCorrect}/{sprintAttempts}
                  </span>
                </div>
                <div className="liquid-glass-inset rounded-[22px] p-4 text-center">
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>Precisión</span>
                  <span className="font-mono-num text-xl font-semibold mt-1 block" style={{ color: 'var(--accent-emerald)' }}>
                    {sprintAccuracy}%
                  </span>
                </div>
                <div className="liquid-glass-inset rounded-[22px] p-4 text-center">
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>Velocidad</span>
                  <span className="font-mono-num text-xl font-semibold mt-1 block" style={{ color: 'var(--accent-cyan)' }}>
                    {sprintAvgMs} ms
                  </span>
                </div>
                <div className="liquid-glass-inset rounded-[22px] p-4 text-center">
                  <span className="text-[11px] block" style={{ color: 'var(--text-muted)' }}>Récord</span>
                  <span className="font-mono-num text-xl font-semibold mt-1 block" style={{ color: 'var(--accent-amber)' }}>
                    {Math.max(sprintBest, sprintScore)} pts
                  </span>
                </div>
              </div>

              {sprintMistakes.length > 0 && (
                <div className="space-y-3">
                  <h3 className="font-display text-base font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Repasa tus fallos ({sprintMistakes.length})
                  </h3>
                  <div className="space-y-2">
                    {sprintMistakes.map((mistake, idx) => {
                      const method = getMethodById(mistake.methodId);
                      return (
                        <div
                          key={idx}
                          className="liquid-glass-inset rounded-[18px] p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex flex-wrap items-center gap-3 text-sm">
                            <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                              {mistake.prompt}
                            </span>
                            <span className="font-mono-num text-xs line-through" style={{ color: 'var(--accent-rose)' }}>
                              {mistake.userAnswer}
                            </span>
                            <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--accent-emerald)' }}>
                              = {mistake.correctAnswer}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenInLab(mistake.methodId)}
                            className="liquid-glass-pill min-h-[40px] px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            <Compass className="w-3.5 h-3.5" />
                            Ver {method?.shortName ?? 'método'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={startSprint}
                  className="h-11 px-6 rounded-full inline-flex items-center gap-2 text-sm font-medium text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-amber)' }}
                >
                  <RotateCcw className="w-4 h-4" />
                  Otro Sprint
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
