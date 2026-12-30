import { Info, RotateCcw } from 'lucide-react';
import { THEMES, THEME_ORDER } from '../constants/themes';

export function Header({
  revisedCount,
  totalCount,
  themeRevisedCounts,
  themeTotals,
  onResetProgress,
  onOpenAbout,
}) {
  const percentage = totalCount > 0 ? Math.round((revisedCount / totalCount) * 100) : 0;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d14]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex items-center gap-3.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-700/80 bg-slate-900 shadow-inner"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none">
              <rect x="3" y="9" width="2.75" height="6" rx="1.375" fill="#818cf8" />
              <rect x="8.08" y="4" width="2.75" height="16" rx="1.375" fill="#34d399" />
              <rect x="13.17" y="6.5" width="2.75" height="11" rx="1.375" fill="#a78bfa" />
              <rect x="18.25" y="9.5" width="2.75" height="5" rx="1.375" fill="#fbbf24" />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight text-slate-50 sm:text-xl">
                Oxford Biochem Pod
              </h1>
              <button
                type="button"
                onClick={onOpenAbout}
                title="About this resource & disclaimers"
                aria-label="About this resource"
                className="inline-flex h-6 w-6 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
              >
                <Info className="h-3.5 w-3.5" />
              </button>
            </div>
            <p className="text-xs text-slate-400 sm:text-sm">
              Unofficial student revision podcasts &amp; notes · 2024 matriculation
            </p>
          </div>
        </div>

        <div className="flex w-full flex-col gap-2 sm:w-72 md:w-80">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">
              Revision progress
            </span>
            <div className="flex items-center gap-2">
              <span className="font-mono font-medium text-slate-200 tabular-nums">
                {revisedCount} / {totalCount} revised
              </span>
              {revisedCount > 0 && (
                <button
                  type="button"
                  onClick={onResetProgress}
                  title="Reset revision progress"
                  aria-label="Reset revision progress"
                  className="inline-flex items-center rounded p-0.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-300"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          <div
            className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800/90 ring-1 ring-inset ring-slate-700/50"
            role="progressbar"
            aria-valuenow={revisedCount}
            aria-valuemin={0}
            aria-valuemax={totalCount}
            aria-label={`${revisedCount} of ${totalCount} episodes revised`}
          >
            {THEME_ORDER.map((code) => {
              const count = themeRevisedCounts[code] || 0;
              if (count === 0) return null;
              const width = (count / totalCount) * 100;
              return (
                <div
                  key={code}
                  style={{ width: `${width}%` }}
                  className={`${THEMES[code].progressSegment} h-full transition-all duration-300 ease-out`}
                  title={`${THEMES[code].name}: ${count}/${themeTotals[code] || 0} revised`}
                />
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[11px] text-slate-500">
            <div className="flex items-center gap-2.5">
              {THEME_ORDER.map((code) => (
                <span key={code} className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <span className={`h-1.5 w-1.5 rounded-full ${THEMES[code].dotClass}`} />
                  <span>
                    {themeRevisedCounts[code] || 0}/{themeTotals[code] || 0}
                  </span>
                </span>
              ))}
            </div>
            <span className="font-mono tabular-nums">{percentage}%</span>
          </div>
        </div>
      </div>
    </header>
  );
}
