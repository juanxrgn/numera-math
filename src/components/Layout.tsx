import React from 'react';
import {
  BarChart3,
  BookOpen,
  Compass,
  Flame,
  Gamepad2,
  Home,
  Moon,
  ShoppingBag,
  Sun,
  Swords,
} from 'lucide-react';
import type { AppRoute } from '../types/math';
import { useProgressStore } from '../store/useProgressStore';

interface LayoutProps {
  activeRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenCheatSheet: () => void;
  children: React.ReactNode;
}

interface NavItem {
  route: AppRoute;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { route: 'dashboard', label: 'Inicio', shortLabel: 'Inicio', icon: Home },
  { route: 'lab', label: 'Laboratorio', shortLabel: 'Lab', icon: Compass },
  { route: 'dojo', label: 'Dojo', shortLabel: 'Dojo', icon: Swords },
  { route: 'games', label: 'Juegos', shortLabel: 'Juegos', icon: Gamepad2 },
  { route: 'everyday', label: 'Vida Real', shortLabel: 'Diario', icon: ShoppingBag },
  { route: 'progress', label: 'Progreso', shortLabel: 'Progreso', icon: BarChart3 },
];

const NumeraLogo: React.FC<{ isDark: boolean }> = ({ isDark }) => (
  <div className="flex items-center gap-2.5 select-none">
    <div
      className="w-8 h-8 rounded-[10px] flex items-center justify-center shrink-0"
      style={{
        backgroundColor: isDark ? 'rgba(255, 255, 255, 0.1)' : 'rgba(15, 23, 42, 0.9)',
        boxShadow: isDark
          ? 'inset 0 1px 0 rgba(255,255,255,0.18)'
          : '0 2px 8px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255,255,255,0.16)',
      }}
    >
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <rect x="4" y="4" width="6.5" height="6.5" rx="1.8" stroke="#ffffff" strokeWidth="1.9" />
        <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.8" fill="#ffffff" fillOpacity="0.92" />
        <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.8" fill="#ffffff" fillOpacity="0.4" />
        <circle cx="16.75" cy="16.75" r="3.25" stroke="#ffffff" strokeWidth="1.9" />
      </svg>
    </div>
    <span
      className="font-display font-semibold text-[16px] tracking-[-0.03em] leading-none"
      style={{ color: 'var(--text-primary)' }}
    >
      Numera
    </span>
  </div>
);

