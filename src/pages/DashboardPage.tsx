import React, { useCallback, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  CheckCircle2,
  Compass,
  Divide,
  Flame,
  Gamepad2,
  Infinity as InfinityIcon,
  Lightbulb,
  Minus,
  Percent,
  Plus,
  RefreshCw,
  Scale,
  Sigma,
  Target,
  TrendingUp,
  Trophy,
  X,
  XCircle,
} from 'lucide-react';
import {
  METHODS,
  PILLARS,
  diagnoseError,
  generateInfiniteProblem,
  getMethodById,
  getMethodsByPillar,
} from '../engine';
import type {
  AppRoute,
  Difficulty,
  ErrorDiagnosis,
  GeneratedDrillProblem,
  MethodId,
  PillarId,
} from '../types/math';
import { useProgressStore } from '../store/useProgressStore';
import { MasteryRing } from '../components/MasteryRing';

interface DashboardPageProps {
  onNavigate: (route: AppRoute) => void;
  onOpenMethod: (methodId: MethodId) => void;
  onOpenDojoMethod: (methodId: MethodId) => void;
}

const PILLAR_ICONS: Record<PillarId, React.ComponentType<{ className?: string }>> = {
  addition: Plus,
  subtraction: Minus,
  multiplication: X,
  division: Divide,
  percentages: Percent,
  powers: Sigma,
  algebra: Scale,
  applied: Calendar,
  probability: BarChart3,
  calculus: TrendingUp,
};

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

function parseSmartNumber(raw: string): number | null {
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
  const value = Number(cleaned);
  return Number.isFinite(value) ? value : null;
}

