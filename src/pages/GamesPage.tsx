import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Eye,
  EyeOff,
  Flame,
  Gamepad2,
  GitCompareArrows,
  Link2,
  Play,
  Radar,
  RefreshCw,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import {
  diagnoseError,
  generateCompareDuelRound,
  generateEstimationRound,
  generateFlashMentalRound,
  generateStrategyMatchBoard,
  getMethodById,
  getPillarById,
} from '../engine';
import { VisualizerRenderer } from '../visualizers/VisualizerRenderer';
import { useProgressStore } from '../store/useProgressStore';
import type {
  CompareDuelRound,
  Difficulty,
  ErrorDiagnosis,
  EstimationRound,
  GameId,
  GeneratedDrillProblem,
  MatchPairItem,
  MethodId,
  MethodTrace,
} from '../types/math';

export interface GamesPageProps {
  onOpenInLab: (methodId: MethodId) => void;
}

interface GameTabMeta {
  id: GameId;
  title: string;
  shortTitle: string;
  mechanic: string;
  icon: LucideIcon;
  accent: string;
  soft: string;
}

const GAME_TABS: GameTabMeta[] = [
  {
    id: 'flash-mental',
    title: 'Flash Mental',
    shortTitle: 'Flash',
    mechanic: 'Retén la cuenta antes de ocultarse',
    icon: Eye,
    accent: 'var(--accent-cyan)',
    soft: 'var(--accent-cyan-soft)',
  },
  {
    id: 'estimation-radar',
    title: 'Radar de Estimación',
    shortTitle: 'Radar',
    mechanic: 'Aproxima rápido en 12 segundos',
    icon: Radar,
    accent: 'var(--accent-emerald)',
    soft: 'var(--accent-emerald-soft)',
  },
  {
    id: 'strategy-match',
    title: 'Match de Estrategias',
    shortTitle: 'Match',
    mechanic: 'Une 6 operaciones con su atajo',
    icon: Link2,
    accent: 'var(--accent-violet)',
    soft: 'var(--accent-violet-soft)',
  },
  {
    id: 'quick-compare',
    title: 'Duelo de Comparación',
    shortTitle: 'Duelo',
    mechanic: 'Decide al instante < , = o >',
    icon: GitCompareArrows,
    accent: 'var(--accent-amber)',
    soft: 'var(--accent-amber-soft)',
  },
];

const FLASH_SPEEDS = [
  { label: '1.0s', ms: 1000 },
  { label: '1.5s', ms: 1500 },
  { label: '2.5s', ms: 2500 },
  { label: '4.0s', ms: 4000 },
] as const;

const DIFFICULTY_OPTIONS: Array<{ value: Difficulty | 'mixed'; label: string }> = [
  { value: 'mixed', label: 'Mixto' },
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 4, label: '4' },
  { value: 5, label: '5' },
];

const ESTIMATION_TIME_SEC = 12;

function parseNumericInput(raw: string): number | null {
  const cleaned = raw
    .trim()
    .replace(/−/g, '-')
    .replace(/\s+/g, '')
    .replace(/%$/, '')
    .replace(',', '.');
  if (!cleaned) return null;
  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return null;
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return null;
    return num / den;
  }
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function formatEs(n: number, maxFrac = 2): string {
  return new Intl.NumberFormat('es-ES', { maximumFractionDigits: maxFrac }).format(n);
}

function formatElapsedSec(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  return mins > 0 ? `${mins}:${String(rem).padStart(2, '0')}` : `${rem}s`;
}

function shuffleItems<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function speakPromptEs(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const spoken = text
      .replace(/×/g, ' por ')
      .replace(/÷/g, ' entre ')
      .replace(/−/g, ' menos ')
      .replace(/√/g, ' raíz cuadrada de ')
      .replace(/∛/g, ' raíz cúbica de ')
      .replace(/²/g, ' al cuadrado ')
      .replace(/\^/g, ' elevado a ');
    const utter = new SpeechSynthesisUtterance(spoken);
    utter.lang = 'es-ES';
    utter.rate = 1.0;
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    return false;
  }
}

/* ============================================================================
 * 1. Flash Mental
 * ========================================================================== */