export const Layout: React.FC<LayoutProps> = ({
  activeRoute,
  onNavigate,
  onOpenCheatSheet,
  children,
}) => {
  const { state, levelInfo, toggleTheme } = useProgressStore();
  const isDark = state.theme === 'dark';

  const activePillStyle: React.CSSProperties = isDark
    ? {
        backgroundColor: 'rgba(255, 255, 255, 0.16)',
        color: 'var(--text-primary)',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.24), 0 4px 12px rgba(0, 0, 0, 0.32)',
      }
    : {
        backgroundColor: 'rgba(255, 255, 255, 0.94)',
        color: 'var(--text-primary)',
        boxShadow: '0 2px 10px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 1)',
      };

  return (
    <div className="liquid-canvas min-h-screen flex flex-col">
      {/* Desktop Floating Liquid Glass Top Dock */}
      <header className="no-print hidden lg:block sticky top-3 z-40 mx-auto w-full max-w-6xl px-4">
        <div className="liquid-glass-strong rounded-full px-3 py-2 flex items-center justify-between gap-4">
          {/* Brand */}
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="pl-1.5 pr-2 py-1 rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 transition-opacity hover:opacity-85"
            aria-label="Ir a inicio de Numera"
          >
            <NumeraLogo isDark={isDark} />
          </button>

          {/* Centered Capsule Segmented Control */}
          <nav
            className="liquid-glass-inset rounded-full p-1 flex items-center gap-0.5"
            aria-label="Navegación principal"
          >
            {NAV_ITEMS.map((item) => {
              const active = activeRoute === item.route;
              const Icon = item.icon;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  aria-current={active ? 'page' : undefined}
                  className="h-8 px-3.5 rounded-full inline-flex items-center gap-1.5 text-[13px] font-medium transition-all duration-200 cursor-pointer whitespace-nowrap"
                  style={
                    active
                      ? activePillStyle
                      : {
                          color: 'var(--text-secondary)',
                          backgroundColor: 'transparent',
                        }
                  }
                >
                  <Icon className="w-3.5 h-3.5 opacity-80" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-1.5 pr-0.5">
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              title={`${levelInfo.title} · ${state.xp} XP · Elo ${state.eloRating}`}
              className="liquid-glass-pill h-8 px-3 rounded-full inline-flex items-center gap-2 text-xs font-medium cursor-pointer whitespace-nowrap"
              style={{ color: 'var(--text-primary)' }}
            >
              <span className="font-mono-num font-semibold" style={{ color: 'var(--accent-cyan)' }}>
                Nv.{levelInfo.level}
              </span>
              <span className="w-px h-3" style={{ backgroundColor: 'var(--border-strong)' }} />
              <span className="font-mono-num font-semibold" style={{ color: 'var(--accent-violet)' }}>
                Elo {state.eloRating}
              </span>
              <span className="w-px h-3" style={{ backgroundColor: 'var(--border-strong)' }} />
              <span className="inline-flex items-center gap-1 font-mono-num font-semibold" style={{ color: 'var(--accent-amber)' }}>
                <Flame className="w-3 h-3 fill-current" />
                {state.streakDays}d
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCheatSheet}
              className="liquid-glass-pill h-8 px-3 rounded-full inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
              aria-label="Abrir chuleta rápida"
            >
              <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
              <span>Chuleta</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              title={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="liquid-glass-pill h-8 w-8 rounded-full inline-flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Floating Top Header */}
      <header className="no-print lg:hidden sticky top-0 z-40 px-3 safe-top">
        <div className="liquid-glass-strong rounded-full px-3 py-2 flex items-center justify-between gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="pl-1 min-h-[40px] inline-flex items-center shrink-0 cursor-pointer focus:outline-none"
            aria-label="Ir a inicio de Numera"
          >
            <NumeraLogo isDark={isDark} />
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('progress')}
              className="liquid-glass-pill h-10 min-w-[40px] px-3 rounded-full inline-flex items-center gap-1.5 font-mono-num text-xs font-semibold cursor-pointer"
              style={{ color: 'var(--text-primary)' }}
              title={`Elo ${state.eloRating} · Racha ${state.streakDays}d`}
            >
              <span style={{ color: 'var(--accent-violet)' }}>{state.eloRating}</span>
              <span className="w-px h-3" style={{ backgroundColor: 'var(--border-strong)' }} />
              <span className="inline-flex items-center gap-0.5" style={{ color: 'var(--accent-amber)' }}>
                <Flame className="w-3.5 h-3.5 fill-current" />
                {state.streakDays}d
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenCheatSheet}
              aria-label="Abrir chuleta rápida"
              className="liquid-glass-pill h-10 w-10 min-w-[40px] rounded-full inline-flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="liquid-glass-pill h-10 w-10 min-w-[40px] rounded-full inline-flex items-center justify-center cursor-pointer"
              style={{ color: 'var(--text-secondary)' }}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Stage */}
      <main className="flex-1 w-full min-w-0 max-w-6xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 pb-32 lg:pb-16">
        {children}
      </main>

      {/* Mobile Floating Glass Bottom Tab Bar */}
      <nav
        className="no-print lg:hidden fixed inset-x-3 z-40"
        style={{ bottom: 'max(0.75rem, env(safe-area-inset-bottom))' }}
        aria-label="Navegación móvil"
      >
        <div className="liquid-glass-strong rounded-[28px] p-1.5 grid grid-cols-6 gap-0.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => onNavigate(item.route)}
                aria-current={active ? 'page' : undefined}
                className="flex flex-col items-center justify-center gap-0.5 min-h-[46px] py-1.5 px-0.5 rounded-[22px] transition-all duration-150 cursor-pointer min-w-0"
                style={
                  active
                    ? activePillStyle
                    : { color: 'var(--text-muted)', backgroundColor: 'transparent' }
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[10px] font-medium leading-snug text-center max-w-full">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
};
