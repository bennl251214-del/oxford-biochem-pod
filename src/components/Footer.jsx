export function Footer({ hasActivePlayer, onOpenAbout }) {
  return (
    <footer
      className={`border-t border-slate-800/80 bg-[#090d14]/60 ${
        hasActivePlayer ? 'pb-44 md:pb-28' : 'pb-10'
      }`}
    >
      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6">
        <div className="flex flex-col gap-2 text-center text-xs leading-relaxed text-slate-400 sm:text-left">
          <div className="flex flex-col items-center justify-between gap-2 sm:flex-row">
            <p>
              Unofficial student-made revision resource for Oxford Biochemistry (2024 matriculation
              cohort). Audio overviews are AI-generated using Google NotebookLM.
            </p>
            <div className="flex shrink-0 items-center gap-3 text-slate-500">
              <button
                type="button"
                onClick={onOpenAbout}
                className="underline decoration-slate-700 underline-offset-2 transition hover:text-slate-200 hover:decoration-slate-400"
              >
                About &amp; disclaimers
              </button>
              <span aria-hidden="true">·</span>
              <span>Progress saved locally</span>
            </div>
          </div>
          <p className="text-[11px] text-slate-500">
            Made by a student — lecture notes and audio overviews may contain mistakes or omissions.
            Students from other year groups are welcome to use this site, though course content and
            lecture series may have changed over time.
          </p>
        </div>
      </div>
    </footer>
  );
}
