import { Play, X } from 'lucide-react';
import { THEMES } from '../constants/themes';
import { formatRemaining, formatTime } from '../utils/audio';

export function ContinueListening({ episode, savedPosition, onResume, onDismiss }) {
  if (!episode || !savedPosition) return null;

  const theme = THEMES[episode.theme] || THEMES.MP;
  const duration = savedPosition.duration || 0;
  const time = savedPosition.time || 0;
  const remaining = duration > 0 ? Math.max(0, duration - time) : 0;
  const progressPct = duration > 0 ? Math.min(100, (time / duration) * 100) : 0;

  return (
    <section
      aria-label="Continue listening"
      className="mb-5 overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/75 shadow-lg shadow-black/20"
    >
      <div className="flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span
            className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 font-mono text-xs font-semibold ${theme.badgeClass}`}
          >
            {episode.id}
          </span>
          <div className="min-w-0">
            <p className="text-[11px] font-medium tracking-wide text-slate-400 uppercase">
              Continue listening
            </p>
            <p className="truncate text-sm font-medium text-slate-100" title={episode.title}>
              {episode.title}
            </p>
            <p className="font-mono text-[11px] text-slate-400 tabular-nums">
              At {formatTime(time)}
              {remaining > 0 ? ` · ${formatRemaining(remaining)}` : ''}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => onResume(episode)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition ${theme.playButtonClass}`}
          >
            <Play className="h-3.5 w-3.5 fill-current" />
            <span>Resume</span>
          </button>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Dismiss continue listening banner"
            title="Dismiss"
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {progressPct > 0 && (
        <div className="h-[3px] w-full bg-slate-800/80">
          <div
            className={`h-full ${theme.progressSegment} transition-all duration-300`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      )}
    </section>
  );
}
