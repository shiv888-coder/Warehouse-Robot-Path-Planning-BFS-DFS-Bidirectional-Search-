import { Moon, Sun } from 'lucide-react';

interface HeaderProps {
  isDark: boolean;
  onToggleTheme: () => void;
}

export function Header({ isDark, onToggleTheme }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800/90 bg-white/95 dark:bg-[#09101D]/95 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Industrial System Title */}
        <a
          href="#simulator"
          className="text-base sm:text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500 rounded"
        >
          AGV Warehouse Control
        </a>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <a
            href="#simulator"
            className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Warehouse Floor
          </a>
          <a
            href="#comparison"
            className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Comparison
          </a>
          <a
            href="#algorithm-guide"
            className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Algorithm Guide
          </a>
          <a
            href="#project-info"
            className="hover:text-orange-600 dark:hover:text-orange-400 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Project Info
          </a>
        </nav>

        {/* Zone 3: Single theme action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            data-testid="theme-toggle"
            onClick={onToggleTheme}
            aria-label={isDark ? 'Switch to light theme' : 'Switch to industrial dark theme'}
            aria-pressed={isDark}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 hover:bg-slate-100 dark:bg-[#132036] dark:hover:bg-[#1A2B48] text-slate-800 dark:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                <span>Light Mode</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5 text-slate-700" aria-hidden="true" />
                <span>Dark Navy</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
