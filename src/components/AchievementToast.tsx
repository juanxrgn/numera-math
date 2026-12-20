import { useEffect, useState } from 'react';
import {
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
  Flame,
  FlaskConical,
  Gamepad2,
  Gauge,
  GraduationCap,
  Grid,
  Hash,
  Infinity as InfinityIcon,
  Layers,
  ListOrdered,
  Medal,
  Minus,
  Orbit,
  Percent,
  Plus,
  Rocket,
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
  TrendingUp,
  Trophy,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import { useProgressStore } from '../store/useProgressStore';

const ICON_MAP: Record<string, LucideIcon> = {
  award: Award,
  trophy: Trophy,
  medal: Medal,
  flame: Flame,
  zap: Zap,
  target: Target,
  compass: Compass,
  brain: Brain,
  sparkles: Award,
  star: Star,
  shield: Shield,
  clock: Clock,
  timer: Timer,
  check: CheckCircle2,
  'check-circle': CheckCircle2,
  'check-circle-2': CheckCircle2,
  book: BookOpen,
  'book-open': BookOpen,
  rocket: Rocket,
  crown: Crown,
  layers: Layers,
  shopping: ShoppingBag,
  'shopping-bag': ShoppingBag,
  shoppingbag: ShoppingBag,
  plus: Plus,
  minus: Minus,
  x: X,
  divide: Divide,
  percent: Percent,
  sigma: Sigma,
  graduation: GraduationCap,
  'graduation-cap': GraduationCap,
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

function renderAchievementGlyph(icon: string, color: string) {
  const normalized = icon.trim().toLowerCase();
  const LucideGlyph = ICON_MAP[normalized] ?? Award;

  return <LucideGlyph className="h-5 w-5" style={{ color }} aria-hidden="true" />;
}

export function AchievementToast() {
  const { pendingAchievement, dismissAchievement } = useProgressStore();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!pendingAchievement) {
      setVisible(false);
      return;
    }

    const enterFrame = window.requestAnimationFrame(() => setVisible(true));
    const timer = window.setTimeout(() => {
      setVisible(false);
      window.setTimeout(() => dismissAchievement(), 220);
    }, 5200);

    return () => {
      window.cancelAnimationFrame(enterFrame);
      window.clearTimeout(timer);
    };
  }, [pendingAchievement, dismissAchievement]);

  if (!pendingAchievement) {
    return null;
  }

  const accent = pendingAchievement.color || 'var(--accent-amber)';

  const handleClose = () => {
    setVisible(false);
    window.setTimeout(() => dismissAchievement(), 180);
  };

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="Nuevo logro desbloqueado"
      className="no-print fixed right-4 bottom-4 z-50 w-[calc(100vw-2rem)] max-w-sm transition-all duration-300 ease-out sm:right-6 sm:bottom-6"
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0) scale(1)' : 'translateY(14px) scale(0.97)',
      }}
    >
      <div className="liquid-glass-strong relative overflow-hidden rounded-[28px] p-4">
        <div
          className="pointer-events-none absolute inset-x-6 top-0 h-px"
          style={{
            background: `linear-gradient(90deg, transparent, color-mix(in srgb, ${accent} 55%, transparent), transparent)`,
          }}
        />

        <div className="flex items-start gap-3.5">
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: `color-mix(in srgb, ${accent} 13%, transparent)`,
              border: `1px solid color-mix(in srgb, ${accent} 24%, transparent)`,
            }}
          >
            {renderAchievementGlyph(pendingAchievement.icon, accent)}
          </div>

          <div className="min-w-0 flex-1 pr-7">
            <p
              className="text-[11px] font-semibold tracking-[0.12em] uppercase"
              style={{ color: accent }}
            >
              Logro desbloqueado
            </p>
            <h3
              className="font-display mt-0.5 text-[15px] leading-snug font-semibold"
              style={{ color: 'var(--text-primary)' }}
            >
              {pendingAchievement.title}
            </h3>
            <p
              className="mt-1 text-xs leading-relaxed"
              style={{ color: 'var(--text-secondary)' }}
            >
              {pendingAchievement.description}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar notificación de logro"
            className="liquid-glass-pill absolute top-3.5 right-3.5 inline-flex h-7 w-7 items-center justify-center rounded-full"
            style={{ color: 'var(--text-muted)' }}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <div
          className="mt-3.5 h-[3px] w-full overflow-hidden rounded-full"
          style={{ backgroundColor: 'var(--border-subtle)' }}
        >
          <div
            key={pendingAchievement.id}
            className="h-full origin-left rounded-full opacity-80"
            style={{
              backgroundColor: accent,
              animation: 'numera-toast-progress 5.2s linear forwards',
            }}
          />
        </div>

        <style>{`
          @keyframes numera-toast-progress {
            from { transform: scaleX(1); }
            to { transform: scaleX(0); }
          }
        `}</style>
      </div>
    </aside>
  );
}