function createInstantChallenge(diff: Difficulty | 'mixed'): GeneratedDrillProblem {
  return generateInfiniteProblem({
    pillarIds: ALL_PILLAR_IDS,
    methodIds: [],
    difficulty: diff,
    allowDecimals: true,
  });
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  onNavigate,
  onOpenMethod,
  onOpenDojoMethod,
}) => {
  const {
    state,
    globalMastery,
    levelInfo,
    recordAnswer,
    getWeakMethods,
  } = useProgressStore();

  const [challengeDifficulty, setChallengeDifficulty] = useState<Difficulty | 'mixed'>('mixed');
  const [instantProblem, setInstantProblem] = useState<GeneratedDrillProblem>(() =>
    createInstantChallenge('mixed')
  );
  const [challengeInput, setChallengeInput] = useState('');
  const [challengeFeedback, setChallengeFeedback] = useState<null | {
    correct: boolean;
    submitted: string;
    eloDelta: number;
    diagnosis: ErrorDiagnosis | null;
  }>(null);

  const instantMethod = useMemo(
    () => getMethodById(instantProblem.methodId) ?? METHODS[0],
    [instantProblem.methodId]
  );

  const accuracyPct = useMemo(() => {
    const totals = Object.values(state.methodProgress).reduce(
      (acc, item) => ({
        attempts: acc.attempts + item.attempts,
        correct: acc.correct + item.correct,
      }),
      { attempts: 0, correct: 0 }
    );
    if (totals.attempts === 0) return 0;
    return Math.round((totals.correct / totals.attempts) * 100);
  }, [state.methodProgress]);

  const weakMethods = useMemo(() => getWeakMethods(4), [getWeakMethods]);

  const handleNextChallenge = useCallback(
    (diff: Difficulty | 'mixed' = challengeDifficulty) => {
      setInstantProblem(createInstantChallenge(diff));
      setChallengeInput('');
      setChallengeFeedback(null);
    },
    [challengeDifficulty]
  );

  const handleChallengeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (challengeFeedback) {
      handleNextChallenge();
      return;
    }
    const parsed = parseSmartNumber(challengeInput);
    if (parsed === null) return;
    const tolerance = Math.max(0.01, instantProblem.tolerance ?? 0.01);
    const correct = Math.abs(parsed - instantProblem.answer) <= tolerance;
    const diagnosis = correct
      ? null
      : diagnoseError({
          methodId: instantProblem.methodId,
          inputs: instantProblem.inputs,
          submitted: parsed,
          expected: instantProblem.answer,
        });
    const { eloDelta } = recordAnswer({
      methodId: instantProblem.methodId,
      correct,
      timeMs: 5500,
      mode: 'infinite',
      difficulty: challengeDifficulty === 'mixed' ? undefined : challengeDifficulty,
    });
    setChallengeFeedback({ correct, submitted: challengeInput.trim(), eloDelta, diagnosis });
  };

  const handleOpenVisualExplanation = () => {
    try {
      window.sessionStorage.setItem(
        'numera_lab_inputs',
        JSON.stringify({
          methodId: instantProblem.methodId,
          inputs: instantProblem.inputs,
        })
      );
    } catch {
      // Ignore storage failures
    }
    onOpenMethod(instantProblem.methodId);
  };

  const handleOpenPillar = (pillarId: PillarId) => {
    const list = getMethodsByPillar(pillarId);
    const first = list[0];
    try {
      window.sessionStorage.setItem('numera_lab_pillar', pillarId);
    } catch {
      // Ignore storage failures
    }
    if (first) {
      onOpenMethod(first.id);
    } else {
      onNavigate('lab');
    }
  };

  const handleOpenInfiniteDojo = () => {
    try {
      window.sessionStorage.setItem('numera_dojo_mode', 'infinite');
    } catch {
      // Ignore storage failures
    }
    onNavigate('dojo');
  };

  return (
    <div className="space-y-8 anim-slide">
      {/* Clean Editorial Liquid Glass Hero */}
      <section className="liquid-glass-strong rounded-[32px] p-7 sm:p-10 lg:p-12">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-10">
          <div className="max-w-2xl">
            <p
              className="text-xs font-medium mb-4"
              style={{ color: 'var(--text-muted)' }}
            >
              Nivel {levelInfo.level} · {levelInfo.title} · {PILLARS.length} pilares
            </p>

            <h1
              className="font-display text-3xl sm:text-5xl font-semibold leading-[1.08] tracking-[-0.03em]"
              style={{ color: 'var(--text-primary)' }}
            >
              Matemáticas para verlas, no memorizarlas.
            </h1>

            <p
              className="mt-4 text-sm sm:text-base leading-relaxed max-w-xl"
              style={{ color: 'var(--text-secondary)' }}
            >
              Explora {METHODS.length} métodos visuales organizados en {PILLARS.length} pilares:
              aritmética mental, álgebra, probabilidad, estadística, cálculo y estimación aplicada.
            </p>

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('lab')}
                className="h-11 px-6 rounded-full inline-flex items-center gap-2 text-sm font-medium text-white transition-transform active:scale-95 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-cyan)',
                  boxShadow: '0 8px 20px rgba(0, 113, 227, 0.22)',
                }}
              >
                <Compass className="w-4 h-4" />
                Abrir Laboratorio
              </button>

              <button
                type="button"
                onClick={handleOpenInfiniteDojo}
                className="liquid-glass-pill h-11 px-6 rounded-full inline-flex items-center gap-2 text-sm font-medium cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                <InfinityIcon className="w-4 h-4" style={{ color: 'var(--text-secondary)' }} />
                Generador Infinito
              </button>

              <button
                type="button"
                onClick={() => onNavigate('games')}
                className="liquid-glass-pill h-11 px-6 rounded-full inline-flex items-center gap-2 text-sm font-medium cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                <Gamepad2 className="w-4 h-4" style={{ color: 'var(--accent-violet)' }} />
                Juegos
              </button>
            </div>
          </div>

          <div className="flex items-center justify-center shrink-0">
            <MasteryRing
              value={globalMastery}
              size={148}
              strokeWidth={10}
              color="var(--accent-cyan)"
              sublabel="Maestría"
              label="Dominio global"
            />
          </div>
        </div>

        {/* Quiet Glass KPIs */}
        <div
          className="mt-9 pt-6 border-t grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <div className="liquid-glass-inset rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate">Elo adaptativo</span>
              <TrendingUp className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-violet)' }} />
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {state.eloRating}
            </p>
          </div>

          <div className="liquid-glass-inset rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate">Experiencia</span>
              <Trophy className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {state.xp} <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>XP</span>
            </p>
          </div>

          <div className="liquid-glass-inset rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate">Racha activa</span>
              <Flame className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-amber)' }} />
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {state.streakDays}{' '}
              <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}>
                {state.streakDays === 1 ? 'día' : 'días'}
              </span>
            </p>
          </div>

          <div className="liquid-glass-inset rounded-[22px] p-4 min-w-0">
            <div className="flex items-center justify-between gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate">Explorados</span>
              <Compass className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-cyan)' }} />
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {state.labMethodsVisited.length}
              <span className="text-xs font-normal" style={{ color: 'var(--text-muted)' }}> / {METHODS.length}</span>
            </p>
          </div>

          <div className="liquid-glass-inset rounded-[22px] p-4 min-w-0 col-span-2 md:col-span-1">
            <div className="flex items-center justify-between gap-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              <span className="truncate">Precisión media</span>
              <Target className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
            </div>
            <p className="font-mono-num text-xl sm:text-2xl font-semibold mt-1.5" style={{ color: 'var(--text-primary)' }}>
              {accuracyPct}%
            </p>
          </div>
        </div>
      </section>

      {/* Instant Random Challenge */}
      <section className="liquid-glass rounded-[28px] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Reto Aleatorio al Instante
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Calcula una cuenta nueva ahora
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="liquid-glass-inset rounded-full p-1 inline-flex items-center gap-0.5 max-w-full overflow-x-auto no-scrollbar">
              {(['mixed', 1, 2, 3, 4, 5] as Array<Difficulty | 'mixed'>).map((diff) => {
                const active = challengeDifficulty === diff;
                return (
                  <button
                    key={String(diff)}
                    type="button"
                    onClick={() => {
                      setChallengeDifficulty(diff);
                      handleNextChallenge(diff);
                    }}
                    className="min-h-[36px] min-w-[36px] px-2.5 rounded-full text-xs font-medium font-mono-num transition-all cursor-pointer shrink-0"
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

            <button
              type="button"
              onClick={() => handleNextChallenge()}
              className="liquid-glass-pill min-h-[40px] px-4 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer shrink-0"
              style={{ color: 'var(--text-primary)' }}
            >
              <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
              Otro reto
            </button>
          </div>
        </div>

        <div className="liquid-glass-inset rounded-[24px] px-4 sm:px-5 py-7 text-center min-w-0">
          <p
            className="font-mono-num text-3xl sm:text-5xl font-semibold tracking-tight break-words"
            style={{ color: 'var(--text-primary)' }}
          >
            {instantProblem.prompt}
          </p>
          {instantProblem.answerHint && (
            <p className="text-xs mt-2.5" style={{ color: 'var(--text-muted)' }}>
              {instantProblem.answerHint}
            </p>
          )}
        </div>

        <form onSubmit={handleChallengeSubmit} className="flex flex-col sm:flex-row gap-3 min-w-0">
          <input
            type="text"
            inputMode="decimal"
            value={challengeInput}
            onChange={(e) => setChallengeInput(e.target.value)}
            disabled={Boolean(challengeFeedback)}
            placeholder={
              instantProblem.unit
                ? `Respuesta en ${instantProblem.unit}...`
                : 'Escribe tu respuesta (acepta coma o fracción 3/4)...'
            }
            aria-label="Respuesta del reto aleatorio"
            className="liquid-glass-inset w-full sm:flex-1 sm:min-w-0 h-12 shrink-0 px-5 rounded-full font-mono-num text-base font-medium outline-none"
            style={{ color: 'var(--text-primary)' }}
          />
          {!challengeFeedback ? (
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
              onClick={() => handleNextChallenge()}
              className="h-12 min-h-[48px] px-6 rounded-full text-sm font-medium text-white inline-flex items-center justify-center gap-1.5 cursor-pointer transition-transform active:scale-95 shrink-0"
              style={{ backgroundColor: 'var(--accent-emerald)' }}
            >
              Otro reto
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </form>

        {challengeFeedback && (
          <div className="space-y-3 anim-slide">
            <div
              className="rounded-[22px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
              style={{
                backgroundColor: challengeFeedback.correct
                  ? 'var(--accent-emerald-soft)'
                  : 'var(--accent-rose-soft)',
              }}
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  {challengeFeedback.correct ? (
                    <CheckCircle2 className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
                  ) : (
                    <XCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--accent-rose)' }} />
                  )}
                  <span className="font-display font-semibold text-base" style={{ color: 'var(--text-primary)' }}>
                    {challengeFeedback.correct
                      ? `Correcto — ${instantProblem.formattedAnswer}${instantProblem.unit ? ` ${instantProblem.unit}` : ''}`
                      : `Respondiste ${challengeFeedback.submitted} · resultado: ${instantProblem.formattedAnswer}${instantProblem.unit ? ` ${instantProblem.unit}` : ''}`}
                  </span>
                  <span
                    className="font-mono-num text-xs font-semibold px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--bg-surface-strong)',
                      color: challengeFeedback.eloDelta >= 0 ? 'var(--accent-emerald)' : 'var(--accent-rose)',
                    }}
                  >
                    {challengeFeedback.eloDelta >= 0 ? `+${challengeFeedback.eloDelta}` : challengeFeedback.eloDelta} Elo
                  </span>
                </div>
                <p className="text-xs sm:text-sm" style={{ color: 'var(--text-secondary)' }}>
                  Método recomendado: <strong style={{ color: 'var(--text-primary)' }}>{instantMethod.name}</strong>.{' '}
                  {instantMethod.mentalTrigger}
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenVisualExplanation}
                className="liquid-glass-pill h-10 px-4 rounded-full inline-flex items-center gap-2 text-xs font-medium shrink-0 cursor-pointer"
                style={{ color: 'var(--text-primary)' }}
              >
                Ver explicación visual
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {!challengeFeedback.correct && challengeFeedback.diagnosis && (
              <div className="liquid-glass-inset rounded-[20px] p-4 flex items-start gap-3">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-amber)' }} />
                <div className="space-y-1 text-xs sm:text-sm">
                  <p className="font-display font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Diagnóstico Inteligente · {challengeFeedback.diagnosis.headline}
                  </p>
                  <p className="leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
                    {challengeFeedback.diagnosis.explanation}
                  </p>
                  <p className="inline-flex items-center gap-1.5 text-xs pt-0.5 font-medium" style={{ color: 'var(--accent-amber)' }}>
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>{challengeFeedback.diagnosis.tip}</span>
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 10 Pillars Grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4 px-1">
          <div>
            <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
              Mapa curricular
            </p>
            <h2 className="font-display text-2xl font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
              Los {PILLARS.length} pilares de Numera
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('lab')}
            className="text-xs font-medium min-h-[40px] px-2 rounded-full inline-flex items-center gap-1 cursor-pointer hover:underline shrink-0"
            style={{ color: 'var(--accent-cyan)' }}
          >
            Ver los {METHODS.length} métodos
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
          {PILLARS.map((pillar) => {
            const pillarMethods = getMethodsByPillar(pillar.id);
            const avgMastery =
              pillarMethods.length === 0
                ? 0
                : Math.round(
                    pillarMethods.reduce((sum, m) => sum + (state.methodProgress[m.id]?.mastery ?? 0), 0) /
                      pillarMethods.length
                  );
            const Icon = PILLAR_ICONS[pillar.id] ?? Compass;

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => handleOpenPillar(pillar.id)}
                className="group liquid-glass rounded-[24px] p-4 sm:p-5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col min-w-0"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="w-10 h-10 rounded-[14px] flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: `color-mix(in srgb, ${pillar.color} 13%, transparent)`,
                      color: pillar.color,
                    }}
                  >
                    <Icon className="w-5 h-5" />
                  </div>
                  <MasteryRing value={avgMastery} size={44} strokeWidth={4} color={pillar.color} />
                </div>

                <h3 className="font-display text-base font-semibold mt-4" style={{ color: 'var(--text-primary)' }}>
                  {pillar.title}
                </h3>
                <p className="text-xs mt-1 leading-relaxed line-clamp-2 flex-1" style={{ color: 'var(--text-secondary)' }}>
                  {pillar.subtitle}
                </p>

                <div
                  className="mt-4 pt-3 border-t flex items-center justify-between text-xs"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <span className="font-mono-num" style={{ color: 'var(--text-muted)' }}>
                    {pillarMethods.length} {pillarMethods.length === 1 ? 'método' : 'métodos'}
                  </span>
                  <span
                    className="inline-flex items-center gap-1 font-medium transition-transform group-hover:translate-x-0.5"
                    style={{ color: pillar.color }}
                  >
                    Explorar
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Weak Methods Compact Row */}
      <section className="space-y-4">
        <div className="px-1">
          <p className="text-xs font-medium" style={{ color: 'var(--text-muted)' }}>
            Repaso espaciado
          </p>
          <h2 className="font-display text-2xl font-semibold mt-0.5" style={{ color: 'var(--text-primary)' }}>
            Métodos por reforzar
          </h2>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 min-w-0">
          {weakMethods.map((prog) => {
            const method = getMethodById(prog.methodId);
            if (!method) return null;
            const pillar = PILLARS.find((p) => p.id === method.pillar);
            const color = pillar?.color ?? 'var(--accent-cyan)';
            const isDue = prog.nextReviewAt ? new Date(prog.nextReviewAt).getTime() <= Date.now() : false;

            return (
              <div key={method.id} className="liquid-glass rounded-[24px] p-4 flex flex-col gap-3 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-medium px-2.5 py-0.5 rounded-full"
                    style={{
                      backgroundColor: isDue
                        ? 'var(--accent-amber-soft)'
                        : `color-mix(in srgb, ${color} 12%, transparent)`,
                      color: isDue ? 'var(--accent-amber)' : color,
                    }}
                  >
                    {isDue ? 'Repaso pendiente' : prog.attempts === 0 ? 'Sin iniciar' : 'En progreso'}
                  </span>
                  <span className="font-mono-num text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>
                    {prog.mastery}%
                  </span>
                </div>

                <div>
                  <h3 className="font-display text-[15px] font-semibold leading-snug" style={{ color: 'var(--text-primary)' }}>
                    {method.shortName}
                  </h3>
                  <p className="text-xs mt-1 line-clamp-2" style={{ color: 'var(--text-secondary)' }}>
                    {method.mentalTrigger}
                  </p>
                </div>

                <div className="mt-auto pt-2 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenDojoMethod(method.id)}
                    className="flex-1 min-h-[40px] rounded-full text-xs font-medium text-white cursor-pointer transition-opacity hover:opacity-90"
                    style={{ backgroundColor: color }}
                  >
                    Practicar
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMethod(method.id)}
                    className="liquid-glass-pill min-h-[40px] px-4 rounded-full text-xs font-medium cursor-pointer shrink-0"
                    style={{ color: 'var(--text-secondary)' }}
                    title="Abrir en el Laboratorio"
                  >
                    Ver
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
