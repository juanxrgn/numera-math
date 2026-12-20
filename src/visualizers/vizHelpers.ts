export type AccentKey = 'cyan' | 'amber' | 'emerald' | 'rose' | 'violet';

export interface AccentToken {
  key: AccentKey;
  solid: string;
  soft: string;
  label: string;
}

export const COLORS = {
  bgCanvas: 'var(--bg-canvas)',
  bgSurface: 'var(--bg-surface)',
  bgSurfaceStrong: 'var(--bg-surface-strong)',
  bgElevated: 'var(--bg-elevated)',
  bgInset: 'var(--bg-inset)',
  glassBorder: 'var(--glass-border)',
  glassEdge: 'var(--glass-edge)',
  glassSpecular: 'var(--glass-specular)',
  glassSpecularSoft: 'var(--glass-specular-soft)',
  borderSubtle: 'var(--border-subtle)',
  borderStrong: 'var(--border-strong)',
  textPrimary: 'var(--text-primary)',
  textSecondary: 'var(--text-secondary)',
  textMuted: 'var(--text-muted)',
  cyan: 'var(--accent-cyan)',
  amber: 'var(--accent-amber)',
  emerald: 'var(--accent-emerald)',
  rose: 'var(--accent-rose)',
  violet: 'var(--accent-violet)',
  slate: 'var(--accent-slate)',
  cyanSoft: 'var(--accent-cyan-soft)',
  amberSoft: 'var(--accent-amber-soft)',
  emeraldSoft: 'var(--accent-emerald-soft)',
  roseSoft: 'var(--accent-rose-soft)',
  violetSoft: 'var(--accent-violet-soft)',
} as const;

export const STEP_PALETTE: AccentToken[] = [
  { key: 'cyan', solid: COLORS.cyan, soft: COLORS.cyanSoft, label: 'Cian' },
  { key: 'amber', solid: COLORS.amber, soft: COLORS.amberSoft, label: 'Ámbar' },
  { key: 'emerald', solid: COLORS.emerald, soft: COLORS.emeraldSoft, label: 'Esmeralda' },
  { key: 'violet', solid: COLORS.violet, soft: COLORS.violetSoft, label: 'Violeta' },
  { key: 'rose', solid: COLORS.rose, soft: COLORS.roseSoft, label: 'Rosa' },
];

export function getStepAccent(index: number): AccentToken {
  const safe = ((Math.floor(index) % STEP_PALETTE.length) + STEP_PALETTE.length) % STEP_PALETTE.length;
  return STEP_PALETTE[safe];
}

export type StepVisualState = 'done' | 'active' | 'future';

export function getStepState(
  itemStep: number,
  activeStep: number,
  totalSteps: number
): StepVisualState {
  if (totalSteps <= 1) return 'active';
  if (itemStep === activeStep) return 'active';
  if (itemStep < activeStep || activeStep >= totalSteps - 1) return 'done';
  return 'future';
}

export function getStateOpacity(state: StepVisualState, futureOpacity = 0.24): number {
  if (state === 'active') return 1;
  if (state === 'done') return 0.92;
  return futureOpacity;
}

export function formatNum(n: number, maxDecimals = 4): string {
  if (!Number.isFinite(n)) return '—';
  const cleaned = Math.abs(n) < 1e-9 ? 0 : Math.abs(n - Math.round(n)) < 1e-7 ? Math.round(n) : n;
  return new Intl.NumberFormat('es-ES', {
    maximumFractionDigits: maxDecimals,
    useGrouping: Math.abs(cleaned) >= 1000,
  }).format(cleaned);
}

export function formatSigned(n: number, maxDecimals = 4): string {
  if (n > 0) return `+${formatNum(n, maxDecimals)}`;
  if (n < 0) return `−${formatNum(Math.abs(n), maxDecimals)}`;
  return '0';
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function placeLabelEs(place: number): string {
  if (place >= 1000000) return 'Millones';
  if (place >= 100000) return 'C. mil';
  if (place >= 10000) return 'D. mil';
  if (place >= 1000) return 'Millares';
  if (place >= 100) return 'Centenas';
  if (place >= 10) return 'Decenas';
  return 'Unidades';
}

export function placeShortEs(placePower: number): string {
  if (placePower >= 100000) return 'CM';
  if (placePower >= 10000) return 'DM';
  if (placePower >= 1000) return 'UM';
  if (placePower >= 100) return 'C';
  if (placePower >= 10) return 'D';
  return 'U';
}

export function sanitizeSvgId(rawId: string): string {
  return rawId.replace(/[^a-zA-Z0-9_-]/g, '');
}

export interface VisualizerCommonProps<T> {
  data: T;
  activeStep: number;
  totalSteps: number;
  problemText?: string;
}

export const SVG_CLASS_NAME = 'w-full h-auto max-h-[380px] select-none';
