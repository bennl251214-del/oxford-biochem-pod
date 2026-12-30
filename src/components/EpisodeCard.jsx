import { Check, Clock, Download, FileText, Pause, Play, VolumeX } from 'lucide-react';
import { THEMES } from '../constants/themes';
import { formatRemaining, resolveAudioUrl } from '../utils/audio';

function Equalizer({ colorClass, isPlaying }) {
  return (
    <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
      <span
        className={`w-[2px] rounded-full ${colorClass} ${isPlaying ? 'eq-bar h-3' : 'eq-bar-paused h-3'}`}
        style={{ animationDelay: '0ms' }}
      />
      <span
        className={`w-[2px] rounded-full ${colorClass} ${isPlaying ? 'eq-bar h-3' : 'eq-bar-paused h-3'}`}
        style={{ animationDelay: '220ms' }}
      />
      <span
        className={`w-[2px] rounded-full ${colorClass} ${isPlaying ? 'eq-bar h-3' : 'eq-bar-paused h-3'}`}
        style={{ animationDelay: '440ms' }}
      />
    </span>
  );
}

export function EpisodeCard({
  episode,
  isCurrent,
  isPlaying,
  isRevised,
  availability,
  notesAvailability,
  savedPosition,
  displayDuration,
  viewMode,
  onPlayToggle,
  onOpenNotes,
  onToggleRevised,
}) {
  const theme = THEMES[episode.theme] || THEMES.MP;
  const isMissing = availability === 'missing';
  const hasNotes = notesAvailability === 'available' || notesAvailability === 'unknown';
  const checkboxId = `revised-${episode.id}`;
  const audioHref = resolveAudioUrl(episode.audioUrl);

  const savedTime = savedPosition?.time || 0;
  const savedDuration = savedPosition?.duration || 0;
  const hasResume = !isMissing && savedTime >= 15 && savedDuration > 0 && savedDuration - savedTime > 15;
  const resumePct = hasResume ? Math.min(100, (savedTime / savedDuration) * 100) : 0;
  const remainingLabel = hasResume ? formatRemaining(savedDuration - savedTime) : '';

  const downloadButton = !isMissing ? (
    <a
      href={audioHref}
      download={`${episode.id}.m4a`}
      aria-label={`Download ${episode.id} audio for offline listening`}
      title="Download audio"
      className="inline-flex h-[30px] w-[30px] items-center justify-center rounded-lg border border-slate-800 bg-slate-900/70 text-slate-400 transition hover:border-slate-600 hover:bg-slate-800 hover:text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
    >
      <Download className="h-3.5 w-3.5" />
    </a>
  ) : null;

  const notesButton = hasNotes ? (
    <button
      type="button"
      onClick={() => onOpenNotes(episode)}
      aria-label={`Open lecture notes for ${episode.id}: ${episode.title}`}
      title="View lecture notes (PDF)"
      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/60 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60"
    >
      <FileText className="h-3.5 w-3.5 shrink-0 text-slate-400" />
      <span>Notes</span>
    </button>
  ) : null;

  const playControl = isMissing ? (
    <span
      className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900/80 px-3 py-1.5 text-xs font-medium text-slate-500 select-none"
      title={`Audio file not found at ${episode.audioUrl}`}
    >
      <VolumeX className="h-3.5 w-3.5 shrink-0" />
      <span>Audio coming soon</span>
    </span>
  ) : (
    <button
      type="button"
      onClick={() => onPlayToggle(episode)}
      aria-label={
        isCurrent && isPlaying
          ? `Pause ${episode.id}: ${episode.title}`
          : `Play ${episode.id}: ${episode.title}`
      }
      className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400/60 ${
        isCurrent ? theme.playActiveClass : theme.playButtonClass
      }`}
    >
      {isCurrent && isPlaying ? (
        <>
          <Pause className="h-3.5 w-3.5 fill-current" />
          <span>Pause</span>
        </>
      ) : (
        <>
          <Play className="h-3.5 w-3.5 fill-current" />
          <span>{hasResume && !isCurrent ? 'Resume' : 'Play'}</span>
        </>
      )}
    </button>
  );

  const revisedControl = (
    <label
      htmlFor={checkboxId}
      className={`inline-flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1 text-xs font-medium transition select-none ${
        isRevised
          ? 'text-emerald-300 hover:text-emerald-200'
          : 'text-slate-400 hover:text-slate-200'
      }`}
    >
      <input
        id={checkboxId}
        type="checkbox"
        checked={isRevised}
        onChange={() => onToggleRevised(episode.id)}
        className="peer sr-only"
      />
      <span
        className={`flex h-4 w-4 items-center justify-center rounded border transition peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-400/60 ${
          isRevised
            ? 'border-emerald-400/80 bg-emerald-500/25 text-emerald-300'
            : 'border-slate-600 bg-slate-900/90 text-transparent group-hover:border-slate-500'
        }`}
      >
        <Check className="h-3 w-3 stroke-[2.75]" />
      </span>
      <span>{isRevised ? 'Revised' : 'Mark as revised'}</span>
    </label>
  );

  const cardSurface = isCurrent
    ? `bg-slate-900/95 ring-1 ${theme.accentRing} shadow-lg shadow-black/30`
    : isRevised
      ? 'border-slate-800/70 bg-slate-900/40 hover:border-slate-700/80 hover:bg-slate-900/65'
      : 'border-slate-800/80 bg-slate-900/65 hover:border-slate-700 hover:bg-slate-900/90';

  if (viewMode === 'list') {
    return (
      <article
        className={`group relative overflow-hidden flex flex-col gap-3 rounded-xl border px-4 py-3.5 transition-all duration-150 sm:flex-row sm:items-center sm:justify-between ${cardSurface}`}
      >
        <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
          <span
            className={`inline-flex w-14 shrink-0 items-center justify-center rounded-md border px-2 py-1 font-mono text-xs font-semibold tracking-wide ${theme.badgeClass}`}
          >
            {episode.id}
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2
                className={`truncate text-sm font-medium sm:text-[15px] ${
                  isRevised ? 'text-slate-300' : 'text-slate-100'
                }`}
                title={episode.title}
              >
                {episode.title}
              </h2>
              {isCurrent && !isMissing && (
                <Equalizer colorClass={theme.dotClass} isPlaying={isPlaying} />
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-slate-500">
              <span className="truncate">{theme.name}</span>
              {displayDuration && (
                <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                  <Clock className="h-3 w-3" />
                  {displayDuration}
                </span>
              )}
              {remainingLabel && (
                <span className={`font-mono text-[11px] tabular-nums ${theme.accentText}`}>
                  {remainingLabel}
                </span>
              )}
              {episode.notes && <span className="truncate text-slate-400">{episode.notes}</span>}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-2.5 border-t border-slate-800/70 pt-2.5 sm:justify-end sm:border-t-0 sm:pt-0">
          {revisedControl}
          <div className="flex items-center gap-1.5">
            {notesButton}
            {downloadButton}
            {playControl}
          </div>
        </div>

        {hasResume && (
          <div className="absolute right-0 bottom-0 left-0 h-[2px] bg-slate-800/70">
            <div className={`h-full ${theme.progressSegment}`} style={{ width: `${resumePct}%` }} />
          </div>
        )}
      </article>
    );
  }

  return (
    <article
      className={`group relative overflow-hidden flex h-full flex-col rounded-2xl border p-4.5 transition-all duration-150 ${cardSurface}`}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={`inline-flex shrink-0 items-center rounded-md border px-2 py-0.5 font-mono text-xs font-semibold tracking-wide ${theme.badgeClass}`}
          >
            {episode.id}
          </span>
          <span className="truncate text-[11px] font-medium text-slate-500">
            {theme.shortName}
          </span>
        </div>

        {isCurrent && !isMissing ? (
          <Equalizer colorClass={theme.dotClass} isPlaying={isPlaying} />
        ) : (
          displayDuration && (
            <span className="inline-flex shrink-0 items-center gap-1 font-mono text-[11px] text-slate-400 tabular-nums">
              <Clock className="h-3 w-3 text-slate-500" />
              {displayDuration}
            </span>
          )
        )}
      </div>

      <h2
        className={`text-[15px] leading-snug font-medium ${
          isRevised ? 'text-slate-300' : 'text-slate-100'
        }`}
      >
        {episode.title}
      </h2>

      {remainingLabel && (
        <p className={`mt-1.5 font-mono text-[11px] tabular-nums ${theme.accentText}`}>
          {remainingLabel}
        </p>
      )}

      {episode.notes && (
        <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-400">
          {episode.notes}
        </p>
      )}

      <div className="mt-auto pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/75 pt-3.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {playControl}
            {notesButton}
            {downloadButton}
          </div>
          {revisedControl}
        </div>
      </div>

      {hasResume && (
        <div className="absolute right-0 bottom-0 left-0 h-[2.5px] bg-slate-800/70">
          <div className={`h-full ${theme.progressSegment}`} style={{ width: `${resumePct}%` }} />
        </div>
      )}
    </article>
  );
}
