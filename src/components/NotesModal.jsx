import { useEffect } from 'react';
import { Download, ExternalLink, FileText, Pause, Play, X } from 'lucide-react';
import { THEMES } from '../constants/themes';
import { resolveNotesUrl } from '../utils/audio';

export function NotesModal({
  episode,
  hasActivePlayer,
  isCurrentAudio,
  isPlaying,
  canPlayAudio,
  onPlayToggle,
  onClose,
}) {
  useEffect(() => {
    if (!episode) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [episode, onClose]);

  if (!episode) return null;

  const theme = THEMES[episode.theme] || THEMES.MP;
  const pdfUrl = resolveNotesUrl(episode.notesUrl);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-3 backdrop-blur-sm sm:p-6 ${
        hasActivePlayer ? 'pb-40 md:pb-24' : ''
      }`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="notes-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up flex h-full max-h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d131f] shadow-2xl shadow-black/70">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/90 bg-slate-900/85 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`inline-flex shrink-0 items-center rounded-md border px-2 py-1 font-mono text-xs font-semibold ${theme.badgeClass}`}
            >
              {episode.id}
            </span>
            <div className="min-w-0">
              <h2
                id="notes-modal-title"
                className="truncate text-sm font-semibold text-slate-100 sm:text-[15px]"
                title={episode.title}
              >
                {episode.title}
              </h2>
              <p className="inline-flex items-center gap-1.5 text-[11px] text-slate-400">
                <FileText className="h-3 w-3 shrink-0" />
                <span>Lecture Notes · PDF</span>
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {canPlayAudio && (
              <button
                type="button"
                onClick={() => onPlayToggle(episode)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition ${
                  isCurrentAudio ? theme.playActiveClass : theme.playButtonClass
                }`}
              >
                {isCurrentAudio && isPlaying ? (
                  <>
                    <Pause className="h-3.5 w-3.5 fill-current" />
                    <span className="hidden sm:inline">Pause audio</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span className="hidden sm:inline">Play audio</span>
                  </>
                )}
              </button>
            )}

            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open PDF in new tab"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Open</span>
            </a>

            <a
              href={pdfUrl}
              download={`${episode.id}-notes.pdf`}
              title="Download PDF"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700/80 bg-slate-800/70 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-600 hover:bg-slate-800 hover:text-white"
            >
              <Download className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Download</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close lecture notes"
              title="Close (Esc)"
              className="ml-0.5 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Disclaimer banner */}
        <div className="border-b border-amber-500/20 bg-amber-500/5 px-4 py-1.5 text-[11px] leading-snug text-amber-200/90 sm:px-5">
          Student-made notes (2024 matriculation cohort) — may contain mistakes or omissions.
          Content may differ for other year groups.
        </div>

        {/* Embedded PDF Viewer */}
        <div className="relative flex-1 bg-slate-950">
          <iframe
            src={pdfUrl}
            title={`${episode.id} Lecture Notes`}
            className="h-full w-full border-0 bg-slate-900"
          />
        </div>

        {/* Mobile / fallback footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/90 bg-slate-900/70 px-4 py-2 text-[11px] text-slate-400 sm:px-5">
          <span>
            PDF not rendering on your device?{' '}
            <a
              href={pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-slate-200 underline decoration-slate-600 underline-offset-2 transition hover:text-white hover:decoration-slate-300"
            >
              Open in a new tab
            </a>{' '}
            or{' '}
            <a
              href={pdfUrl}
              download={`${episode.id}-notes.pdf`}
              className="font-medium text-slate-200 underline decoration-slate-600 underline-offset-2 transition hover:text-white hover:decoration-slate-300"
            >
              download the PDF
            </a>
            .
          </span>
          <span className="hidden font-mono text-slate-500 sm:inline">Esc to close</span>
        </div>
      </div>
    </div>
  );
}