const FlashMentalGame: React.FC<{ onOpenInLab: (methodId: MethodId) => void }> = ({
  onOpenInLab,
}) => {
  const { state, recordAnswer, recordGameResult } = useProgressStore();
  const [speedMs, setSpeedMs] = useState<number>(2500);
  const [voiceMode, setVoiceMode] = useState(false);
  const [voiceSupported] = useState(
    () => typeof window !== 'undefined' && 'speechSynthesis' in window,
  );

  const [round, setRound] = useState<GeneratedDrillProblem | null>(null);
  const [phase, setPhase] = useState<'idle' | 'showing' | 'input' | 'feedback'>('idle');
  const [progressPct, setProgressPct] = useState(100);
  const [peeked, setPeeked] = useState(false);
  const [answerText, setAnswerText] = useState('');
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [pointsEarned, setPointsEarned] = useState(0);
  const [diagnosis, setDiagnosis] = useState<ErrorDiagnosis | null>(null);
  const [showViz, setShowViz] = useState(false);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const roundStartRef = useRef<number>(Date.now());
  const hideTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const clearTimers = useCallback(() => {
    if (hideTimerRef.current !== null) {
      window.clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearTimers();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [clearTimers]);

  const startFlashWindow = useCallback(
    (durationMs: number, problemPrompt: string, speakNow: boolean) => {
      clearTimers();
      setPhase('showing');
      setProgressPct(100);
      const started = performance.now();

      if (speakNow && voiceSupported) {
        speakPromptEs(problemPrompt);
      }

      const tick = (now: number) => {
        const elapsed = now - started;
        const pct = Math.max(0, 100 - (elapsed / durationMs) * 100);
        setProgressPct(pct);
        if (elapsed < durationMs) {
          rafRef.current = window.requestAnimationFrame(tick);
        }
      };
      rafRef.current = window.requestAnimationFrame(tick);

      hideTimerRef.current = window.setTimeout(() => {
        setProgressPct(0);
        setPhase('input');
        roundStartRef.current = Date.now();
        window.requestAnimationFrame(() => inputRef.current?.focus());
      }, durationMs);
    },
    [clearTimers, voiceSupported],
  );

  const handleNextRound = useCallback(() => {
    const next = generateFlashMentalRound(state.eloRating, voiceMode);
    setRound(next);
    setPeeked(false);
    setAnswerText('');
    setIsCorrect(null);
    setPointsEarned(0);
    setDiagnosis(null);
    setShowViz(false);
    startFlashWindow(speedMs, next.prompt, voiceMode);
  }, [speedMs, startFlashWindow, state.eloRating, voiceMode]);

  const handlePeekAgain = () => {
    if (!round || phase !== 'input') return;
    setPeeked(true);
    startFlashWindow(Math.max(1000, Math.round(speedMs * 0.85)), round.prompt, voiceMode);
  };

  const handleSubmit = (event?: React.FormEvent) => {
    event?.preventDefault();
    if (!round || phase !== 'input') return;

    const parsed = parseNumericInput(answerText);
    if (parsed === null) return;

    const elapsedMs = Math.max(200, Date.now() - roundStartRef.current);
    const tol = Math.max(round.tolerance ?? 0.01, 0.01);
    const correct = Math.abs(parsed - round.answer) <= tol;

    const basePts = speedMs <= 1000 ? 150 : speedMs <= 1500 ? 120 : speedMs <= 2500 ? 100 : 80;
    const rawPts = correct ? Math.round((peeked ? basePts * 0.5 : basePts) + Math.min(50, streak * 10)) : 0;

    const nextScore = score + rawPts;
    const nextStreak = correct ? streak + 1 : 0;
    const nextBestStreak = Math.max(bestSessionStreak, nextStreak);
    const nextRounds = roundsPlayed + 1;
    const nextCorrect = correctCount + (correct ? 1 : 0);

    setIsCorrect(correct);
    setPointsEarned(rawPts);
    setScore(nextScore);
    setStreak(nextStreak);
    setBestSessionStreak(nextBestStreak);
    setRoundsPlayed(nextRounds);
    setCorrectCount(nextCorrect);
    setPhase('feedback');

    if (!correct) {
      setDiagnosis(
        diagnoseError({
          methodId: round.methodId,
          inputs: round.inputs,
          submitted: parsed,
          expected: round.answer,
        }),
      );
    } else {
      setDiagnosis(null);
    }

    recordAnswer({
      methodId: round.methodId,
      correct,
      timeMs: elapsedMs,
      mode: 'game',
      xpBonus: correct ? (peeked ? 4 : 10) : 0,
    });

    recordGameResult({
      gameId: 'flash-mental',
      score: nextScore,
      streak: nextBestStreak,
      xpEarned: correct ? (peeked ? 8 : 16) : 2,
      questions: 1,
      correct: correct ? 1 : 0,
      avgTimeMs: elapsedMs,
    });
  };

  const trace: MethodTrace | null = useMemo(() => {
    if (!round || !showViz) return null;
    try {
      return getMethodById(round.methodId).solve(round.inputs);
    } catch {
      return null;
    }
  }, [round, showViz]);

  const methodInfo = useMemo(
    () => (round ? getMethodById(round.methodId) : null),
    [round],
  );
  const pillarInfo = useMemo(
    () => (methodInfo ? getPillarById(methodInfo.pillar) : null),
    [methodInfo],
  );

  return (
    <div className="space-y-5">
      {/* Barra de configuración y marcador */}
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className="mr-1 text-xs font-semibold"
            style={{ color: 'var(--text-secondary)' }}
          >
            Exposición:
          </span>
          {FLASH_SPEEDS.map((opt) => {
            const active = speedMs === opt.ms;
            return (
              <button
                key={opt.ms}
                type="button"
                onClick={() => setSpeedMs(opt.ms)}
                className="liquid-glass-pill font-mono-num inline-flex min-h-[38px] items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  color: active ? 'var(--accent-cyan)' : 'var(--text-secondary)',
                  background: active ? 'var(--accent-cyan-soft)' : undefined,
                  borderColor: active
                    ? 'color-mix(in srgb, var(--accent-cyan) 44%, var(--glass-edge))'
                    : 'var(--glass-edge)',
                }}
              >
                {opt.label}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setVoiceMode((prev) => !prev)}
            disabled={!voiceSupported}
            title={
              voiceSupported
                ? 'Dicta la operación en español (es-ES) al mostrarla'
                : 'Tu navegador no soporta síntesis de voz'
            }
            className="liquid-glass-pill inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
            style={{
              color: voiceMode ? 'var(--accent-emerald)' : 'var(--text-secondary)',
              background: voiceMode ? 'var(--accent-emerald-soft)' : undefined,
              borderColor: voiceMode
                ? 'color-mix(in srgb, var(--accent-emerald) 44%, var(--glass-edge))'
                : 'var(--glass-edge)',
            }}
          >
            {voiceMode ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
            <span>{voiceSupported ? 'Modo Voz' : 'Voz no disponible'}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Pts: <span style={{ color: 'var(--accent-cyan)' }}>{score}</span>
          </span>
          <span
            className="liquid-glass-inset font-mono-num inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            <Flame className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
            {streak}
          </span>
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            {correctCount}/{roundsPlayed}
          </span>
        </div>
      </div>

      {/* Escenario principal */}
      <div className="liquid-glass-strong min-w-0 rounded-[32px] p-4.5 sm:p-8">
        {phase === 'idle' && (
          <div className="flex flex-col items-center py-6 text-center sm:py-10">
            <div
              className="flex h-16 w-16 items-center justify-center rounded-3xl"
              style={{
                backgroundColor: 'var(--accent-cyan-soft)',
                border: '1px solid color-mix(in srgb, var(--accent-cyan) 28%, transparent)',
                color: 'var(--accent-cyan)',
              }}
            >
              <Eye className="h-8 w-8" />
            </div>
            <h2
              className="font-display mt-5 text-2xl font-bold sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Entrena tu memoria de trabajo
            </h2>
            <p
              className="mt-2 max-w-lg text-sm leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              La operación aparecerá durante{' '}
              <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
                {(speedMs / 1000).toFixed(1)}s
              </strong>{' '}
              adaptada a tu Elo actual (
              <span className="font-mono-num font-semibold">{state.eloRating}</span>) y luego se
              ocultará para que calcules de memoria.
            </p>
            <button
              type="button"
              onClick={handleNextRound}
              className="mt-6 inline-flex items-center gap-2 rounded-full px-7 py-3 text-sm font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-cyan)',
                boxShadow: '0 8px 24px rgba(0, 102, 204, 0.28)',
              }}
            >
              <Play className="h-4 w-4" />
              <span>Empezar Flash Mental</span>
            </button>
          </div>
        )}

        {phase === 'showing' && round && (
          <div className="py-8 text-center">
            <p
              className="text-xs font-semibold tracking-[0.16em] uppercase"
              style={{ color: 'var(--accent-cyan)' }}
            >
              Memoriza la operación
            </p>
            <div
              className="font-mono-num my-8 break-words text-4xl font-bold tracking-tight sm:text-6xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {round.prompt}
            </div>
            <div className="liquid-glass-inset mx-auto h-3 w-full max-w-md overflow-hidden rounded-full p-0.5">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${progressPct}%`,
                  background: 'linear-gradient(90deg, var(--accent-cyan), var(--accent-violet))',
                }}
              />
            </div>
          </div>
        )}

        {phase === 'input' && round && (
          <div className="mx-auto max-w-lg py-6 text-center">
            <div
              className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--bg-inset)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-muted)',
              }}
            >
              <EyeOff className="h-5 w-5" />
            </div>
            <p
              className="font-display mt-3 text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              ¿Cuál es el resultado?
            </p>
            {peeked && (
              <p className="mt-1 text-xs font-medium" style={{ color: 'var(--accent-amber)' }}>
                Vista repetida activada (−50% pts en esta ronda)
              </p>
            )}

            <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
              <input
                ref={inputRef}
                type="text"
                inputMode="decimal"
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                placeholder={round.answerHint ?? 'Escribe tu respuesta'}
                className="liquid-glass-inset font-mono-num min-h-[44px] flex-1 rounded-full px-5 py-3 text-center text-base font-semibold focus:outline-none focus-visible:ring-2 sm:text-lg"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-full px-6 py-3 text-sm font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-cyan)',
                  boxShadow: '0 6px 18px rgba(0, 102, 204, 0.24)',
                }}
              >
                Comprobar
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={handlePeekAgain}
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--accent-amber)' }}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Ver de nuevo (−50% pts)</span>
              </button>
              {voiceMode && voiceSupported && (
                <button
                  type="button"
                  onClick={() => speakPromptEs(round.prompt)}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ color: 'var(--accent-emerald)' }}
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  <span>Escuchar otra vez</span>
                </button>
              )}
            </div>
          </div>
        )}

        {phase === 'feedback' && round && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: isCorrect
                      ? 'var(--accent-emerald-soft)'
                      : 'var(--accent-rose-soft)',
                    color: isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                  }}
                >
                  {isCorrect ? (
                    <CheckCircle2 className="h-6 w-6" />
                  ) : (
                    <XCircle className="h-6 w-6" />
                  )}
                </div>
                <div>
                  <p
                    className="text-xs font-semibold tracking-[0.14em] uppercase"
                    style={{ color: isCorrect ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}
                  >
                    {isCorrect ? `Correcto · +${pointsEarned} pts` : 'Respuesta incorrecta'}
                  </p>
                  <h3
                    className="font-mono-num mt-1 text-2xl font-bold sm:text-3xl"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {round.prompt} = {round.formattedAnswer}
                  </h3>
                  <p className="mt-1 text-xs" style={{ color: 'var(--text-secondary)' }}>
                    Tu respuesta:{' '}
                    <span className="font-mono-num font-semibold">{answerText || '—'}</span>
                    {methodInfo && pillarInfo && (
                      <>
                        {' · '}Método:{' '}
                        <span className="font-semibold" style={{ color: pillarInfo.color }}>
                          {methodInfo.name}
                        </span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onOpenInLab(round.methodId)}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Ver en Lab</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleNextRound}
                  className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-cyan)',
                    boxShadow: '0 4px 14px rgba(0, 102, 204, 0.24)',
                  }}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Siguiente cuenta</span>
                </button>
              </div>
            </div>

            {diagnosis && (
              <div
                className="liquid-glass-inset rounded-2xl p-4"
                style={{
                  borderColor: 'color-mix(in srgb, var(--accent-rose) 32%, var(--border-subtle))',
                }}
              >
                <div className="flex items-start gap-2.5">
                  <AlertCircle
                    className="mt-0.5 h-4.5 w-4.5 shrink-0"
                    style={{ color: 'var(--accent-rose)' }}
                  />
                  <div className="text-xs leading-relaxed">
                    <p className="font-display text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                      {diagnosis.headline}
                    </p>
                    <p className="mt-1" style={{ color: 'var(--text-secondary)' }}>
                      {diagnosis.explanation}
                    </p>
                    <p className="mt-1.5 font-medium" style={{ color: 'var(--accent-amber)' }}>
                      Consejo: {diagnosis.tip}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <button
                type="button"
                onClick={() => setShowViz((prev) => !prev)}
                className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--text-secondary)' }}
              >
                {showViz ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                <span>{showViz ? 'Ocultar explicación visual' : 'Ver explicación visual paso a paso'}</span>
              </button>

              {showViz && trace && (
                <div className="liquid-glass-inset mt-3 overflow-hidden rounded-3xl p-4">
                  <VisualizerRenderer
                    visual={trace.visual}
                    activeStep={Math.max(0, trace.steps.length - 1)}
                    totalSteps={trace.steps.length}
                    problemText={trace.problemText}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 2. Radar de Estimación
 * ========================================================================== */
const EstimationRadarGame: React.FC<{ onOpenInLab: (methodId: MethodId) => void }> = ({
  onOpenInLab,
}) => {
  const { recordGameResult } = useProgressStore();
  const [difficulty, setDifficulty] = useState<Difficulty | 'mixed'>('mixed');
  const [round, setRound] = useState<EstimationRound>(() => generateEstimationRound('mixed'));
  const [guess, setGuess] = useState<number>(() =>
    Number(((round.minSlider + round.maxSlider) / 2).toFixed(round.step < 1 ? 1 : 0)),
  );
  const [guessText, setGuessText] = useState<string>('');
  const [timeLeft, setTimeLeft] = useState<number>(ESTIMATION_TIME_SEC);
  const [phase, setPhase] = useState<'playing' | 'feedback'>('playing');
  const [errorPct, setErrorPct] = useState<number>(0);
  const [roundPts, setRoundPts] = useState<number>(0);

  const [totalScore, setTotalScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);

  const startedAtRef = useRef<number>(Date.now());
  const submittedRef = useRef<boolean>(false);

  const startRound = useCallback((diff: Difficulty | 'mixed') => {
    const next = generateEstimationRound(diff);
    const mid = Number(((next.minSlider + next.maxSlider) / 2).toFixed(next.step < 1 ? 1 : 0));
    submittedRef.current = false;
    setRound(next);
    setGuess(mid);
    setGuessText(String(mid));
    setTimeLeft(ESTIMATION_TIME_SEC);
    setPhase('playing');
    setErrorPct(0);
    setRoundPts(0);
    startedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    startRound(difficulty);
  }, [difficulty, startRound]);

  const finishRound = useCallback(
    (submittedValue: number, timedOut = false) => {
      if (submittedRef.current) return;
      submittedRef.current = true;

      const exact = round.exactAnswer;
      const pct = exact === 0 ? Math.abs(submittedValue) * 100 : (Math.abs(submittedValue - exact) / Math.abs(exact)) * 100;
      const roundedPct = Number(pct.toFixed(1));

      let pts = 0;
      if (!timedOut) {
        if (pct < 2) pts = 100;
        else if (pct < 5) pts = 75;
        else if (pct < 10) pts = 50;
        else if (pct < 20) pts = 25;
      }

      const success = pts >= 50;
      const nextScore = totalScore + pts;
      const nextStreak = success ? streak + 1 : 0;
      const nextBestStreak = Math.max(bestSessionStreak, nextStreak);
      const elapsedMs = Math.max(300, Date.now() - startedAtRef.current);

      setErrorPct(roundedPct);
      setRoundPts(pts);
      setTotalScore(nextScore);
      setStreak(nextStreak);
      setBestSessionStreak(nextBestStreak);
      setRoundsPlayed((prev) => prev + 1);
      setPhase('feedback');

      recordGameResult({
        gameId: 'estimation-radar',
        score: nextScore,
        streak: nextBestStreak,
        xpEarned: pts >= 75 ? 18 : pts >= 25 ? 10 : 2,
        questions: 1,
        correct: success ? 1 : 0,
        avgTimeMs: elapsedMs,
      });
    },
    [bestSessionStreak, recordGameResult, round.exactAnswer, streak, totalScore],
  );

  useEffect(() => {
    if (phase !== 'playing') return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0.1) {
          window.clearInterval(interval);
          finishRound(guess, true);
          return 0;
        }
        return Number(Math.max(0, prev - 0.1).toFixed(1));
      });
    }, 100);
    return () => window.clearInterval(interval);
  }, [finishRound, guess, phase]);

  const span = Math.max(1e-6, round.maxSlider - round.minSlider);
  const guessRatio = Math.min(100, Math.max(0, ((guess - round.minSlider) / span) * 100));
  const exactRatio = Math.min(100, Math.max(0, ((round.exactAnswer - round.minSlider) / span) * 100));

  const accuracyTone =
    roundPts >= 100
      ? 'var(--accent-emerald)'
      : roundPts >= 75
        ? 'var(--accent-cyan)'
        : roundPts >= 50
          ? 'var(--accent-amber)'
          : 'var(--accent-rose)';

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Dificultad:
          </span>
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => setDifficulty(opt.value)}
                className="liquid-glass-pill font-mono-num inline-flex min-h-[38px] items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  color: active ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                  background: active ? 'var(--accent-emerald-soft)' : undefined,
                  borderColor: active
                    ? 'color-mix(in srgb, var(--accent-emerald) 44%, var(--glass-edge))'
                    : 'var(--glass-edge)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Pts: <span style={{ color: 'var(--accent-emerald)' }}>{totalScore}</span>
          </span>
          <span
            className="liquid-glass-inset font-mono-num inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            <Flame className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
            {streak}
          </span>
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            Ronda {roundsPlayed + (phase === 'playing' ? 1 : 0)}
          </span>
        </div>
      </div>

      <div className="liquid-glass-strong min-w-0 rounded-[32px] p-4.5 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium" style={{ color: 'var(--text-secondary)' }}>
            {round.prompt}
          </p>
          <span
            className="liquid-glass-inset font-mono-num inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold"
            style={{
              color: timeLeft <= 3 ? 'var(--accent-rose)' : 'var(--text-primary)',
            }}
          >
            <Clock className="h-3.5 w-3.5" />
            {timeLeft.toFixed(1)}s
          </span>
        </div>

        <div className="liquid-glass-inset mt-3 h-2 w-full overflow-hidden rounded-full p-0.5">
          <div
            className="h-full rounded-full transition-all duration-100"
            style={{
              width: `${(timeLeft / ESTIMATION_TIME_SEC) * 100}%`,
              background:
                timeLeft <= 3
                  ? 'var(--accent-rose)'
                  : 'linear-gradient(90deg, var(--accent-emerald), var(--accent-cyan))',
            }}
          />
        </div>

        <div className="my-7 text-center">
          <p
            className="font-mono-num text-4xl font-bold tracking-tight sm:text-5xl"
            style={{ color: 'var(--text-primary)' }}
          >
            {round.expression}
          </p>
          <p className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>
            &lt;2% = 100 pts · &lt;5% = 75 pts · &lt;10% = 50 pts · &lt;20% = 25 pts
          </p>
        </div>

        {phase === 'playing' ? (
          <div className="mx-auto max-w-xl space-y-5">
            <div className="liquid-glass-inset rounded-3xl p-5">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {formatEs(round.minSlider, 1)}
                </span>
                <span
                  className="font-mono-num text-xl font-bold"
                  style={{ color: 'var(--accent-emerald)' }}
                >
                  {formatEs(guess, round.step < 1 ? 1 : 0)}
                  {round.unit ? ` ${round.unit}` : ''}
                </span>
                <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {formatEs(round.maxSlider, 1)}
                </span>
              </div>

              <input
                type="range"
                min={round.minSlider}
                max={round.maxSlider}
                step={round.step}
                value={guess}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setGuess(val);
                  setGuessText(String(val));
                }}
                aria-label="Estimación con deslizador"
                className="w-full cursor-pointer"
              />
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const parsed = parseNumericInput(guessText);
                finishRound(parsed ?? guess, false);
              }}
              className="flex flex-col gap-3 sm:flex-row"
            >
              <input
                type="text"
                inputMode="decimal"
                value={guessText}
                onChange={(e) => {
                  setGuessText(e.target.value);
                  const parsed = parseNumericInput(e.target.value);
                  if (parsed !== null) {
                    setGuess(Math.min(round.maxSlider, Math.max(round.minSlider, parsed)));
                  }
                }}
                placeholder="Ajusta o escribe tu estimación"
                className="liquid-glass-inset font-mono-num min-h-[44px] flex-1 rounded-full px-5 py-3 text-center text-base font-semibold focus:outline-none focus-visible:ring-2"
                style={{ color: 'var(--text-primary)' }}
              />
              <button
                type="submit"
                className="min-h-[44px] rounded-full px-7 py-3 text-sm font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-emerald)',
                  boxShadow: '0 6px 18px rgba(15, 118, 110, 0.25)',
                }}
              >
                Fijar estimación
              </button>
            </form>
          </div>
        ) : (
          <div className="mx-auto max-w-2xl space-y-5">
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="liquid-glass-inset min-w-0 rounded-2xl p-4 text-center">
                <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Tu estimación
                </p>
                <p
                  className="font-mono-num mt-1 text-2xl font-bold"
                  style={{ color: 'var(--accent-cyan)' }}
                >
                  {formatEs(parseNumericInput(guessText) ?? guess, 2)}
                </p>
              </div>
              <div className="liquid-glass-inset min-w-0 rounded-2xl p-4 text-center">
                <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Valor exacto
                </p>
                <p
                  className="font-mono-num mt-1 text-2xl font-bold"
                  style={{ color: 'var(--accent-emerald)' }}
                >
                  {formatEs(round.exactAnswer, 2)}
                </p>
              </div>
              <div className="liquid-glass-inset min-w-0 rounded-2xl p-4 text-center">
                <p className="text-[11px] font-medium" style={{ color: 'var(--text-muted)' }}>
                  Error / Puntos
                </p>
                <p className="font-mono-num mt-1 text-2xl font-bold" style={{ color: accuracyTone }}>
                  {formatEs(errorPct, 1)}% · +{roundPts}
                </p>
              </div>
            </div>

            {/* Barra visual SVG comparando estimación vs exacto */}
            <div className="liquid-glass-inset rounded-3xl p-5">
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-semibold" style={{ color: 'var(--text-primary)' }}>
                  Comparativa visual en el rango
                </span>
                <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                  {formatEs(round.minSlider, 1)} — {formatEs(round.maxSlider, 1)}
                </span>
              </div>
              <svg viewBox="0 0 600 76" className="h-auto w-full" role="img" aria-label="Comparación entre tu estimación y el valor exacto">
                <rect x="20" y="34" width="560" height="8" rx="4" fill="var(--border-strong)" />
                <line
                  x1={20 + (guessRatio / 100) * 560}
                  x2={20 + (exactRatio / 100) * 560}
                  y1="38"
                  y2="38"
                  stroke={accuracyTone}
                  strokeWidth="8"
                  strokeLinecap="round"
                  opacity="0.7"
                />
                <circle
                  cx={20 + (exactRatio / 100) * 560}
                  cy="38"
                  r="8"
                  fill="var(--accent-emerald)"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  x={20 + (exactRatio / 100) * 560}
                  y="18"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--accent-emerald)"
                  className="font-mono-num"
                >
                  Exacto ({formatEs(round.exactAnswer, 2)})
                </text>
                <circle
                  cx={20 + (guessRatio / 100) * 560}
                  cy="38"
                  r="8"
                  fill="var(--accent-cyan)"
                  stroke="#ffffff"
                  strokeWidth="2.5"
                />
                <text
                  x={20 + (guessRatio / 100) * 560}
                  y="68"
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="var(--accent-cyan)"
                  className="font-mono-num"
                >
                  Tú ({formatEs(parseNumericInput(guessText) ?? guess, 2)})
                </text>
              </svg>
            </div>

            <div className="liquid-glass rounded-2xl p-4 text-sm leading-relaxed">
              <span
                className="mr-1.5 text-[11px] font-semibold tracking-[0.12em] uppercase"
                style={{ color: 'var(--accent-emerald)' }}
              >
                Truco mental:
              </span>
              <span style={{ color: 'var(--text-primary)' }}>{round.mentalTrick}</span>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => onOpenInLab(round.methodId)}
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                <span>Ver en Lab</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => startRound(difficulty)}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white transition-transform active:scale-[0.98] cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-emerald)',
                  boxShadow: '0 4px 14px rgba(15, 118, 110, 0.24)',
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Nueva estimación</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 3. Match de Estrategias
 * ========================================================================== */
const StrategyMatchGame: React.FC<{ onOpenInLab: (methodId: MethodId) => void }> = ({
  onOpenInLab,
}) => {
  const { recordGameResult } = useProgressStore();
  const [boardSeed, setBoardSeed] = useState(1);
  const [pairs, setPairs] = useState<MatchPairItem[]>(() => generateStrategyMatchBoard(6));
  const [leftOrder, setLeftOrder] = useState<MatchPairItem[]>([]);
  const [rightOrder, setRightOrder] = useState<MatchPairItem[]>([]);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matchedIds, setMatchedIds] = useState<Set<string>>(() => new Set());
  const [wrongPair, setWrongPair] = useState<{ left: string; right: string } | null>(null);

  const [errors, setErrors] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [completed, setCompleted] = useState(false);
  const [finalScore, setFinalScore] = useState(0);

  const initBoard = useCallback(() => {
    const fresh = generateStrategyMatchBoard(6);
    setPairs(fresh);
    setLeftOrder(shuffleItems(fresh));
    setRightOrder(shuffleItems(fresh));
    setSelectedLeft(null);
    setSelectedRight(null);
    setMatchedIds(new Set());
    setWrongPair(null);
    setErrors(0);
    setCombo(0);
    setBestCombo(0);
    setElapsedSec(0);
    setCompleted(false);
    setFinalScore(0);
    setBoardSeed((prev) => prev + 1);
  }, []);

  useEffect(() => {
    initBoard();
  }, [initBoard]);

  useEffect(() => {
    if (completed) return;
    const id = window.setInterval(() => setElapsedSec((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [completed]);

  const evaluateSelection = useCallback(
    (leftId: string, rightId: string) => {
      if (leftId === rightId) {
        const nextMatched = new Set(matchedIds);
        nextMatched.add(leftId);
        const nextCombo = combo + 1;
        const nextBestCombo = Math.max(bestCombo, nextCombo);

        setMatchedIds(nextMatched);
        setSelectedLeft(null);
        setSelectedRight(null);
        setCombo(nextCombo);
        setBestCombo(nextBestCombo);

        if (nextMatched.size === pairs.length) {
          setCompleted(true);
          const computedScore = Math.max(
            50,
            600 + nextBestCombo * 40 - errors * 45 - Math.max(0, elapsedSec - 10) * 4,
          );
          setFinalScore(computedScore);
          recordGameResult({
            gameId: 'strategy-match',
            score: computedScore,
            streak: nextBestCombo,
            xpEarned: Math.max(18, Math.round(computedScore / 20)),
            questions: pairs.length,
            correct: pairs.length,
            avgTimeMs: Math.round((elapsedSec * 1000) / Math.max(1, pairs.length)),
          });
        }
      } else {
        setErrors((prev) => prev + 1);
        setCombo(0);
        setWrongPair({ left: leftId, right: rightId });
        window.setTimeout(() => {
          setWrongPair(null);
          setSelectedLeft(null);
          setSelectedRight(null);
        }, 480);
      }
    },
    [bestCombo, combo, elapsedSec, errors, matchedIds, pairs.length, recordGameResult],
  );

  const handleSelectLeft = (pairId: string) => {
    if (completed || matchedIds.has(pairId) || wrongPair) return;
    if (selectedLeft === pairId) {
      setSelectedLeft(null);
      return;
    }
    setSelectedLeft(pairId);
    if (selectedRight) {
      evaluateSelection(pairId, selectedRight);
    }
  };

  const handleSelectRight = (pairId: string) => {
    if (completed || matchedIds.has(pairId) || wrongPair) return;
    if (selectedRight === pairId) {
      setSelectedRight(null);
      return;
    }
    setSelectedRight(pairId);
    if (selectedLeft) {
      evaluateSelection(selectedLeft, pairId);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className="liquid-glass-inset font-mono-num inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            <Clock className="h-3.5 w-3.5" style={{ color: 'var(--accent-violet)' }} />
            {formatElapsedSec(elapsedSec)}
          </span>
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--accent-emerald)' }}
          >
            {matchedIds.size}/{pairs.length} parejas
          </span>
          <span
            className="liquid-glass-inset font-mono-num inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            <Flame className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
            Combo ×{combo}
          </span>
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: errors > 0 ? 'var(--accent-rose)' : 'var(--text-muted)' }}
          >
            Errores: {errors}
          </span>
        </div>

        <button
          type="button"
          onClick={initBoard}
          className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
          style={{ color: 'var(--accent-violet)' }}
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Nuevo tablero infinito</span>
        </button>
      </div>

      <div className="liquid-glass-strong min-w-0 rounded-[32px] p-3.5 sm:p-7">
        <p className="mb-3 text-xs sm:mb-4" style={{ color: 'var(--text-secondary)' }}>
          Tablero #{boardSeed}: pulsa una operación a la izquierda y luego su atajo o equivalencia
          exacta a la derecha.
        </p>

        <div className="grid grid-cols-2 gap-2 sm:gap-4">
          {/* Izquierda: operaciones */}
          <div className="min-w-0 space-y-2 sm:space-y-3">
            <p
              className="text-[10px] font-semibold tracking-[0.12em] uppercase sm:text-[11px] sm:tracking-[0.14em]"
              style={{ color: 'var(--text-muted)' }}
            >
              Operación
            </p>
            {leftOrder.map((item) => {
              const matched = matchedIds.has(item.pairId);
              const isSelected = selectedLeft === item.pairId;
              const isWrong = wrongPair?.left === item.pairId;

              return (
                <button
                  key={`L_${item.pairId}`}
                  type="button"
                  disabled={matched}
                  onClick={() => handleSelectLeft(item.pairId)}
                  className="liquid-glass font-mono-num flex min-h-[60px] w-full min-w-0 items-center justify-between gap-1.5 rounded-2xl p-2.5 text-left text-[12px] leading-snug font-bold transition-all cursor-pointer disabled:cursor-default sm:gap-3 sm:p-3.5 sm:text-base"
                  style={{
                    color: matched
                      ? 'var(--accent-emerald)'
                      : isWrong
                        ? 'var(--accent-rose)'
                        : 'var(--text-primary)',
                    background: matched
                      ? 'var(--accent-emerald-soft)'
                      : isWrong
                        ? 'var(--accent-rose-soft)'
                        : isSelected
                          ? 'var(--accent-violet-soft)'
                          : undefined,
                    borderColor: matched
                      ? 'color-mix(in srgb, var(--accent-emerald) 45%, var(--glass-edge))'
                      : isWrong
                        ? 'color-mix(in srgb, var(--accent-rose) 50%, var(--glass-edge))'
                        : isSelected
                          ? 'color-mix(in srgb, var(--accent-violet) 52%, var(--glass-edge))'
                          : 'var(--glass-edge)',
                    opacity: matched ? 0.78 : 1,
                  }}
                >
                  <span className="min-w-0 break-words">{item.expression}</span>
                  {matched && <CheckCircle2 className="h-4 w-4 shrink-0 sm:h-4.5 sm:w-4.5" />}
                </button>
              );
            })}
          </div>

          {/* Derecha: atajos/equivalencias */}
          <div className="min-w-0 space-y-2 sm:space-y-3">
            <p
              className="text-[10px] font-semibold tracking-[0.12em] uppercase sm:text-[11px] sm:tracking-[0.14em]"
              style={{ color: 'var(--text-muted)' }}
            >
              Atajo<span className="hidden sm:inline"> y equivalencia</span>
            </p>
            {rightOrder.map((item) => {
              const matched = matchedIds.has(item.pairId);
              const isSelected = selectedRight === item.pairId;
              const isWrong = wrongPair?.right === item.pairId;

              return (
                <button
                  key={`R_${item.pairId}`}
                  type="button"
                  disabled={matched}
                  onClick={() => handleSelectRight(item.pairId)}
                  className="liquid-glass flex min-h-[60px] w-full min-w-0 items-center justify-between gap-1.5 rounded-2xl p-2.5 text-left transition-all cursor-pointer disabled:cursor-default sm:gap-3 sm:p-3.5"
                  style={{
                    background: matched
                      ? 'var(--accent-emerald-soft)'
                      : isWrong
                        ? 'var(--accent-rose-soft)'
                        : isSelected
                          ? 'var(--accent-violet-soft)'
                          : undefined,
                    borderColor: matched
                      ? 'color-mix(in srgb, var(--accent-emerald) 45%, var(--glass-edge))'
                      : isWrong
                        ? 'color-mix(in srgb, var(--accent-rose) 50%, var(--glass-edge))'
                        : isSelected
                          ? 'color-mix(in srgb, var(--accent-violet) 52%, var(--glass-edge))'
                          : 'var(--glass-edge)',
                    opacity: matched ? 0.78 : 1,
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <span
                      className="block break-words text-[10px] leading-tight font-semibold sm:text-[11px]"
                      style={{
                        color: matched
                          ? 'var(--accent-emerald)'
                          : isWrong
                            ? 'var(--accent-rose)'
                            : 'var(--accent-violet)',
                      }}
                    >
                      {item.strategyLabel}
                    </span>
                    <span
                      className="font-mono-num mt-0.5 block break-words text-[12px] leading-snug font-semibold sm:text-sm"
                      style={{
                        color: matched
                          ? 'var(--accent-emerald)'
                          : isWrong
                            ? 'var(--accent-rose)'
                            : 'var(--text-primary)',
                      }}
                    >
                      {item.equivalent}
                    </span>
                  </div>
                  {matched && (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 sm:h-4.5 sm:w-4.5"
                      style={{ color: 'var(--accent-emerald)' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {completed && (
          <div
            className="liquid-glass-inset mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5"
            style={{
              borderColor: 'color-mix(in srgb, var(--accent-emerald) 38%, var(--border-subtle))',
            }}
          >
            <div className="flex items-center gap-3.5">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--accent-emerald-soft)',
                  color: 'var(--accent-emerald)',
                }}
              >
                <Trophy className="h-6 w-6" />
              </div>
              <div>
                <p
                  className="font-display text-lg font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  ¡Tablero completado en {formatElapsedSec(elapsedSec)}!
                </p>
                <p className="font-mono-num text-xs" style={{ color: 'var(--text-secondary)' }}>
                  Puntuación: <strong style={{ color: 'var(--accent-emerald)' }}>{finalScore}</strong> ·
                  Mejor combo: ×{bestCombo} · Errores: {errors}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {pairs[0] && (
                <button
                  type="button"
                  onClick={() => onOpenInLab(pairs[0].methodId)}
                  className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <span>Explorar en Lab</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={initBoard}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-violet)',
                  boxShadow: '0 4px 14px rgba(79, 70, 229, 0.25)',
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Nuevo tablero</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * 4. Duelo de Comparación (< = >)
 * ========================================================================== */
const CompareDuelGame: React.FC<{ onOpenInLab: (methodId: MethodId) => void }> = ({
  onOpenInLab,
}) => {
  const { recordGameResult } = useProgressStore();
  const [difficulty, setDifficulty] = useState<Difficulty | 'mixed'>('mixed');
  const [round, setRound] = useState<CompareDuelRound>(() => generateCompareDuelRound('mixed'));
  const [picked, setPicked] = useState<'<' | '=' | '>' | null>(null);

  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [roundsPlayed, setRoundsPlayed] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);

  const startedAtRef = useRef<number>(Date.now());

  const nextRound = useCallback((diff: Difficulty | 'mixed') => {
    setRound(generateCompareDuelRound(diff));
    setPicked(null);
    startedAtRef.current = Date.now();
  }, []);

  useEffect(() => {
    nextRound(difficulty);
  }, [difficulty, nextRound]);

  const handleChoose = useCallback(
    (choice: '<' | '=' | '>') => {
      if (picked !== null) return;
      setPicked(choice);

      const isRight = choice === round.correctRelation;
      const elapsedMs = Math.max(200, Date.now() - startedAtRef.current);
      const nextStreak = isRight ? streak + 1 : 0;
      const multiplier = Math.min(4, 1 + Math.floor(streak / 3));
      const pts = isRight ? 50 * multiplier : 0;
      const nextScore = score + pts;
      const nextBestStreak = Math.max(bestSessionStreak, nextStreak);

      setScore(nextScore);
      setStreak(nextStreak);
      setBestSessionStreak(nextBestStreak);
      setRoundsPlayed((prev) => prev + 1);
      setCorrectCount((prev) => prev + (isRight ? 1 : 0));

      recordGameResult({
        gameId: 'quick-compare',
        score: nextScore,
        streak: nextBestStreak,
        xpEarned: isRight ? 8 + multiplier * 2 : 1,
        questions: 1,
        correct: isRight ? 1 : 0,
        avgTimeMs: elapsedMs,
      });
    },
    [bestSessionStreak, picked, recordGameResult, round.correctRelation, score, streak],
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (picked !== null) {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          nextRound(difficulty);
        }
        return;
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleChoose('<');
      } else if (event.key === 'ArrowDown' || event.key === '=') {
        event.preventDefault();
        handleChoose('=');
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleChoose('>');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [difficulty, handleChoose, nextRound, picked]);

  const multiplier = Math.min(4, 1 + Math.floor(streak / 3));
  const isRight = picked !== null && picked === round.correctRelation;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 sm:gap-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-semibold" style={{ color: 'var(--text-secondary)' }}>
            Dificultad:
          </span>
          {DIFFICULTY_OPTIONS.map((opt) => {
            const active = difficulty === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => setDifficulty(opt.value)}
                className="liquid-glass-pill font-mono-num inline-flex min-h-[38px] items-center justify-center rounded-full px-3.5 py-1.5 text-xs font-semibold cursor-pointer"
                style={{
                  color: active ? 'var(--accent-amber)' : 'var(--text-secondary)',
                  background: active ? 'var(--accent-amber-soft)' : undefined,
                  borderColor: active
                    ? 'color-mix(in srgb, var(--accent-amber) 44%, var(--glass-edge))'
                    : 'var(--glass-edge)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            Pts: <span style={{ color: 'var(--accent-amber)' }}>{score}</span>
          </span>
          <span
            className="liquid-glass-inset font-mono-num inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 font-semibold"
            style={{ color: 'var(--text-primary)' }}
          >
            <Flame className="h-3.5 w-3.5" style={{ color: 'var(--accent-amber)' }} />
            {streak} (×{multiplier})
          </span>
          <span
            className="liquid-glass-inset font-mono-num rounded-full px-3.5 py-1.5"
            style={{ color: 'var(--text-secondary)' }}
          >
            {correctCount}/{roundsPlayed}
          </span>
        </div>
      </div>

      <div className="liquid-glass-strong min-w-0 rounded-[32px] p-4.5 sm:p-8">
        <p className="text-center text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
          Atajos de teclado: <span className="font-mono-num font-semibold">←</span> (&lt;) ·{' '}
          <span className="font-mono-num font-semibold">↓</span> o{' '}
          <span className="font-mono-num font-semibold">=</span> (=) ·{' '}
          <span className="font-mono-num font-semibold">→</span> (&gt;)
        </p>

        {/* Placas gemelas enfrentadas */}
        <div className="mt-5 grid items-stretch gap-3 sm:mt-6 sm:gap-4 md:grid-cols-[1fr_auto_1fr]">
          <div className="liquid-glass flex min-w-0 flex-col items-center justify-center rounded-[28px] px-4 py-6 text-center sm:px-6 sm:py-8">
            <span
              className="text-[11px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Expresión A
            </span>
            <p
              className="font-mono-num mt-3 break-words text-xl leading-tight font-bold sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {round.leftExpr}
            </p>
            {picked !== null && (
              <span
                className="font-mono-num mt-3 rounded-full px-3.5 py-1 text-sm font-bold"
                style={{
                  backgroundColor: 'var(--accent-cyan-soft)',
                  color: 'var(--accent-cyan)',
                }}
              >
                = {formatEs(round.leftValue, 3)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-center">
            <div
              className="liquid-glass-inset font-mono-num flex h-12 w-12 items-center justify-center rounded-2xl text-xl font-bold sm:h-14 sm:w-14 sm:text-2xl"
              style={{
                color:
                  picked === null
                    ? 'var(--text-muted)'
                    : isRight
                      ? 'var(--accent-emerald)'
                      : 'var(--accent-rose)',
              }}
            >
              {picked === null ? '?' : round.correctRelation}
            </div>
          </div>

          <div className="liquid-glass flex min-w-0 flex-col items-center justify-center rounded-[28px] px-4 py-6 text-center sm:px-6 sm:py-8">
            <span
              className="text-[11px] font-semibold tracking-[0.14em] uppercase"
              style={{ color: 'var(--text-muted)' }}
            >
              Expresión B
            </span>
            <p
              className="font-mono-num mt-3 break-words text-xl leading-tight font-bold sm:text-3xl"
              style={{ color: 'var(--text-primary)' }}
            >
              {round.rightExpr}
            </p>
            {picked !== null && (
              <span
                className="font-mono-num mt-3 rounded-full px-3.5 py-1 text-sm font-bold"
                style={{
                  backgroundColor: 'var(--accent-violet-soft)',
                  color: 'var(--accent-violet)',
                }}
              >
                = {formatEs(round.rightValue, 3)}
              </span>
            )}
          </div>
        </div>

        {/* Botones táctiles grandes < = > */}
        <div className="mx-auto mt-6 grid max-w-md grid-cols-3 gap-3">
          {(['<', '=', '>'] as const).map((symbol) => {
            const isChosen = picked === symbol;
            const isAnswer = picked !== null && round.correctRelation === symbol;
            return (
              <button
                key={symbol}
                type="button"
                disabled={picked !== null}
                onClick={() => handleChoose(symbol)}
                aria-label={
                  symbol === '<'
                    ? 'Menor que'
                    : symbol === '='
                      ? 'Igual a'
                      : 'Mayor que'
                }
                className="liquid-glass-pill font-mono-num rounded-2xl py-4 text-3xl font-bold cursor-pointer disabled:cursor-default"
                style={{
                  color: isAnswer
                    ? 'var(--accent-emerald)'
                    : isChosen
                      ? 'var(--accent-rose)'
                      : 'var(--text-primary)',
                  background: isAnswer
                    ? 'var(--accent-emerald-soft)'
                    : isChosen
                      ? 'var(--accent-rose-soft)'
                      : undefined,
                  borderColor: isAnswer
                    ? 'color-mix(in srgb, var(--accent-emerald) 48%, var(--glass-edge))'
                    : isChosen
                      ? 'color-mix(in srgb, var(--accent-rose) 48%, var(--glass-edge))'
                      : 'var(--glass-edge)',
                }}
              >
                {symbol}
              </button>
            );
          })}
        </div>

        {picked !== null && (
          <div className="liquid-glass-inset mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl p-5">
            <div className="min-w-0 flex-1">
              <p
                className="text-xs font-semibold tracking-[0.14em] uppercase"
                style={{ color: isRight ? 'var(--accent-emerald)' : 'var(--accent-rose)' }}
              >
                {isRight ? '¡Lectura estructural exacta!' : `Relación correcta: ${round.correctRelation}`}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed" style={{ color: 'var(--text-primary)' }}>
                {round.shortcutExplanation}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onOpenInLab(round.methodId)}
                className="liquid-glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                <span>Abrir método</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => nextRound(difficulty)}
                className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-amber)',
                  boxShadow: '0 4px 14px rgba(180, 83, 9, 0.24)',
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Siguiente duelo</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
 * Página principal GamesPage
 * ========================================================================== */
export const GamesPage: React.FC<GamesPageProps> = ({ onOpenInLab }) => {
  const { state } = useProgressStore();
  const [activeGame, setActiveGame] = useState<GameId>('flash-mental');

  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-5 px-3.5 py-4 sm:space-y-6 sm:px-6 sm:py-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
        <div className="min-w-0">
          <p
            className="text-xs font-semibold tracking-[0.16em] uppercase"
            style={{ color: 'var(--accent-cyan)' }}
          >
            Entrenamiento Cognitivo
          </p>
          <h1
            className="font-display mt-1 text-2xl font-bold sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Juegos Interactivos
          </h1>
          <p
            className="mt-1 hidden max-w-2xl text-sm leading-relaxed sm:mt-1.5 sm:block"
            style={{ color: 'var(--text-secondary)' }}
          >
            Cuatro dinámicas diseñadas para entrenar memoria de trabajo, sentido de magnitud,
            reconocimiento instantáneo de atajos y comparación estructural.
          </p>
        </div>

        <div className="liquid-glass-pill inline-flex shrink-0 items-center gap-2 rounded-full px-3.5 py-2 text-xs font-semibold sm:gap-2.5 sm:px-4">
          <Gamepad2 className="h-4 w-4" style={{ color: 'var(--accent-violet)' }} />
          <span style={{ color: 'var(--text-secondary)' }}>
            Elo:{' '}
            <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
              {state.eloRating}
            </strong>
          </span>
        </div>
      </header>

      {/* Selector superior de 4 tarjetas cápsula */}
      <nav
        aria-label="Seleccionar juego interactivo"
        className="grid grid-cols-2 gap-2.5 sm:gap-3.5 lg:grid-cols-4"
      >
        {GAME_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeGame === tab.id;
          const stats = state.gameHighScores?.[tab.id] ?? {
            bestScore: 0,
            bestStreak: 0,
            gamesPlayed: 0,
          };

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveGame(tab.id)}
              className={`flex min-w-0 flex-col justify-between rounded-[22px] p-3 text-left transition-all cursor-pointer sm:rounded-[26px] sm:p-4 ${
                active ? 'liquid-glass-strong' : 'liquid-glass'
              }`}
              style={{
                borderColor: active
                  ? `color-mix(in srgb, ${tab.accent} 44%, var(--glass-border))`
                  : 'var(--glass-edge)',
                background: active
                  ? `linear-gradient(155deg, color-mix(in srgb, ${tab.accent} 12%, var(--bg-surface-strong)) 0%, var(--bg-surface) 100%)`
                  : undefined,
              }}
            >
              {/* Layout compacto en móvil (< sm): icono + título corto + mejor puntuación en 1 línea */}
              <div className="flex min-w-0 items-center gap-2 sm:hidden">
                <div
                  className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: tab.soft,
                    border: `1px solid color-mix(in srgb, ${tab.accent} 26%, transparent)`,
                    color: tab.accent,
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span
                  className="font-display min-w-0 flex-1 truncate text-xs font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {tab.shortTitle}
                </span>
                <span
                  className="font-mono-num shrink-0 text-[11px] font-bold"
                  style={{ color: tab.accent }}
                >
                  {stats.bestScore}
                </span>
              </div>

              {/* Layout completo en tablet/escritorio (sm+) */}
              <div className="hidden sm:flex sm:items-start sm:justify-between sm:gap-2.5">
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: tab.soft,
                    border: `1px solid color-mix(in srgb, ${tab.accent} 26%, transparent)`,
                    color: tab.accent,
                  }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                {active && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold"
                    style={{
                      backgroundColor: tab.soft,
                      color: tab.accent,
                    }}
                  >
                    Activo
                  </span>
                )}
              </div>

              <div className="hidden sm:mt-3.5 sm:block">
                <h2
                  className="font-display text-base leading-snug font-semibold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {tab.title}
                </h2>
                <p className="mt-0.5 text-xs leading-snug" style={{ color: 'var(--text-muted)' }}>
                  {tab.mechanic}
                </p>
              </div>

              <div
                className="hidden sm:mt-3.5 sm:flex sm:items-center sm:justify-between sm:border-t sm:pt-2.5 sm:text-[11px]"
                style={{ borderColor: 'var(--border-subtle)' }}
              >
                <span className="font-mono-num" style={{ color: 'var(--text-secondary)' }}>
                  Récord:{' '}
                  <strong style={{ color: 'var(--text-primary)' }}>{stats.bestScore}</strong>
                </span>
                <span className="font-mono-num inline-flex items-center gap-1" style={{ color: tab.accent }}>
                  <Flame className="h-3 w-3" />
                  <strong>{stats.bestStreak}</strong>
                </span>
              </div>
            </button>
          );
        })}
      </nav>

      {/* Juego activo */}
      <section className="min-w-0">
        {activeGame === 'flash-mental' && <FlashMentalGame onOpenInLab={onOpenInLab} />}
        {activeGame === 'estimation-radar' && <EstimationRadarGame onOpenInLab={onOpenInLab} />}
        {activeGame === 'strategy-match' && <StrategyMatchGame onOpenInLab={onOpenInLab} />}
        {activeGame === 'quick-compare' && <CompareDuelGame onOpenInLab={onOpenInLab} />}
      </section>
    </div>
  );
};
