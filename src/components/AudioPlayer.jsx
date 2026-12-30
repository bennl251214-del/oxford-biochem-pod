import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bookmark,
  Download,
  ListEnd,
  Loader2,
  Moon,
  Pause,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  SkipBack,
  SkipForward,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { THEMES } from '../constants/themes';
import { formatTime, resolveAudioUrl } from '../utils/audio';

const PLAYBACK_RATES = [1, 1.25, 1.5, 2];
const SLEEP_OPTIONS = [
  { id: 'off', label: 'Off', minutes: null },
  { id: '15', label: '15 min', minutes: 15 },
  { id: '30', label: '30 min', minutes: 30 },
  { id: '45', label: '45 min', minutes: 45 },
  { id: 'end', label: 'End of episode', minutes: 'end' },
];

export function AudioPlayer({
  episode,
  isPlaying,
  isLoading,
  audioError,
  currentTime,
  duration,
  playbackRate,
  volume,
  isMuted,
  autoAdvance,
  sleepMode,
  sleepRemainingSeconds,
  bookmarks,
  hasPrev,
  hasNext,
  onTogglePlay,
  onSeek,
  onSkip,
  onPrev,
  onNext,
  onToggleAutoAdvance,
  onChangeRate,
  onToggleMute,
  onChangeVolume,
  onSetSleepTimer,
  onAddBookmark,
  onDeleteBookmark,
  onClose,
}) {
  const [openMenu, setOpenMenu] = useState(null); // 'sleep' | 'bookmarks' | null
  const [bookmarkNote, setBookmarkNote] = useState('');
  const menuContainerRef = useRef(null);

  useEffect(() => {
    setOpenMenu(null);
    setBookmarkNote('');
  }, [episode?.id]);

  useEffect(() => {
    if (!openMenu) return undefined;
    const handleClickOutside = (event) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(event.target)) {
        setOpenMenu(null);
      }
    };
    const handleEsc = (event) => {
      if (event.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [openMenu]);

  if (!episode) return null;

  const theme = THEMES[episode.theme] || THEMES.MP;
  const safeDuration = Number.isFinite(duration) && duration > 0 ? duration : 0;
  const progressPct = safeDuration > 0 ? Math.min(100, (currentTime / safeDuration) * 100) : 0;
  const effectiveVolume = isMuted ? 0 : volume;
  const volumePct = effectiveVolume * 100;
  const audioHref = resolveAudioUrl(episode.audioUrl);
  const sleepActive = sleepMode && sleepMode !== 'off';

  const handleBookmarkSubmit = (e) => {
    e.preventDefault();
    onAddBookmark(currentTime, bookmarkNote.trim());
    setBookmarkNote('');
  };

  return (
    <aside
      aria-label="Audio player"
      ref={menuContainerRef}
      className="animate-slide-up fixed right-0 bottom-0 left-0 z-40 border-t border-slate-700/80 bg-[#0b1019]/95 shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.75)] backdrop-blur-xl"
    >
      <div className="relative mx-auto flex max-w-6xl flex-col gap-2.5 px-4 py-3 sm:px-6">
        {/* Popover: Sleep Timer */}
        {openMenu === 'sleep' && (
          <div
            role="menu"
            aria-label="Sleep timer options"
            className="animate-slide-up absolute right-4 bottom-full mb-2 w-48 overflow-hidden rounded-xl border border-slate-700/90 bg-[#0f1623] p-1.5 shadow-2xl shadow-black/70 sm:right-6"
          >
            <p className="px-2.5 pt-1.5 pb-1 text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
              Sleep timer
            </p>
            {SLEEP_OPTIONS.map((opt) => {
              const isSelected = sleepMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={isSelected}
                  onClick={() => {
                    onSetSleepTimer(opt.id);
                    setOpenMenu(null);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs font-medium transition ${
                    isSelected
                      ? 'bg-indigo-500/20 text-indigo-200'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-slate-100'
                  }`}
                >
                  <span>{opt.label}</span>
                  {isSelected && opt.id !== 'off' && (
                    <span className="font-mono text-[10px] text-indigo-300">Active</span>
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Popover: Bookmarks */}
        {openMenu === 'bookmarks' && (
          <div
            role="dialog"
            aria-label={`Bookmarks for ${episode.id}`}
            className="animate-slide-up absolute right-4 bottom-full mb-2 flex max-h-80 w-80 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-slate-700/90 bg-[#0f1623] shadow-2xl shadow-black/70 sm:right-6"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <Bookmark className="h-3.5 w-3.5 text-amber-300" />
                <span className="text-xs font-semibold text-slate-100">
                  {episode.id} bookmarks
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpenMenu(null)}
                aria-label="Close bookmarks"
                className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <form
              onSubmit={handleBookmarkSubmit}
              className="flex items-center gap-1.5 border-b border-slate-800/80 p-2.5"
            >
              <input
                type="text"
                value={bookmarkNote}
                onChange={(e) => setBookmarkNote(e.target.value)}
                placeholder={`Note at ${formatTime(currentTime)} (optional)`}
                maxLength={80}
                className="h-8 min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-indigo-400/60"
              />
              <button
                type="submit"
                disabled={Boolean(audioError)}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-indigo-500/20 px-2.5 text-xs font-medium text-indigo-200 ring-1 ring-inset ring-indigo-400/35 transition hover:bg-indigo-500/30 disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </form>

            <div className="flex-1 overflow-y-auto p-1.5">
              {bookmarks.length === 0 ? (
                <p className="px-3 py-5 text-center text-xs text-slate-500">
                  No bookmarks yet. Save a timestamp to jump back to key pathways or concepts.
                </p>
              ) : (
                <ul className="space-y-1">
                  {bookmarks.map((bm) => (
                    <li
                      key={bm.id}
                      className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 transition hover:bg-slate-800/80"
                    >
                      <button
                        type="button"
                        onClick={() => onSeek(bm.time)}
                        className="flex min-w-0 flex-1 items-center gap-2 text-left"
                      >
                        <span className="shrink-0 rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[11px] font-medium text-amber-300 tabular-nums">
                          {formatTime(bm.time)}
                        </span>
                        <span className="truncate text-xs text-slate-300 group-hover:text-slate-100">
                          {bm.note || 'Saved timestamp'}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteBookmark(bm.id)}
                        aria-label="Delete bookmark"
                        className="shrink-0 rounded p-1 text-slate-500 transition hover:bg-slate-700 hover:text-rose-300"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}

        {/* Main 3-column layout */}
        <div className="grid grid-cols-1 items-center gap-3 md:grid-cols-[minmax(0,1.15fr)_minmax(0,1.65fr)_minmax(0,1.2fr)]">
          {/* Episode info */}
          <div className="flex min-w-0 items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 font-mono text-xs font-semibold ${theme.badgeClass}`}
              >
                {episode.id}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-slate-100">{episode.title}</p>
                <p className="truncate text-[11px] text-slate-400">
                  {audioError ? (
                    <span className="inline-flex items-center gap-1 text-amber-300">
                      <AlertCircle className="h-3 w-3 shrink-0" />
                      Audio coming soon — file unavailable
                    </span>
                  ) : (
                    theme.name
                  )}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close player"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 md:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Transport + Scrubber */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-center gap-1.5 sm:gap-2.5">
              <button
                type="button"
                onClick={onPrev}
                disabled={!hasPrev}
                aria-label="Previous episode"
                title="Previous episode"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => onSkip(-15)}
                disabled={Boolean(audioError)}
                aria-label="Skip back 15 seconds"
                title="Skip back 15s (←)"
                className="inline-flex h-8 items-center gap-0.5 rounded-lg px-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="font-mono text-[10px]">15</span>
              </button>

              <button
                type="button"
                onClick={onTogglePlay}
                disabled={Boolean(audioError)}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                title={isPlaying ? 'Pause (Space)' : 'Play (Space)'}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-slate-100 text-slate-950 shadow-sm transition hover:scale-105 hover:bg-white active:scale-95 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:scale-100"
              >
                {isLoading && !audioError ? (
                  <Loader2 className="h-4.5 w-4.5 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-4.5 w-4.5 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4.5 w-4.5 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={() => onSkip(15)}
                disabled={Boolean(audioError)}
                aria-label="Skip forward 15 seconds"
                title="Skip forward 15s (→)"
                className="inline-flex h-8 items-center gap-0.5 rounded-lg px-1.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span className="font-mono text-[10px]">15</span>
                <RotateCw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={onNext}
                disabled={!hasNext}
                aria-label="Next episode"
                title="Next episode"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 disabled:cursor-not-allowed disabled:opacity-30"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="w-12 text-right font-mono text-[11px] text-slate-400 tabular-nums">
                {formatTime(currentTime)}
              </span>
              <input
                type="range"
                min={0}
                max={safeDuration || 100}
                step={0.1}
                value={safeDuration > 0 ? Math.min(currentTime, safeDuration) : 0}
                disabled={Boolean(audioError) || safeDuration === 0}
                onChange={(e) => onSeek(Number(e.target.value))}
                aria-label="Seek audio position"
                className="audio-range h-4 w-full disabled:cursor-not-allowed disabled:opacity-40"
                style={{
                  background: `linear-gradient(to right, ${theme.barColor} ${progressPct}%, rgba(51, 65, 85, 0.85) ${progressPct}%)`,
                  backgroundSize: '100% 4px',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                }}
              />
              <span className="w-12 font-mono text-[11px] text-slate-400 tabular-nums">
                {safeDuration > 0 ? formatTime(safeDuration) : '--:--'}
              </span>
            </div>
          </div>

          {/* Utility controls */}
          <div className="flex flex-wrap items-center justify-between gap-1.5 md:flex-nowrap md:justify-end">
            <div
              className="inline-flex items-center rounded-lg border border-slate-800 bg-slate-900/90 p-0.5"
              role="group"
              aria-label="Playback speed"
            >
              {PLAYBACK_RATES.map((rate) => (
                <button
                  key={rate}
                  type="button"
                  onClick={() => onChangeRate(rate)}
                  aria-pressed={playbackRate === rate}
                  className={`rounded-md px-1.5 py-1 font-mono text-[11px] font-medium transition sm:px-2 ${
                    playbackRate === rate
                      ? 'bg-slate-700 text-slate-50 shadow-sm'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>

            <div className="flex items-center gap-0.5 sm:gap-1">
              {/* Bookmarks toggle */}
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'bookmarks' ? null : 'bookmarks'))}
                aria-expanded={openMenu === 'bookmarks'}
                aria-label="Bookmarks"
                title="Timestamped bookmarks"
                className={`relative rounded-lg p-1.5 transition ${
                  openMenu === 'bookmarks' || bookmarks.length > 0
                    ? 'text-amber-300 hover:bg-slate-800'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                <Bookmark className={`h-4 w-4 ${bookmarks.length > 0 ? 'fill-current/25' : ''}`} />
                {bookmarks.length > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-amber-400 px-1 font-mono text-[9px] font-bold text-slate-950">
                    {bookmarks.length}
                  </span>
                )}
              </button>

              {/* Sleep timer toggle */}
              <button
                type="button"
                onClick={() => setOpenMenu((m) => (m === 'sleep' ? null : 'sleep'))}
                aria-expanded={openMenu === 'sleep'}
                aria-label="Sleep timer"
                title={
                  sleepMode === 'end'
                    ? 'Sleep timer: end of episode'
                    : sleepRemainingSeconds > 0
                      ? `Sleep timer: ${formatTime(sleepRemainingSeconds)}`
                      : 'Sleep timer'
                }
                className={`inline-flex items-center gap-1 rounded-lg p-1.5 transition ${
                  sleepActive || openMenu === 'sleep'
                    ? 'bg-indigo-500/15 text-indigo-300'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                <Moon className="h-4 w-4" />
                {sleepMode === 'end' ? (
                  <span className="font-mono text-[10px]">End</span>
                ) : sleepRemainingSeconds > 0 ? (
                  <span className="font-mono text-[10px] tabular-nums">
                    {formatTime(sleepRemainingSeconds)}
                  </span>
                ) : null}
              </button>

              {/* Auto-play next */}
              <button
                type="button"
                onClick={onToggleAutoAdvance}
                aria-pressed={autoAdvance}
                aria-label={autoAdvance ? 'Disable auto-play next' : 'Enable auto-play next'}
                title={autoAdvance ? 'Auto-play next: On' : 'Auto-play next: Off'}
                className={`rounded-lg p-1.5 transition ${
                  autoAdvance
                    ? 'bg-emerald-500/15 text-emerald-300'
                    : 'text-slate-400 hover:bg-slate-800 hover:text-slate-100'
                }`}
              >
                <ListEnd className="h-4 w-4" />
              </button>

              {/* Download current audio */}
              {!audioError && (
                <a
                  href={audioHref}
                  download={`${episode.id}.m4a`}
                  aria-label={`Download ${episode.id} audio`}
                  title="Download for offline listening"
                  className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 sm:inline-flex"
                >
                  <Download className="h-4 w-4" />
                </a>
              )}

              {/* Mute / Volume */}
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted || volume === 0 ? 'Unmute' : 'Mute'}
                title={isMuted || volume === 0 ? 'Unmute (M)' : 'Mute (M)'}
                className="rounded-lg p-1.5 text-slate-300 transition hover:bg-slate-800 hover:text-slate-50"
              >
                {isMuted || volume === 0 ? (
                  <VolumeX className="h-4 w-4 text-slate-400" />
                ) : (
                  <Volume2 className="h-4 w-4" />
                )}
              </button>

              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={effectiveVolume}
                onChange={(e) => onChangeVolume(Number(e.target.value))}
                aria-label="Volume"
                className="audio-range hidden h-4 w-16 xl:block"
                style={{
                  background: `linear-gradient(to right, #cbd5e1 ${volumePct}%, rgba(51, 65, 85, 0.85) ${volumePct}%)`,
                  backgroundSize: '100% 4px',
                  backgroundRepeat: 'no-repeat',
                  backgroundPosition: 'center',
                }}
              />

              <button
                type="button"
                onClick={onClose}
                aria-label="Close player"
                title="Close player"
                className="hidden rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100 md:inline-flex"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
