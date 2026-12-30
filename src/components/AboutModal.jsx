import { useEffect } from 'react';
import { BookOpen, FileText, Headphones, Info, Keyboard, X } from 'lucide-react';
import { formatTotalHours } from '../utils/audio';

export function AboutModal({
  isOpen,
  onClose,
  liveAudioCount,
  liveNotesCount,
  totalEpisodes,
  totalAudioSeconds,
}) {
  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-slide-up flex max-h-[86vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0d131f] shadow-2xl shadow-black/70">
        <div className="flex items-center justify-between border-b border-slate-800/90 bg-slate-900/85 px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <Info className="h-4.5 w-4.5 text-indigo-300" />
            <h2 id="about-modal-title" className="text-sm font-semibold text-slate-100 sm:text-base">
              About Oxford Biochem Pod
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close about dialog"
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <div className="flex flex-col gap-5 overflow-y-auto px-5 py-5 text-sm leading-relaxed text-slate-300">
          {/* Quick stats */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
              <Headphones className="mx-auto mb-1 h-4 w-4 text-indigo-300" />
              <p className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                {liveAudioCount}/{totalEpisodes}
              </p>
              <p className="text-[11px] text-slate-400">Podcasts</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
              <FileText className="mx-auto mb-1 h-4 w-4 text-emerald-300" />
              <p className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                {liveNotesCount}/{totalEpisodes}
              </p>
              <p className="text-[11px] text-slate-400">PDF Notes</p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3 text-center">
              <BookOpen className="mx-auto mb-1 h-4 w-4 text-amber-300" />
              <p className="font-mono text-base font-semibold text-slate-100 tabular-nums">
                {formatTotalHours(totalAudioSeconds)}
              </p>
              <p className="text-[11px] text-slate-400">Total Audio</p>
            </div>
          </div>

          <div className="space-y-3 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
            <p>
              An <strong className="font-medium text-slate-100">unofficial, student-made</strong>{' '}
              revision hub built for Oxford University Biochemistry students from the{' '}
              <strong className="font-medium text-slate-100">2024 matriculation cohort</strong>.
              Audio overviews are AI-generated using Google NotebookLM from student lecture notes.
            </p>
            <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-3 text-amber-200/90">
              <strong className="font-semibold text-amber-200">Important disclaimer:</strong> I am
              just a student, so there may well be mistakes or omissions in both the lecture notes
              and the AI-generated podcasts. Students from other year groups are very welcome to use
              this resource, though lecture series and syllabus content may have changed over time.
            </div>
            <p className="text-slate-400">
              Everything is saved locally in your browser (<code className="font-mono text-slate-300">localStorage</code>):
              revision checkboxes, playback positions, bookmarks, speed, and volume. No account is
              required.
            </p>
          </div>

          {/* Keyboard shortcuts */}
          <div className="border-t border-slate-800/80 pt-4">
            <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold tracking-wide text-slate-200 uppercase">
              <Keyboard className="h-3.5 w-3.5 text-slate-400" />
              Keyboard shortcuts
            </h3>
            <div className="grid grid-cols-2 gap-2 text-xs text-slate-400">
              <div className="flex items-center justify-between rounded-lg bg-slate-900/70 px-2.5 py-1.5">
                <span>Play / pause</span>
                <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  Space
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-900/70 px-2.5 py-1.5">
                <span>Skip ±15s</span>
                <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  ← / →
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-900/70 px-2.5 py-1.5">
                <span>Mute / unmute</span>
                <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  M
                </kbd>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-slate-900/70 px-2.5 py-1.5">
                <span>Focus search</span>
                <kbd className="rounded border border-slate-700 bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] text-slate-200">
                  /
                </kbd>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
