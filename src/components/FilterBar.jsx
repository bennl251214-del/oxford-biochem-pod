import { useEffect, useRef } from 'react';
import { CircleDashed, LayoutGrid, List, Search, X } from 'lucide-react';
import { THEMES, THEME_ORDER } from '../constants/themes';

export function FilterBar({
  selectedTheme,
  onSelectTheme,
  searchQuery,
  onSearchChange,
  unrevisedOnly,
  onToggleUnrevisedOnly,
  themeTotals,
  totalEpisodes,
  viewMode,
  onViewModeChange,
}) {
  const inputRef = useRef(null);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key !== '/' || event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      event.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <section aria-label="Search and theme filters" className="mb-6 flex flex-col gap-3.5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by code (e.g. CC2, TS10) or topic (e.g. PMF, viruses, cancer)..."
            aria-label="Search episodes"
            className="h-11 w-full rounded-xl border border-slate-800 bg-slate-900/75 pr-16 pl-10 text-sm text-slate-100 placeholder-slate-500 transition outline-none focus:border-slate-600 focus:bg-slate-900 focus:ring-2 focus:ring-indigo-500/25"
          />
          {searchQuery ? (
            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded border border-slate-700/80 bg-slate-800/70 px-1.5 py-0.5 font-mono text-[11px] text-slate-400 sm:inline-block"
            >
              /
            </kbd>
          )}
        </div>

        <div
          className="inline-flex shrink-0 self-end rounded-xl border border-slate-800 bg-slate-900/75 p-1 sm:self-auto"
          role="group"
          aria-label="Layout view"
        >
          <button
            type="button"
            onClick={() => onViewModeChange('grid')}
            aria-pressed={viewMode === 'grid'}
            title="Grid view"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              viewMode === 'grid'
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Grid</span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('list')}
            aria-pressed={viewMode === 'list'}
            title="List view"
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
              viewMode === 'list'
                ? 'bg-slate-800 text-slate-100 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">List</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter by module theme">
        <button
          type="button"
          role="tab"
          aria-selected={selectedTheme === 'ALL'}
          onClick={() => onSelectTheme('ALL')}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
            selectedTheme === 'ALL'
              ? 'border-slate-500/70 bg-slate-100 text-slate-950 shadow-sm'
              : 'border-slate-800 bg-slate-900/60 text-slate-300 hover:border-slate-600 hover:text-slate-100'
          }`}
        >
          <span>All</span>
          <span
            className={`font-mono text-[11px] tabular-nums ${
              selectedTheme === 'ALL' ? 'text-slate-600' : 'text-slate-500'
            }`}
          >
            {totalEpisodes}
          </span>
        </button>

        {THEME_ORDER.map((code) => {
          const theme = THEMES[code];
          const isActive = selectedTheme === code;
          return (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => onSelectTheme(code)}
              className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                isActive ? theme.pillActiveClass : `bg-slate-900/60 ${theme.pillIdleClass}`
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${theme.dotClass}`} aria-hidden="true" />
              <span className="font-mono font-semibold">{code}</span>
              <span className="hidden text-slate-400 md:inline">·</span>
              <span className="hidden md:inline">{theme.name}</span>
              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                {themeTotals[code] || 0}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={onToggleUnrevisedOnly}
          aria-pressed={unrevisedOnly}
          title="Show only episodes you haven't marked as revised"
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition sm:ml-auto ${
            unrevisedOnly
              ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
              : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-600 hover:text-slate-200'
          }`}
        >
          <CircleDashed className="h-3.5 w-3.5" />
          <span>Unrevised only</span>
        </button>
      </div>
    </section>
  );
}
