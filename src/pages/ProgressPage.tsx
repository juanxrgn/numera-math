import { useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Award,
  BarChart2,
  BarChart3,
  Binary,
  BookOpen,
  Box,
  Brain,
  Calculator,
  Calendar,
  CheckCircle2,
  Clock,
  Compass,
  Crown,
  Divide,
  Download,
  Dumbbell,
  Eye,
  Flame,
  FlaskConical,
  Gamepad2,
  Gauge,
  GitCompareArrows,
  GraduationCap,
  Grid,
  Hash,
  Infinity as InfinityIcon,
  Layers,
  Link2,
  ListOrdered,
  Lock,
  Medal,
  Minus,
  Orbit,
  Percent,
  Plus,
  Radar,
  Rocket,
  RotateCcw,
  Route,
  Scale,
  Shield,
  ShoppingBag,
  Shuffle,
  Sigma,
  Square,
  Star,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Upload,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { METHODS, PILLARS, getMethodById, getPillarById } from '../engine';
import { ACHIEVEMENTS, useProgressStore } from '../store/useProgressStore';
import type { GameId, MethodId, PracticeSessionRecord } from '../types/math';

interface ProgressPageProps {
  onOpenMethod: (methodId: MethodId) => void;
  onPracticeMethod: (methodId: MethodId) => void;
}

const ACHIEVEMENT_ICON_MAP: Record<string, LucideIcon> = {
  sparkles: Award,
  award: Award,
  trophy: Trophy,
  medal: Medal,
  compass: Compass,
  zap: Zap,
  plus: Plus,
  minus: Minus,
  x: X,
  divide: Divide,
  percent: Percent,
  sigma: Sigma,
  flame: Flame,
  brain: Brain,
  shoppingbag: ShoppingBag,
  'shopping-bag': ShoppingBag,
  target: Target,
  clock: Clock,
  timer: Timer,
  'book-open': BookOpen,
  book: BookOpen,
  rocket: Rocket,
  crown: Crown,
  layers: Layers,
  shield: Shield,
  star: Star,
  'graduation-cap': GraduationCap,
  graduation: GraduationCap,
  calculator: Calculator,
  calendar: Calendar,
  scale: Scale,
  binary: Binary,
  gauge: Gauge,
  infinity: InfinityIcon,
  shuffle: Shuffle,
  hash: Hash,
  grid: Grid,
  'trending-up': TrendingUp,
  trendingup: TrendingUp,
  box: Box,
  square: Square,
  'list-ordered': ListOrdered,
  listordered: ListOrdered,
  'bar-chart-2': BarChart2,
  barchart2: BarChart2,
  'bar-chart-3': BarChart3,
  barchart3: BarChart3,
  'flask-conical': FlaskConical,
  flaskconical: FlaskConical,
  gamepad2: Gamepad2,
  'gamepad-2': Gamepad2,
  gamepad: Gamepad2,
  orbit: Orbit,
  route: Route,
};

function renderAchievementIcon(icon: string, color: string, unlocked: boolean) {
  const Icon = ACHIEVEMENT_ICON_MAP[icon.trim().toLowerCase()] ?? Award;
  return (
    <Icon
      className="h-5 w-5"
      style={{ color: unlocked ? color : 'var(--text-muted)' }}
      aria-hidden="true"
    />
  );
}

function formatMs(ms: number | null): string {
  if (ms === null || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function formatSessionDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
}

function getMasteryTone(mastery: number): {
  bg: string;
  border: string;
  text: string;
  label: string;
} {
  if (mastery >= 80) {
    return {
      bg: 'var(--accent-emerald-soft)',
      border: 'color-mix(in srgb, var(--accent-emerald) 34%, var(--glass-edge))',
      text: 'var(--accent-emerald)',
      label: 'Dominado',
    };
  }
  if (mastery >= 55) {
    return {
      bg: 'var(--accent-cyan-soft)',
      border: 'color-mix(in srgb, var(--accent-cyan) 32%, var(--glass-edge))',
      text: 'var(--accent-cyan)',
      label: 'En progreso',
    };
  }
  if (mastery >= 25) {
    return {
      bg: 'var(--accent-amber-soft)',
      border: 'color-mix(in srgb, var(--accent-amber) 32%, var(--glass-edge))',
      text: 'var(--accent-amber)',
      label: 'Inicial',
    };
  }
  return {
    bg: 'var(--bg-inset)',
    border: 'var(--border-subtle)',
    text: 'var(--text-muted)',
    label: mastery > 0 ? 'Despegando' : 'Sin practicar',
  };
}

const MODE_LABELS: Record<PracticeSessionRecord['mode'], string> = {
  guided: 'Guiada',
  strategy: 'Estrategia',
  sprint: 'Sprint',
  everyday: 'Vida Real',
  daily: 'Reto diario',
  infinite: 'Infinito',
  game: 'Juego',
  adaptive: 'Adaptativo',
};

interface EloRankMeta {
  label: string;
  description: string;
  accent: string;
  soft: string;
  nextThreshold: number | null;
  minThreshold: number;
}

function getEloRankInfo(rawElo: number): EloRankMeta {
  const elo = Number.isFinite(rawElo) ? Math.round(rawElo) : 1000;
  if (elo >= 1800) {
    return {
      label: 'Maestro',
      description: 'Precisión sostenida bajo presión y alta velocidad mental.',
      accent: 'var(--accent-violet)',
      soft: 'var(--accent-violet-soft)',
      minThreshold: 1800,
      nextThreshold: null,
    };
  }
  if (elo >= 1500) {
    return {
      label: 'Estratega',
      description: 'Eliges el atajo correcto con rapidez y mínima carga cognitiva.',
      accent: 'var(--accent-emerald)',
      soft: 'var(--accent-emerald-soft)',
      minThreshold: 1500,
      nextThreshold: 1800,
    };
  }
  if (elo >= 1300) {
    return {
      label: 'Avanzado',
      description: 'Resuelves retos complejos con soltura en múltiples pilares.',
      accent: 'var(--accent-cyan)',
      soft: 'var(--accent-cyan-soft)',
      minThreshold: 1300,
      nextThreshold: 1500,
    };
  }
  if (elo >= 1100) {
    return {
      label: 'Ágil',
      description: 'Buen ritmo de cálculo y base sólida en transformación numérica.',
      accent: 'var(--accent-amber)',
      soft: 'var(--accent-amber-soft)',
      minThreshold: 1100,
      nextThreshold: 1300,
    };
  }
  return {
    label: 'Iniciado',
    description: 'Construyendo reflejos mentales y sentido numérico paso a paso.',
    accent: 'var(--accent-slate)',
    soft: 'var(--bg-inset)',
    minThreshold: 400,
    nextThreshold: 1100,
  };
}

const GAME_META: Array<{
  id: GameId;
  title: string;
  subtitle: string;
  icon: LucideIcon;
  accent: string;
  soft: string;
}> = [
  {
    id: 'flash-mental',
    title: 'Flash Mental',
    subtitle: 'Memoria de trabajo y lectura rápida',
    icon: Eye,
    accent: 'var(--accent-cyan)',
    soft: 'var(--accent-cyan-soft)',
  },
  {
    id: 'estimation-radar',
    title: 'Radar de Estimación',
    subtitle: 'Aproximación ágil por cercanía',
    icon: Radar,
    accent: 'var(--accent-emerald)',
    soft: 'var(--accent-emerald-soft)',
  },
  {
    id: 'strategy-match',
    title: 'Match de Estrategias',
    subtitle: 'Parejas de atajos y equivalencias',
    icon: Link2,
    accent: 'var(--accent-violet)',
    soft: 'var(--accent-violet-soft)',
  },
  {
    id: 'quick-compare',
    title: 'Duelo de Comparación',
    subtitle: 'Decisión instantánea < = >',
    icon: GitCompareArrows,
    accent: 'var(--accent-amber)',
    soft: 'var(--accent-amber-soft)',
  },
];

export function ProgressPage({ onOpenMethod, onPracticeMethod }: ProgressPageProps) {
  const {
    state,
    globalMastery,
    levelInfo,
    getWeakMethods,
    exportProgressJson,
    importProgressJson,
    resetProgress,
  } = useProgressStore();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(
    null,
  );
  const [hoveredSessionIdx, setHoveredSessionIdx] = useState<number | null>(null);
  const [resetModalStep, setResetModalStep] = useState<0 | 1 | 2>(0);

  const weakMethods = useMemo(() => getWeakMethods(5), [getWeakMethods]);

  const unlockedSet = useMemo(
    () => new Set(state.unlockedAchievementIds),
    [state.unlockedAchievementIds],
  );

  // state.sessions se almacena del más reciente al más antiguo; invertimos para el eje temporal
  const chartSessions = useMemo(() => state.sessions.slice(0, 12).reverse(), [state.sessions]);

  const totalAttempts = useMemo(
    () => METHODS.reduce((acc, m) => acc + (state.methodProgress[m.id]?.attempts ?? 0), 0),
    [state.methodProgress],
  );

  const totalCorrect = useMemo(
    () => METHODS.reduce((acc, m) => acc + (state.methodProgress[m.id]?.correct ?? 0), 0),
    [state.methodProgress],
  );

  const globalAccuracy = totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  const groupedMethods = useMemo(
    () =>
      PILLARS.map((pillar) => ({
        pillar,
        methods: METHODS.filter((method) => method.pillar === pillar.id),
      })),
    [],
  );

  const infiniteSessionsCount = useMemo(
    () => state.sessions.filter((s) => s.mode === 'infinite').length,
    [state.sessions],
  );

  const gameSessionsCount = useMemo(
    () => state.sessions.filter((s) => s.mode === 'game').length,
    [state.sessions],
  );

  const eloValue = Number.isFinite(state.eloRating) ? Math.round(state.eloRating) : 1000;
  const eloRank = useMemo(() => getEloRankInfo(eloValue), [eloValue]);
  const eloProgressPct = useMemo(() => {
    if (eloRank.nextThreshold === null) return 100;
    const span = Math.max(1, eloRank.nextThreshold - eloRank.minThreshold);
    return Math.min(100, Math.max(0, Math.round(((eloValue - eloRank.minThreshold) / span) * 100)));
  }, [eloRank, eloValue]);

  const totalGamesPlayed = useMemo(
    () =>
      GAME_META.reduce((acc, game) => acc + (state.gameHighScores?.[game.id]?.gamesPlayed ?? 0), 0),
    [state.gameHighScores],
  );

  const handleExport = () => {
    const json = exportProgressJson();
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    link.href = url;
    link.download = `numera-progreso-${dateStamp}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    setFeedback({
      type: 'success',
      message: 'Copia de seguridad descargada correctamente en formato JSON.',
    });
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    try {
      const content = await file.text();
      const ok = importProgressJson(content);
      if (ok) {
        setFeedback({
          type: 'success',
          message: `Progreso importado correctamente desde «${file.name}».`,
        });
      } else {
        setFeedback({
          type: 'error',
          message: 'El archivo seleccionado no tiene un formato válido de progreso Numera.',
        });
      }
    } catch {
      setFeedback({
        type: 'error',
        message: 'No se pudo leer el archivo JSON seleccionado.',
      });
    }
  };

  const handleConfirmReset = () => {
    resetProgress();
    setResetModalStep(0);
    setFeedback({
      type: 'success',
      message: 'Todo el progreso local ha sido reiniciado.',
    });
  };

  // Parámetros de la gráfica SVG de sesiones
  const svgW = 720;
  const svgH = 260;
  const padL = 44;
  const padR = 48;
  const padT = 24;
  const padB = 46;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;
  const maxXp = Math.max(40, ...chartSessions.map((s) => s.xpEarned));
  const barSlotW = chartSessions.length > 0 ? plotW / chartSessions.length : plotW;
  const barW = Math.min(34, Math.max(12, barSlotW * 0.52));

  const accuracyPoints = chartSessions.map((session, idx) => {
    const acc =
      session.totalQuestions > 0
        ? Math.round((session.correctAnswers / session.totalQuestions) * 100)
        : 0;
    const x = padL + barSlotW * idx + barSlotW / 2;
    const y = padT + plotH - (acc / 100) * plotH;
    return { x, y, acc, session };
  });

  const accuracyPath = accuracyPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const activePoint = hoveredSessionIdx !== null ? accuracyPoints[hoveredSessionIdx] : null;
  const labTargetTotal = METHODS.length;
  const achievementsPct =
    ACHIEVEMENTS.length > 0
      ? Math.round((state.unlockedAchievementIds.length / ACHIEVEMENTS.length) * 100)
      : 0;

  return (
    <div className="mx-auto max-w-7xl min-w-0 space-y-6 px-3.5 py-5 sm:space-y-8 sm:px-6 sm:py-6 lg:px-8">
      {/* Encabezado */}
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <p
            className="text-xs font-semibold tracking-[0.16em] uppercase"
            style={{ color: 'var(--accent-cyan)' }}
          >
            Analítica de Aprendizaje
          </p>
          <h1
            className="font-display mt-1 text-2xl font-bold sm:text-4xl"
            style={{ color: 'var(--text-primary)' }}
          >
            Tu Progreso y Maestría
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
            Sigue tu evolución en los {PILLARS.length} pilares y {METHODS.length} métodos mentales,
            detecta qué conviene reforzar y conserva tus datos locales con copias JSON.
          </p>
        </div>

        <div
          className="liquid-glass-pill flex max-w-full min-w-0 flex-wrap items-center gap-2 rounded-full px-4 py-2 text-xs sm:gap-3 sm:px-4.5 sm:py-2.5 sm:text-sm"
          style={{ color: 'var(--text-secondary)' }}
        >
          <Target className="h-4 w-4 shrink-0" style={{ color: 'var(--accent-emerald)' }} />
          <span>
            Precisión global:{' '}
            <strong className="font-mono-num" style={{ color: 'var(--text-primary)' }}>
              {totalAttempts > 0 ? `${globalAccuracy}%` : '—'}
            </strong>
          </span>
          <span style={{ color: 'var(--border-strong)' }}>·</span>
          <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
            {totalCorrect}/{totalAttempts} aciertos
          </span>
        </div>
      </header>

      {/* Resumen superior: Nivel/XP + 4 KPIs */}
      <section className="grid gap-4 lg:grid-cols-12">
        <div className="liquid-glass-strong relative flex min-w-0 flex-col justify-between overflow-hidden rounded-[30px] p-5 sm:p-6 lg:col-span-5">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p
                className="text-[11px] font-semibold tracking-[0.14em] uppercase"
                style={{ color: 'var(--accent-amber)' }}
              >
                Nivel {levelInfo.level}
              </p>
              <h2
                className="font-display mt-1 text-2xl leading-tight font-bold"
                style={{ color: 'var(--text-primary)' }}
              >
                {levelInfo.title}
              </h2>
              <p className="font-mono-num mt-1.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                {state.xp.toLocaleString('es-ES')} XP acumulados
              </p>
            </div>
            <div
              className="font-mono-num flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl text-xl font-bold"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                border: '1px solid color-mix(in srgb, var(--accent-amber) 28%, transparent)',
                color: 'var(--accent-amber)',
              }}
            >
              {levelInfo.level}
            </div>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>Progreso al siguiente nivel</span>
              <span
                className="font-mono-num font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                {levelInfo.currentLevelXp} / {levelInfo.nextLevelXp} XP ({levelInfo.progressPct}%)
              </span>
            </div>
            <div
              className="liquid-glass-inset h-3 w-full overflow-hidden rounded-full p-0.5"
            >
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${levelInfo.progressPct}%`,
                  background: 'linear-gradient(90deg, var(--accent-amber), var(--accent-cyan))',
                }}
              />
            </div>
          </div>
        </div>

        <div className="grid min-w-0 grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4 lg:col-span-7">
          {[
            {
              label: 'Maestría global',
              value: `${globalMastery}%`,
              sub: `Media de ${METHODS.length} métodos`,
              icon: Target,
              accent: 'var(--accent-emerald)',
              soft: 'var(--accent-emerald-soft)',
            },
            {
              label: 'Racha actual',
              value: `${state.streakDays} d`,
              sub: state.streakDays > 0 ? 'Sigue activo hoy' : 'Empieza hoy',
              icon: Flame,
              accent: 'var(--accent-amber)',
              soft: 'var(--accent-amber-soft)',
            },
            {
              label: 'Sesiones totales',
              value: `${state.sessions.length}`,
              sub:
                gameSessionsCount > 0 || infiniteSessionsCount > 0
                  ? `${infiniteSessionsCount} Infinito · ${gameSessionsCount} Juego`
                  : `${state.everydayChallengesCompleted} retos vida real`,
              icon: Activity,
              accent: 'var(--accent-cyan)',
              soft: 'var(--accent-cyan-soft)',
            },
            {
              label: 'Lab visitados',
              value: `${state.labMethodsVisited.length}/${labTargetTotal}`,
              sub: `De ${labTargetTotal} métodos`,
              icon: FlaskConical,
              accent: 'var(--accent-violet)',
              soft: 'var(--accent-violet-soft)',
            },
          ].map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div
                key={kpi.label}
                className="liquid-glass flex min-w-0 flex-col justify-between rounded-[26px] p-4 sm:p-4.5"
              >
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: kpi.soft,
                    border: `1px solid color-mix(in srgb, ${kpi.accent} 20%, transparent)`,
                    color: kpi.accent,
                  }}
                >
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="mt-4">
                  <p
                    className="font-mono-num text-2xl font-bold"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {kpi.value}
                  </p>
                  <p
                    className="mt-0.5 text-xs leading-snug font-semibold"
                    style={{ color: 'var(--text-secondary)' }}
                  >
                    {kpi.label}
                  </p>
                  <p className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                    {kpi.sub}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Rating Elo Adaptativo + Récords de Juegos Interactivos */}
      <section className="grid gap-6 lg:grid-cols-12">
        <div className="liquid-glass-strong flex min-w-0 flex-col justify-between rounded-[30px] p-5 sm:p-6 lg:col-span-5">
          <div>
            <div className="flex items-start justify-between gap-4">
              <div>
                <p
                  className="text-[11px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: eloRank.accent }}
                >
                  Rating Elo Adaptativo
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2.5">
                  <span
                    className="font-mono-num text-4xl font-bold tracking-tight"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    {eloValue}
                  </span>
                  <span
                    className="rounded-full px-3 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: eloRank.soft,
                      border: `1px solid color-mix(in srgb, ${eloRank.accent} 32%, transparent)`,
                      color: eloRank.accent,
                    }}
                  >
                    {eloRank.label}
                  </span>
                </div>
              </div>
              <div
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: eloRank.soft,
                  border: `1px solid color-mix(in srgb, ${eloRank.accent} 26%, transparent)`,
                  color: eloRank.accent,
                }}
              >
                <Gauge className="h-6 w-6" />
              </div>
            </div>

            <p className="mt-3 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              {eloRank.description} El sistema ajusta dinámicamente la dificultad de tus partidas
              adaptativas y Flash Mental según tu rendimiento reciente.
            </p>
          </div>

          <div className="mt-6">
            <div className="mb-2 flex items-center justify-between gap-2 text-xs">
              <span style={{ color: 'var(--text-secondary)' }}>
                {eloRank.nextThreshold !== null
                  ? `Hacia el siguiente rango (${eloRank.nextThreshold} Elo)`
                  : 'Rango máximo alcanzado'}
              </span>
              <span className="font-mono-num font-semibold" style={{ color: 'var(--text-primary)' }}>
                {eloProgressPct}%
              </span>
            </div>
            <div className="liquid-glass-inset h-2.5 w-full overflow-hidden rounded-full p-0.5">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${eloProgressPct}%`,
                  background: `linear-gradient(90deg, ${eloRank.accent}, var(--accent-cyan))`,
                }}
              />
            </div>

            <div className="mt-3.5 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
              {[
                { name: 'Iniciado', min: 400 },
                { name: 'Ágil', min: 1100 },
                { name: 'Avanzado', min: 1300 },
                { name: 'Estratega', min: 1500 },
                { name: 'Maestro', min: 1800 },
              ].map((tier) => {
                const isCurrent = eloRank.label === tier.name;
                return (
                  <span
                    key={tier.name}
                    className="rounded-full px-2.5 py-1"
                    style={{
                      backgroundColor: isCurrent ? eloRank.soft : 'var(--bg-inset)',
                      border: `1px solid ${
                        isCurrent
                          ? `color-mix(in srgb, ${eloRank.accent} 34%, transparent)`
                          : 'var(--border-subtle)'
                      }`,
                      color: isCurrent ? eloRank.accent : 'var(--text-muted)',
                    }}
                  >
                    {tier.name}
                  </span>
                );
              })}
            </div>
          </div>
        </div>

        <div className="liquid-glass-strong min-w-0 rounded-[30px] p-5 sm:p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className="font-display text-xl font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Récords de Juegos Interactivos
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Tus mejores puntuaciones, rachas y partidas completadas en los 4 modos de juego
              </p>
            </div>
            <div
              className="liquid-glass-pill inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              <Gamepad2 className="h-3.5 w-3.5" style={{ color: 'var(--accent-cyan)' }} />
              <span className="font-mono-num">{totalGamesPlayed} partidas</span>
            </div>
          </div>

          <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
            {GAME_META.map((game) => {
              const Icon = game.icon;
              const stats = state.gameHighScores?.[game.id] ?? {
                bestScore: 0,
                bestStreak: 0,
                gamesPlayed: 0,
              };

              return (
                <article
                  key={game.id}
                  className="liquid-glass-inset flex min-w-0 flex-col justify-between rounded-[24px] p-4"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
                      style={{
                        backgroundColor: game.soft,
                        border: `1px solid color-mix(in srgb, ${game.accent} 24%, transparent)`,
                        color: game.accent,
                      }}
                    >
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <div className="min-w-0">
                      <h3
                        className="font-display text-sm leading-snug font-semibold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {game.title}
                      </h3>
                      <p className="mt-0.5 text-[11px] leading-snug" style={{ color: 'var(--text-muted)' }}>
                        {game.subtitle}
                      </p>
                    </div>
                  </div>

                  <div
                    className="mt-3.5 grid grid-cols-3 gap-2 border-t pt-3 text-center"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div>
                      <span
                        className="block text-[10px] font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Récord
                      </span>
                      <span
                        className="font-mono-num text-sm font-bold"
                        style={{ color: 'var(--text-primary)' }}
                      >
                        {stats.bestScore}
                      </span>
                    </div>
                    <div>
                      <span
                        className="block text-[10px] font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Mejor racha
                      </span>
                      <span
                        className="font-mono-num text-sm font-bold"
                        style={{ color: game.accent }}
                      >
                        {stats.bestStreak}
                      </span>
                    </div>
                    <div>
                      <span
                        className="block text-[10px] font-medium"
                        style={{ color: 'var(--text-muted)' }}
                      >
                        Partidas
                      </span>
                      <span
                        className="font-mono-num text-sm font-bold"
                        style={{ color: 'var(--text-secondary)' }}
                      >
                        {stats.gamesPlayed}
                      </span>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* Gráfica SVG de precisión y XP + Métodos por reforzar (con ancho generoso) */}
      <section className="grid gap-6 xl:grid-cols-12">
        <div className="liquid-glass-strong min-w-0 rounded-[30px] p-4 sm:p-6 xl:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2
                className="font-display text-xl font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Precisión y XP por sesión
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Últimas {chartSessions.length > 0 ? chartSessions.length : 12} sesiones registradas
                (incluye modo Infinito)
              </p>
            </div>
            <div
              className="flex items-center gap-3.5 text-xs"
              style={{ color: 'var(--text-secondary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: 'var(--accent-cyan)', opacity: 0.7 }}
                />
                XP
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: 'var(--accent-emerald)' }}
                />
                Precisión %
              </span>
            </div>
          </div>

          {chartSessions.length === 0 ? (
            <div className="liquid-glass-inset mt-6 flex h-60 flex-col items-center justify-center rounded-3xl px-6 text-center">
              <div
                className="flex h-12 w-12 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--accent-cyan-soft)',
                  color: 'var(--accent-cyan)',
                }}
              >
                <Activity className="h-6 w-6" />
              </div>
              <p
                className="font-display mt-3.5 text-base font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Aún no hay sesiones registradas
              </p>
              <p
                className="mt-1.5 max-w-sm text-xs leading-relaxed"
                style={{ color: 'var(--text-secondary)' }}
              >
                Completa una práctica guiada, un sprint, un selector de estrategia o una sesión en
                modo Infinito para ver aquí tu evolución.
              </p>
            </div>
          ) : (
            <div className="mt-5">
              <div className="liquid-glass-inset w-full overflow-hidden rounded-3xl p-2 sm:p-3">
                <svg
                  viewBox={`0 0 ${svgW} ${svgH}`}
                  className="h-auto w-full"
                  role="img"
                  aria-label="Gráfica de barras de XP y línea de precisión de las últimas sesiones"
                >
                  {[0, 25, 50, 75, 100].map((pct) => {
                    const y = padT + plotH - (pct / 100) * plotH;
                    const xpTick = Math.round((pct / 100) * maxXp);
                    return (
                      <g key={pct}>
                        <line
                          x1={padL}
                          x2={svgW - padR}
                          y1={y}
                          y2={y}
                          stroke="var(--border-subtle)"
                          strokeDasharray={pct === 0 ? undefined : '4 4'}
                        />
                        <text
                          x={padL - 8}
                          y={y + 4}
                          textAnchor="end"
                          fontSize="10"
                          fill="var(--text-muted)"
                          className="font-mono-num"
                        >
                          {pct}%
                        </text>
                        <text
                          x={svgW - padR + 8}
                          y={y + 4}
                          textAnchor="start"
                          fontSize="10"
                          fill="var(--text-muted)"
                          className="font-mono-num"
                        >
                          {xpTick}xp
                        </text>
                      </g>
                    );
                  })}

                  {chartSessions.map((session, idx) => {
                    const barH = Math.max(4, (session.xpEarned / maxXp) * plotH);
                    const x = padL + barSlotW * idx + (barSlotW - barW) / 2;
                    const y = padT + plotH - barH;
                    const isHovered = hoveredSessionIdx === idx;
                    const barColor =
                      session.mode === 'infinite' ? 'var(--accent-violet)' : 'var(--accent-cyan)';
                    return (
                      <g
                        key={session.id}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSessionIdx(idx)}
                        onMouseLeave={() => setHoveredSessionIdx(null)}
                      >
                        <rect
                          x={x}
                          y={y}
                          width={barW}
                          height={barH}
                          rx={6}
                          fill={barColor}
                          opacity={isHovered ? 0.9 : 0.34}
                          style={{ transition: 'opacity 150ms ease' }}
                        />
                        <text
                          x={x + barW / 2}
                          y={svgH - 21}
                          textAnchor="middle"
                          fontSize="10"
                          fill={isHovered ? 'var(--text-primary)' : 'var(--text-muted)'}
                          className="font-mono-num"
                        >
                          {formatSessionDate(session.date)}
                        </text>
                        <text
                          x={x + barW / 2}
                          y={svgH - 7}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight={session.mode === 'infinite' ? '600' : '400'}
                          fill={
                            session.mode === 'infinite'
                              ? 'var(--accent-violet)'
                              : 'var(--text-muted)'
                          }
                        >
                          {MODE_LABELS[session.mode] ?? session.mode}
                        </text>
                      </g>
                    );
                  })}

                  {accuracyPoints.length > 1 && (
                    <path
                      d={accuracyPath}
                      fill="none"
                      stroke="var(--accent-emerald)"
                      strokeWidth="2.5"
                      strokeLinejoin="round"
                      strokeLinecap="round"
                    />
                  )}

                  {accuracyPoints.map((pt, idx) => {
                    const isHovered = hoveredSessionIdx === idx;
                    return (
                      <g
                        key={`pt_${pt.session.id}`}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredSessionIdx(idx)}
                        onMouseLeave={() => setHoveredSessionIdx(null)}
                      >
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={isHovered ? 6.5 : 4.5}
                          fill="var(--bg-canvas)"
                          stroke="var(--accent-emerald)"
                          strokeWidth="2.5"
                        />
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div
                className="liquid-glass-inset mt-3 flex min-h-10 flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2 text-xs"
                style={{ color: 'var(--text-secondary)' }}
              >
                {activePoint ? (
                  <>
                    <span className="inline-flex items-center gap-2 font-semibold" style={{ color: 'var(--text-primary)' }}>
                      <span
                        className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor:
                            activePoint.session.mode === 'infinite'
                              ? 'var(--accent-violet-soft)'
                              : 'var(--accent-cyan-soft)',
                          color:
                            activePoint.session.mode === 'infinite'
                              ? 'var(--accent-violet)'
                              : 'var(--accent-cyan)',
                        }}
                      >
                        {MODE_LABELS[activePoint.session.mode] ?? activePoint.session.mode}
                      </span>
                      <span>{formatSessionDate(activePoint.session.date)}</span>
                    </span>
                    <span className="font-mono-num">
                      Precisión:{' '}
                      <strong style={{ color: 'var(--accent-emerald)' }}>{activePoint.acc}%</strong>{' '}
                      ({activePoint.session.correctAnswers}/{activePoint.session.totalQuestions}) ·{' '}
                      <strong style={{ color: 'var(--accent-cyan)' }}>
                        +{activePoint.session.xpEarned} XP
                      </strong>{' '}
                      · Medio: {formatMs(activePoint.session.avgTimeMs)}
                    </span>
                  </>
                ) : (
                  <span style={{ color: 'var(--text-muted)' }}>
                    Pasa el cursor sobre cualquier sesión para ver su precisión, XP y tiempo medio.
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Métodos por reforzar (nombres completos y ancho generoso) */}
        <div className="liquid-glass-strong flex min-w-0 flex-col rounded-[30px] p-4 sm:p-6 xl:col-span-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2
                className="font-display text-xl font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Métodos por reforzar
              </h2>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
                Priorizados por repaso espaciado y menor maestría actual
              </p>
            </div>
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
              style={{
                backgroundColor: 'var(--accent-amber-soft)',
                color: 'var(--accent-amber)',
              }}
            >
              <Dumbbell className="h-5 w-5" />
            </div>
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {weakMethods.map((prog) => {
              const method = getMethodById(prog.methodId);
              if (!method) return null;
              const pillar = getPillarById(method.pillar);
              const tone = getMasteryTone(prog.mastery);
              const accuracy =
                prog.attempts > 0 ? Math.round((prog.correct / prog.attempts) * 100) : null;

              return (
                <div
                  key={prog.methodId}
                  className="liquid-glass-inset min-w-0 rounded-2xl p-3.5 sm:p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2.5 sm:gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-full"
                          style={{ backgroundColor: pillar?.color ?? 'var(--accent-cyan)' }}
                        />
                        <h3
                          className="font-display min-w-0 break-words text-sm leading-snug font-semibold"
                          style={{ color: 'var(--text-primary)' }}
                        >
                          {method.name}
                        </h3>
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                          style={{
                            backgroundColor: `color-mix(in srgb, ${pillar?.color ?? 'var(--accent-cyan)'} 12%, transparent)`,
                            color: pillar?.color ?? 'var(--accent-cyan)',
                          }}
                        >
                          {pillar?.title}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onPracticeMethod(prog.methodId)}
                      className="liquid-glass-pill inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                      style={{
                        color: 'var(--accent-cyan)',
                        borderColor: 'color-mix(in srgb, var(--accent-cyan) 32%, var(--glass-edge))',
                      }}
                    >
                      <span>Practicar</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-3 flex items-center gap-3">
                    <div
                      className="h-1.5 flex-1 overflow-hidden rounded-full"
                      style={{ backgroundColor: 'var(--border-subtle)' }}
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${prog.mastery}%`, backgroundColor: tone.text }}
                      />
                    </div>
                    <span
                      className="font-mono-num text-xs font-bold"
                      style={{ color: tone.text }}
                    >
                      {prog.mastery}%
                    </span>
                  </div>

                  <div
                    className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px]"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    <span className="font-mono-num">
                      {accuracy !== null ? `Precisión ${accuracy}%` : 'Sin intentos aún'}
                    </span>
                    {prog.bestTimeMs !== null && (
                      <span className="font-mono-num">Mejor {formatMs(prog.bestTimeMs)}</span>
                    )}
                    <span>{tone.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Mapa de calor de los métodos agrupados por pilar (dinámico: 35 métodos / 10 pilares) */}
      <section className="liquid-glass-strong min-w-0 rounded-[30px] p-4 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              className="font-display text-xl font-semibold sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Mapa de calor de maestría
            </h2>
            <p className="mt-1 text-xs" style={{ color: 'var(--text-muted)' }}>
              Los {METHODS.length} métodos agrupados en los {PILLARS.length} pilares. Abre cualquier
              estrategia en el Laboratorio o practícala directamente en el Dojo.
            </p>
          </div>
          <div
            className="liquid-glass-pill flex flex-wrap items-center gap-3 rounded-full px-4 py-2 text-[11px] font-medium"
            style={{ color: 'var(--text-secondary)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{
                  backgroundColor: 'var(--bg-inset)',
                  border: '1px solid var(--border-strong)',
                }}
              />
              0–24%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-amber)' }}
              />
              25–54%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-cyan)' }}
              />
              55–79%
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: 'var(--accent-emerald)' }}
              />
              80–100%
            </span>
          </div>
        </div>

        <div className="mt-7 space-y-7">
          {groupedMethods.map(({ pillar, methods }) => {
            const pillarAvg =
              methods.length > 0
                ? Math.round(
                    methods.reduce((acc, m) => acc + (state.methodProgress[m.id]?.mastery ?? 0), 0) /
                      methods.length,
                  )
                : 0;

            return (
              <div key={pillar.id}>
                <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: pillar.color }}
                    />
                    <h3
                      className="font-display text-base font-semibold"
                      style={{ color: 'var(--text-primary)' }}
                    >
                      {pillar.title}
                    </h3>
                    <span className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {pillar.subtitle}
                    </span>
                    <span className="font-mono-num text-xs" style={{ color: 'var(--text-muted)' }}>
                      ({methods.length})
                    </span>
                  </div>
                  <span
                    className="font-mono-num rounded-full px-3 py-1 text-[11px] font-semibold"
                    style={{
                      backgroundColor: 'var(--bg-elevated)',
                      border: '1px solid var(--border-strong)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span
                      className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
                      style={{ backgroundColor: pillar.color }}
                    />
                    Media {pillarAvg}%
                  </span>
                </div>

                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {methods.map((method) => {
                    const prog = state.methodProgress[method.id];
                    const mastery = prog?.mastery ?? 0;
                    const attempts = prog?.attempts ?? 0;
                    const correct = prog?.correct ?? 0;
                    const accuracy = attempts > 0 ? Math.round((correct / attempts) * 100) : null;
                    const tone = getMasteryTone(mastery);
                    const visited = state.labMethodsVisited.includes(method.id);

                    return (
                      <article
                        key={method.id}
                        className="flex min-w-0 flex-col justify-between rounded-[24px] p-4 transition-transform duration-150 hover:-translate-y-0.5"
                        style={{
                          backgroundColor: tone.bg,
                          border: `1px solid ${tone.border}`,
                        }}
                      >
                        <div>
                          <div className="flex items-start justify-between gap-2.5">
                            <p
                              className="font-display text-sm leading-snug font-semibold"
                              style={{ color: 'var(--text-primary)' }}
                            >
                              {method.name}
                            </p>
                            <span
                              className="font-mono-num shrink-0 text-sm font-bold"
                              style={{ color: tone.text }}
                            >
                              {mastery}%
                            </span>
                          </div>

                          <div
                            className="mt-3 h-1.5 w-full overflow-hidden rounded-full"
                            style={{ backgroundColor: 'var(--border-subtle)' }}
                          >
                            <div
                              className="h-full rounded-full transition-all duration-300"
                              style={{ width: `${mastery}%`, backgroundColor: tone.text }}
                            />
                          </div>

                          <div
                            className="mt-3 grid grid-cols-2 gap-2 text-[11px]"
                            style={{ color: 'var(--text-secondary)' }}
                          >
                            <div>
                              <span
                                className="block text-[10px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Precisión
                              </span>
                              <span className="font-mono-num font-semibold">
                                {accuracy !== null ? `${accuracy}%` : '—'}
                              </span>
                            </div>
                            <div>
                              <span
                                className="block text-[10px]"
                                style={{ color: 'var(--text-muted)' }}
                              >
                                Mejor tiempo
                              </span>
                              <span className="font-mono-num inline-flex items-center gap-1 font-semibold">
                                <Clock className="h-3 w-3" style={{ color: 'var(--text-muted)' }} />
                                {formatMs(prog?.bestTimeMs ?? null)}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div
                          className="mt-3.5 flex items-center gap-2 border-t pt-3"
                          style={{ borderColor: 'var(--border-subtle)' }}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenMethod(method.id)}
                            className="liquid-glass-pill inline-flex min-h-[38px] flex-1 items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-semibold"
                            style={{ color: 'var(--text-primary)' }}
                          >
                            {visited ? 'Lab ✓' : 'Ver Lab'}
                          </button>
                          <button
                            type="button"
                            onClick={() => onPracticeMethod(method.id)}
                            className="inline-flex min-h-[38px] flex-1 items-center justify-center rounded-full px-2.5 py-1.5 text-xs font-semibold transition-transform active:scale-[0.98] cursor-pointer"
                            style={{
                              backgroundColor: `color-mix(in srgb, ${pillar.color} 86%, #0f172a 14%)`,
                              color: '#ffffff',
                              border: `1px solid color-mix(in srgb, ${pillar.color} 72%, rgba(255,255,255,0.28))`,
                              boxShadow:
                                'inset 0 1px 0 rgba(255,255,255,0.22), 0 3px 10px rgba(15, 23, 42, 0.24)',
                            }}
                          >
                            Practicar
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Galería de Logros (3 columnas limpias, títulos completos) */}
      <section className="liquid-glass-strong rounded-[30px] p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              className="font-display text-xl font-semibold sm:text-2xl"
              style={{ color: 'var(--text-primary)' }}
            >
              Galería de logros
            </h2>
            <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
              {state.unlockedAchievementIds.length} de {ACHIEVEMENTS.length} insignias desbloqueadas
            </p>
          </div>
          <div
            className="font-mono-num rounded-full px-3.5 py-1.5 text-xs font-semibold"
            style={{
              backgroundColor: 'var(--accent-amber-soft)',
              border: '1px solid color-mix(in srgb, var(--accent-amber) 30%, transparent)',
              color: 'var(--accent-amber)',
            }}
          >
            {achievementsPct}% completado
          </div>
        </div>

        <div className="mt-5 grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {ACHIEVEMENTS.map((achievement) => {
            const unlocked = unlockedSet.has(achievement.id);
            return (
              <article
                key={achievement.id}
                className={`flex min-w-0 items-start gap-3.5 rounded-[24px] p-4 transition-all ${
                  unlocked ? 'liquid-glass' : 'liquid-glass-inset'
                }`}
                style={{
                  borderColor: unlocked
                    ? `color-mix(in srgb, ${achievement.color} 34%, var(--glass-edge))`
                    : 'var(--border-subtle)',
                  opacity: unlocked ? 1 : 0.72,
                }}
              >
                <div
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: unlocked
                      ? `color-mix(in srgb, ${achievement.color} 14%, transparent)`
                      : 'var(--bg-surface)',
                    border: `1px solid ${
                      unlocked
                        ? `color-mix(in srgb, ${achievement.color} 28%, transparent)`
                        : 'var(--border-subtle)'
                    }`,
                  }}
                >
                  {renderAchievementIcon(achievement.icon, achievement.color, unlocked)}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3
                      className="font-display text-sm leading-snug font-semibold"
                      style={{
                        color: unlocked ? 'var(--text-primary)' : 'var(--text-secondary)',
                      }}
                    >
                      {achievement.title}
                    </h3>
                    {unlocked ? (
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0"
                        style={{ color: achievement.color }}
                        aria-label="Desbloqueado"
                      />
                    ) : (
                      <Lock
                        className="mt-0.5 h-3.5 w-3.5 shrink-0"
                        style={{ color: 'var(--text-muted)' }}
                        aria-label="Bloqueado"
                      />
                    )}
                  </div>
                  <p
                    className="mt-1 text-xs leading-relaxed"
                    style={{ color: 'var(--text-muted)' }}
                  >
                    {achievement.description}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Gestión de datos locales JSON */}
      <section className="liquid-glass rounded-[30px] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2
              className="font-display text-xl font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              Gestión de datos locales
            </h2>
            <p className="mt-1 text-xs leading-relaxed" style={{ color: 'var(--text-secondary)' }}>
              Tus datos viven exclusivamente en este navegador. Exporta una copia antes de cambiar
              de dispositivo o reiniciar tu progreso.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleExport}
              className="liquid-glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"
              style={{
                color: 'var(--accent-cyan)',
                borderColor: 'color-mix(in srgb, var(--accent-cyan) 32%, var(--glass-edge))',
              }}
            >
              <Download className="h-4 w-4" />
              <span>Exportar JSON</span>
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="liquid-glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              <Upload className="h-4 w-4" />
              <span>Importar JSON</span>
            </button>

            <button
              type="button"
              onClick={() => setResetModalStep(1)}
              className="liquid-glass-pill inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 py-2.5 text-sm font-semibold"
              style={{
                color: 'var(--accent-rose)',
                borderColor: 'color-mix(in srgb, var(--accent-rose) 32%, var(--glass-edge))',
              }}
            >
              <Trash2 className="h-4 w-4" />
              <span>Reiniciar progreso</span>
            </button>
          </div>
        </div>

        {feedback && (
          <div
            role="status"
            className="liquid-glass-inset mt-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-sm"
            style={{
              borderColor:
                feedback.type === 'success'
                  ? 'color-mix(in srgb, var(--accent-emerald) 34%, var(--border-subtle))'
                  : 'color-mix(in srgb, var(--accent-rose) 34%, var(--border-subtle))',
              color:
                feedback.type === 'success' ? 'var(--accent-emerald)' : 'var(--accent-rose)',
            }}
          >
            <span className="font-medium">{feedback.message}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              aria-label="Cerrar aviso"
              className="liquid-glass-pill inline-flex h-7 w-7 items-center justify-center rounded-full"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </section>

      {/* Modal de doble confirmación para reiniciar progreso */}
      {resetModalStep > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="reset-dialog-title"
        >
          <div
            className="fixed inset-0 backdrop-blur-md"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.38)' }}
            onClick={() => setResetModalStep(0)}
          />
          <div className="liquid-glass-strong relative z-10 w-full max-w-md rounded-[30px] p-6">
            <div className="flex items-start gap-3.5">
              <div
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                style={{
                  backgroundColor: 'var(--accent-rose-soft)',
                  color: 'var(--accent-rose)',
                }}
              >
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <p
                  className="text-[11px] font-semibold tracking-[0.14em] uppercase"
                  style={{ color: 'var(--accent-rose)' }}
                >
                  Confirmación {resetModalStep} de 2
                </p>
                <h3
                  id="reset-dialog-title"
                  className="font-display mt-0.5 text-xl font-bold"
                  style={{ color: 'var(--text-primary)' }}
                >
                  {resetModalStep === 1
                    ? '¿Reiniciar todo tu progreso?'
                    : 'Última confirmación: acción irreversible'}
                </h3>
                <p
                  className="mt-2 text-sm leading-relaxed"
                  style={{ color: 'var(--text-secondary)' }}
                >
                  {resetModalStep === 1
                    ? `Se borrarán tus XP, racha diaria, historial de sesiones, maestría de los ${METHODS.length} métodos y logros desbloqueados. Tu tema visual se conservará.`
                    : 'Si no exportaste un archivo JSON, no podrás recuperar estos datos. ¿Deseas borrar definitivamente tu progreso local?'}
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setResetModalStep(0)}
                className="liquid-glass-pill min-h-[42px] rounded-full px-4 py-2 text-sm font-semibold"
                style={{ color: 'var(--text-primary)' }}
              >
                Cancelar
              </button>

              {resetModalStep === 1 ? (
                <button
                  type="button"
                  onClick={() => setResetModalStep(2)}
                  className="liquid-glass-pill min-h-[42px] rounded-full px-4.5 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-amber-soft)',
                    borderColor: 'color-mix(in srgb, var(--accent-amber) 38%, var(--glass-edge))',
                    color: 'var(--accent-amber)',
                  }}
                >
                  Sí, continuar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleConfirmReset}
                  className="liquid-glass-pill inline-flex min-h-[42px] items-center gap-1.5 rounded-full px-4.5 py-2 text-sm font-semibold"
                  style={{
                    backgroundColor: 'var(--accent-rose-soft)',
                    borderColor: 'color-mix(in srgb, var(--accent-rose) 42%, var(--glass-edge))',
                    color: 'var(--accent-rose)',
                  }}
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Borrar definitivamente</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
