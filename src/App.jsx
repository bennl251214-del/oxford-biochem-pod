import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Headphones, SearchX } from 'lucide-react';
import episodesData from './data/episodes.json';
import { THEMES } from './constants/themes';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  formatTime,
  parseDurationToSeconds,
  probeAudioAvailability,
  resolveAudioUrl,
  resolveNotesUrl,
} from './utils/audio';
import { Header } from './components/Header';
import { ContinueListening } from './components/ContinueListening';
import { FilterBar } from './components/FilterBar';
import { EpisodeCard } from './components/EpisodeCard';
import { AudioPlayer } from './components/AudioPlayer';
import { NotesModal } from './components/NotesModal';
import { AboutModal } from './components/AboutModal';
import { Footer } from './components/Footer';

const STORAGE_KEYS = {
  revised: 'oxford-biochem-pod:revised-ids',
  playbackRate: 'oxford-biochem-pod:playback-rate',
  volume: 'oxford-biochem-pod:volume',
  viewMode: 'oxford-biochem-pod:view-mode',
  positions: 'oxford-biochem-pod:positions',
  bookmarks: 'oxford-biochem-pod:bookmarks',
  autoAdvance: 'oxford-biochem-pod:auto-advance',
};

export default function App() {
  const [revisedIds, setRevisedIds] = useLocalStorage(STORAGE_KEYS.revised, []);
  const [playbackRate, setPlaybackRate] = useLocalStorage(STORAGE_KEYS.playbackRate, 1);
  const [volume, setVolume] = useLocalStorage(STORAGE_KEYS.volume, 0.9);
  const [viewMode, setViewMode] = useLocalStorage(STORAGE_KEYS.viewMode, 'grid');
  const [positions, setPositions] = useLocalStorage(STORAGE_KEYS.positions, {});
  const [bookmarksMap, setBookmarksMap] = useLocalStorage(STORAGE_KEYS.bookmarks, {});
  const [autoAdvance, setAutoAdvance] = useLocalStorage(STORAGE_KEYS.autoAdvance, true);

  const [selectedTheme, setSelectedTheme] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [unrevisedOnly, setUnrevisedOnly] = useState(false);
  const [availabilityMap, setAvailabilityMap] = useState({});
  const [notesAvailabilityMap, setNotesAvailabilityMap] = useState({});
  const [activeNotesEpisodeId, setActiveNotesEpisodeId] = useState(null);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [discoveredDurations, setDiscoveredDurations] = useState({});
  const [dismissedContinueBanner, setDismissedContinueBanner] = useState(false);

  const [currentEpisodeId, setCurrentEpisodeId] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [audioError, setAudioError] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);

  // Sleep timer state
  const [sleepMode, setSleepMode] = useState('off'); // 'off' | '15' | '30' | '45' | 'end'
  const [sleepEndAt, setSleepEndAt] = useState(null);
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState(0);

  const audioRef = useRef(null);
  const lastSavedAtRef = useRef(0);
  const pendingResumeTimeRef = useRef(null);
  const positionsRef = useRef(positions);
  positionsRef.current = positions;

  const revisedSet = useMemo(() => new Set(revisedIds), [revisedIds]);

  const currentEpisode = useMemo(
    () => episodesData.find((ep) => ep.id === currentEpisodeId) || null,
    [currentEpisodeId]
  );

  const activeNotesEpisode = useMemo(
    () => episodesData.find((ep) => ep.id === activeNotesEpisodeId) || null,
    [activeNotesEpisodeId]
  );

  // Playable ordered list of episodes for Prev/Next and auto-advance.
  const playableEpisodes = useMemo(
    () => episodesData.filter((ep) => availabilityMap[ep.id] !== 'missing'),
    [availabilityMap]
  );

  const currentPlayableIndex = useMemo(
    () => (currentEpisodeId ? playableEpisodes.findIndex((ep) => ep.id === currentEpisodeId) : -1),
    [playableEpisodes, currentEpisodeId]
  );

  const prevEpisode = currentPlayableIndex > 0 ? playableEpisodes[currentPlayableIndex - 1] : null;
  const nextEpisode =
    currentPlayableIndex >= 0 && currentPlayableIndex < playableEpisodes.length - 1
      ? playableEpisodes[currentPlayableIndex + 1]
      : null;

  // Most recent unfinished episode for the "Continue listening" banner.
  const continueCandidate = useMemo(() => {
    if (currentEpisodeId || dismissedContinueBanner) return null;
    let best = null;
    for (const ep of episodesData) {
      if (availabilityMap[ep.id] === 'missing') continue;
      const saved = positions[ep.id];
      if (!saved || !saved.duration || saved.time < 15) continue;
      if (saved.duration - saved.time <= 15) continue;
      if (!best || (saved.updatedAt || 0) > (best.saved.updatedAt || 0)) {
        best = { episode: ep, saved };
      }
    }
    return best;
  }, [positions, availabilityMap, currentEpisodeId, dismissedContinueBanner]);

  const savePosition = useCallback(
    (episodeId, time, dur, force = false) => {
      if (!episodeId || !Number.isFinite(time) || !Number.isFinite(dur) || dur <= 0) return;
      const now = Date.now();
      if (!force && now - lastSavedAtRef.current < 3000) return;
      lastSavedAtRef.current = now;
      setPositions((prev) => ({
        ...prev,
        [episodeId]: { time, duration: dur, updatedAt: now },
      }));
    },
    [setPositions]
  );

  // Probe audio & lecture notes PDF availability on mount so missing files stay graceful.
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    async function checkAll() {
      const [audioEntries, notesEntries] = await Promise.all([
        Promise.all(
          episodesData.map(async (ep) => {
            const status = await probeAudioAvailability(ep.audioUrl, controller.signal, resolveAudioUrl);
            return [ep.id, status];
          })
        ),
        Promise.all(
          episodesData.map(async (ep) => {
            if (!ep.notesUrl) return [ep.id, 'missing'];
            const status = await probeAudioAvailability(ep.notesUrl, controller.signal, resolveNotesUrl);
            return [ep.id, status];
          })
        ),
      ]);
      if (!cancelled) {
        setAvailabilityMap(Object.fromEntries(audioEntries));
        setNotesAvailabilityMap(Object.fromEntries(notesEntries));
      }
    }

    checkAll();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // Save current position cleanly before closing/refreshing the tab.
  useEffect(() => {
    const handleBeforeUnload = () => {
      const audio = audioRef.current;
      if (currentEpisodeId && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
        try {
          const next = {
            ...positionsRef.current,
            [currentEpisodeId]: {
              time: audio.currentTime,
              duration: audio.duration,
              updatedAt: Date.now(),
            },
          };
          window.localStorage.setItem(STORAGE_KEYS.positions, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
      }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [currentEpisodeId]);

  // Sync volume, mute, and playback rate to the <audio> element.
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = isMuted ? 0 : Math.min(1, Math.max(0, volume));
  }, [volume, isMuted]);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.playbackRate = playbackRate;
  }, [playbackRate, currentEpisodeId]);

  // Sleep timer countdown loop.
  useEffect(() => {
    if (!sleepEndAt || sleepMode === 'off' || sleepMode === 'end') {
      setSleepRemainingSeconds(0);
      return undefined;
    }

    const tick = () => {
      const remaining = Math.ceil((sleepEndAt - Date.now()) / 1000);
      if (remaining <= 0) {
        audioRef.current?.pause();
        setSleepMode('off');
        setSleepEndAt(null);
        setSleepRemainingSeconds(0);
      } else {
        setSleepRemainingSeconds(remaining);
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [sleepEndAt, sleepMode]);

  const handleSetSleepTimer = useCallback((mode) => {
    setSleepMode(mode);
    if (mode === 'off' || mode === 'end') {
      setSleepEndAt(null);
      setSleepRemainingSeconds(0);
      return;
    }
    const mins = Number(mode);
    if (Number.isFinite(mins) && mins > 0) {
      setSleepEndAt(Date.now() + mins * 60 * 1000);
      setSleepRemainingSeconds(mins * 60);
    }
  }, []);

  // Load and play when the selected episode changes (with automatic resume from saved position).
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentEpisode) {
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      setIsPlaying(false);
      setIsLoading(false);
      setAudioError(false);
      setCurrentTime(0);
      setDuration(0);
      pendingResumeTimeRef.current = null;
      return;
    }

    const saved = positionsRef.current[currentEpisode.id];
    const shouldResume =
      saved && saved.duration > 0 && saved.time >= 10 && saved.duration - saved.time > 15;
    pendingResumeTimeRef.current = shouldResume ? saved.time : null;

    setAudioError(false);
    setIsLoading(true);
    setCurrentTime(shouldResume ? saved.time : 0);
    setDuration(shouldResume ? saved.duration : 0);

    audio.src = resolveAudioUrl(currentEpisode.audioUrl);
    audio.playbackRate = playbackRate;
    audio.volume = isMuted ? 0 : Math.min(1, Math.max(0, volume));
    audio.load();

    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err) => {
        if (err?.name === 'AbortError') return;
        setIsPlaying(false);
        setIsLoading(false);
      });
    }
    // Intentionally only re-run when currentEpisode changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentEpisode?.id]);

  // Keep document title subtle and informative while playing.
  useEffect(() => {
    if (currentEpisode && isPlaying) {
      document.title = `${currentEpisode.id} · Oxford Biochem Pod`;
    } else {
      document.title = 'Oxford Biochem Pod — Student Revision Podcasts';
    }
  }, [currentEpisode, isPlaying]);

  const handlePlayToggleEpisode = useCallback(
    (episode) => {
      if (availabilityMap[episode.id] === 'missing') return;

      const audio = audioRef.current;
      if (currentEpisodeId === episode.id && audio && !audioError) {
        if (audio.paused) {
          audio.play().catch(() => setIsPlaying(false));
        } else {
          audio.pause();
        }
        return;
      }

      if (currentEpisodeId && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
        savePosition(currentEpisodeId, audio.currentTime, audio.duration, true);
      }
      setDismissedContinueBanner(false);
      setCurrentEpisodeId(episode.id);
    },
    [availabilityMap, currentEpisodeId, audioError, savePosition]
  );

  const handleTogglePlayerPlay = useCallback(() => {
    const audio = audioRef.current;
    if (!audio || !currentEpisode || audioError) return;
    if (audio.paused) {
      audio.play().catch(() => setIsPlaying(false));
    } else {
      audio.pause();
    }
  }, [currentEpisode, audioError]);

  const handleSeek = useCallback(
    (nextTime) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const clamped = Math.min(audio.duration, Math.max(0, nextTime));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
      if (currentEpisodeId) savePosition(currentEpisodeId, clamped, audio.duration, true);
    },
    [currentEpisodeId, savePosition]
  );

  const handleSkip = useCallback(
    (deltaSeconds) => {
      const audio = audioRef.current;
      if (!audio || !Number.isFinite(audio.duration)) return;
      const clamped = Math.min(audio.duration, Math.max(0, audio.currentTime + deltaSeconds));
      audio.currentTime = clamped;
      setCurrentTime(clamped);
      if (currentEpisodeId) savePosition(currentEpisodeId, clamped, audio.duration, true);
    },
    [currentEpisodeId, savePosition]
  );

  const handlePrev = useCallback(() => {
    if (!prevEpisode) return;
    const audio = audioRef.current;
    if (currentEpisodeId && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      savePosition(currentEpisodeId, audio.currentTime, audio.duration, true);
    }
    setCurrentEpisodeId(prevEpisode.id);
  }, [prevEpisode, currentEpisodeId, savePosition]);

  const handleNext = useCallback(() => {
    if (!nextEpisode) return;
    const audio = audioRef.current;
    if (currentEpisodeId && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
      savePosition(currentEpisodeId, audio.currentTime, audio.duration, true);
    }
    setCurrentEpisodeId(nextEpisode.id);
  }, [nextEpisode, currentEpisodeId, savePosition]);

  const handleToggleMute = useCallback(() => {
    setIsMuted((prev) => !prev);
  }, []);

  const handleChangeVolume = useCallback(
    (nextVolume) => {
      setVolume(nextVolume);
      if (nextVolume > 0) setIsMuted(false);
    },
    [setVolume]
  );

  const handleToggleRevised = useCallback(
    (episodeId) => {
      setRevisedIds((prev) =>
        prev.includes(episodeId) ? prev.filter((id) => id !== episodeId) : [...prev, episodeId]
      );
    },
    [setRevisedIds]
  );

  const handleResetProgress = useCallback(() => {
    if (window.confirm('Reset all marked-as-revised progress?')) {
      setRevisedIds([]);
    }
  }, [setRevisedIds]);

  const handleAddBookmark = useCallback(
    (time, note) => {
      if (!currentEpisodeId) return;
      const entry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        time: Math.max(0, time),
        note,
        createdAt: Date.now(),
      };
      setBookmarksMap((prev) => {
        const list = [...(prev[currentEpisodeId] || []), entry].sort((a, b) => a.time - b.time);
        return { ...prev, [currentEpisodeId]: list };
      });
    },
    [currentEpisodeId, setBookmarksMap]
  );

  const handleDeleteBookmark = useCallback(
    (bookmarkId) => {
      if (!currentEpisodeId) return;
      setBookmarksMap((prev) => ({
        ...prev,
        [currentEpisodeId]: (prev[currentEpisodeId] || []).filter((bm) => bm.id !== bookmarkId),
      }));
    },
    [currentEpisodeId, setBookmarksMap]
  );

  // Media Session API for iPhone/Mac lock screens and AirPods/headphone controls.
  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentEpisode) return;
    const theme = THEMES[currentEpisode.theme] || THEMES.MP;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: `${currentEpisode.id}: ${currentEpisode.title}`,
        artist: 'Oxford Biochem Pod · 2024 Cohort',
        album: theme.name,
        artwork: [{ src: './favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
      });

      navigator.mediaSession.setActionHandler('play', () => {
        audioRef.current?.play().catch(() => {});
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        audioRef.current?.pause();
      });
      navigator.mediaSession.setActionHandler('seekbackward', (details) => {
        handleSkip(-(details.seekOffset || 15));
      });
      navigator.mediaSession.setActionHandler('seekforward', (details) => {
        handleSkip(details.seekOffset || 15);
      });
      navigator.mediaSession.setActionHandler('seekto', (details) => {
        if (typeof details.seekTime === 'number') handleSeek(details.seekTime);
      });
      navigator.mediaSession.setActionHandler('previoustrack', prevEpisode ? handlePrev : null);
      navigator.mediaSession.setActionHandler('nexttrack', nextEpisode ? handleNext : null);
    } catch {
      // Gracefully ignore unsupported Media Session handlers.
    }
  }, [currentEpisode, handleSkip, handleSeek, handlePrev, handleNext, prevEpisode, nextEpisode]);

  useEffect(() => {
    if (!('mediaSession' in navigator) || !currentEpisode) return;
    try {
      navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';
      if (
        typeof navigator.mediaSession.setPositionState === 'function' &&
        Number.isFinite(duration) &&
        duration > 0
      ) {
        navigator.mediaSession.setPositionState({
          duration,
          playbackRate,
          position: Math.min(duration, Math.max(0, currentTime)),
        });
      }
    } catch {
      // Ignore position state errors on older browsers.
    }
  }, [currentEpisode, isPlaying, duration, currentTime, playbackRate]);

  // Keyboard shortcuts for active player (Space play/pause, arrows ±15s, M mute).
  useEffect(() => {
    if (!currentEpisode) return;
    const handleKeyDown = (event) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') {
        return;
      }
      if (event.key === ' ') {
        event.preventDefault();
        handleTogglePlayerPlay();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handleSkip(-15);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleSkip(15);
      } else if (event.key.toLowerCase() === 'm') {
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [currentEpisode, handleTogglePlayerPlay, handleSkip, handleToggleMute]);

  const { themeTotals, themeRevisedCounts, totalAudioSeconds } = useMemo(() => {
    const totals = {};
    const revised = {};
    let secs = 0;
    for (const ep of episodesData) {
      totals[ep.theme] = (totals[ep.theme] || 0) + 1;
      if (revisedSet.has(ep.id)) {
        revised[ep.theme] = (revised[ep.theme] || 0) + 1;
      }
      if (ep.duration) secs += parseDurationToSeconds(ep.duration);
    }
    return { themeTotals: totals, themeRevisedCounts: revised, totalAudioSeconds: secs };
  }, [revisedSet]);

  const filteredEpisodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return episodesData.filter((ep) => {
      if (selectedTheme !== 'ALL' && ep.theme !== selectedTheme) return false;
      if (unrevisedOnly && revisedSet.has(ep.id)) return false;
      if (!query) return true;
      const themeName = THEMES[ep.theme]?.name?.toLowerCase() || '';
      return (
        ep.id.toLowerCase().includes(query) ||
        ep.title.toLowerCase().includes(query) ||
        ep.theme.toLowerCase().includes(query) ||
        themeName.includes(query) ||
        (ep.notes || '').toLowerCase().includes(query)
      );
    });
  }, [selectedTheme, unrevisedOnly, revisedSet, searchQuery]);

  const availableAudioCount = useMemo(
    () => episodesData.filter((ep) => availabilityMap[ep.id] === 'available').length,
    [availabilityMap]
  );

  const availableNotesCount = useMemo(
    () => episodesData.filter((ep) => notesAvailabilityMap[ep.id] === 'available').length,
    [notesAvailabilityMap]
  );

  const probeFinished = Object.keys(availabilityMap).length === episodesData.length;
  const currentBookmarks = currentEpisodeId ? bookmarksMap[currentEpisodeId] || [] : [];

  return (
    <div className="flex min-h-screen flex-col text-slate-100">
      <Header
        revisedCount={revisedSet.size}
        totalCount={episodesData.length}
        themeRevisedCounts={themeRevisedCounts}
        themeTotals={themeTotals}
        onResetProgress={handleResetProgress}
        onOpenAbout={() => setIsAboutOpen(true)}
      />

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-6 pb-12 sm:px-6 sm:pt-8">
        {continueCandidate && (
          <ContinueListening
            episode={continueCandidate.episode}
            savedPosition={continueCandidate.saved}
            onResume={handlePlayToggleEpisode}
            onDismiss={() => setDismissedContinueBanner(true)}
          />
        )}

        <FilterBar
          selectedTheme={selectedTheme}
          onSelectTheme={setSelectedTheme}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          unrevisedOnly={unrevisedOnly}
          onToggleUnrevisedOnly={() => setUnrevisedOnly((prev) => !prev)}
          themeTotals={themeTotals}
          totalEpisodes={episodesData.length}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
        />

        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          <p>
            Showing <span className="font-mono font-medium text-slate-200">{filteredEpisodes.length}</span>{' '}
            {filteredEpisodes.length === 1 ? 'episode' : 'episodes'}
            {selectedTheme !== 'ALL' && (
              <>
                {' '}
                in <span className={THEMES[selectedTheme].accentText}>{THEMES[selectedTheme].name}</span>
              </>
            )}
            {unrevisedOnly && <> · unrevised only</>}
            {searchQuery.trim() && (
              <>
                {' '}
                matching <span className="text-slate-200">“{searchQuery.trim()}”</span>
              </>
            )}
          </p>

          {probeFinished && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-900/70 px-2.5 py-1 font-mono text-[11px] text-slate-400 tabular-nums">
              <Headphones className="h-3 w-3 text-slate-500" />
              {availableAudioCount === 0
                ? 'Audio files not yet uploaded'
                : `${availableAudioCount}/${episodesData.length} podcasts · ${availableNotesCount} notes`}
            </span>
          )}
        </div>

        {filteredEpisodes.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-800 bg-slate-900/35 px-6 py-16 text-center">
            <SearchX className="mb-3 h-8 w-8 text-slate-600" />
            <h2 className="text-sm font-medium text-slate-200">No matching episodes found</h2>
            <p className="mt-1 text-xs text-slate-400">
              Try a different module code (like CC2 or TS10) or clear your filters.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedTheme('ALL');
                setSearchQuery('');
                setUnrevisedOnly(false);
              }}
              className="mt-4 rounded-lg border border-slate-700 bg-slate-800 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700"
            >
              Reset filters
            </button>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredEpisodes.map((episode) => (
              <EpisodeCard
                key={episode.id}
                episode={episode}
                isCurrent={currentEpisodeId === episode.id}
                isPlaying={isPlaying}
                isRevised={revisedSet.has(episode.id)}
                availability={availabilityMap[episode.id] || 'checking'}
                notesAvailability={notesAvailabilityMap[episode.id] || 'checking'}
                savedPosition={positions[episode.id]}
                displayDuration={episode.duration || discoveredDurations[episode.id] || ''}
                viewMode="grid"
                onPlayToggle={handlePlayToggleEpisode}
                onOpenNotes={(ep) => setActiveNotesEpisodeId(ep.id)}
                onToggleRevised={handleToggleRevised}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">
            {filteredEpisodes.map((episode) => (
              <EpisodeCard
                key={episode.id}
                episode={episode}
                isCurrent={currentEpisodeId === episode.id}
                isPlaying={isPlaying}
                isRevised={revisedSet.has(episode.id)}
                availability={availabilityMap[episode.id] || 'checking'}
                notesAvailability={notesAvailabilityMap[episode.id] || 'checking'}
                savedPosition={positions[episode.id]}
                displayDuration={episode.duration || discoveredDurations[episode.id] || ''}
                viewMode="list"
                onPlayToggle={handlePlayToggleEpisode}
                onOpenNotes={(ep) => setActiveNotesEpisodeId(ep.id)}
                onToggleRevised={handleToggleRevised}
              />
            ))}
          </div>
        )}
      </main>

      <Footer hasActivePlayer={Boolean(currentEpisode)} onOpenAbout={() => setIsAboutOpen(true)} />

      {/* Hidden audio element powering the persistent bottom player */}
      <audio
        ref={audioRef}
        preload="metadata"
        onPlay={() => {
          setIsPlaying(true);
          setIsLoading(false);
        }}
        onPause={(e) => {
          setIsPlaying(false);
          if (currentEpisodeId) {
            savePosition(currentEpisodeId, e.currentTarget.currentTime, e.currentTarget.duration, true);
          }
        }}
        onWaiting={() => setIsLoading(true)}
        onCanPlay={() => setIsLoading(false)}
        onTimeUpdate={(e) => {
          const next = e.currentTarget.currentTime;
          setCurrentTime(next);
          if (currentEpisodeId) {
            savePosition(currentEpisodeId, next, e.currentTarget.duration, false);
          }
        }}
        onLoadedMetadata={(e) => {
          const metaDuration = e.currentTarget.duration;
          if (Number.isFinite(metaDuration) && metaDuration > 0) {
            setDuration(metaDuration);
            if (currentEpisodeId) {
              setDiscoveredDurations((prev) => ({
                ...prev,
                [currentEpisodeId]: formatTime(metaDuration),
              }));
            }
            if (
              pendingResumeTimeRef.current !== null &&
              pendingResumeTimeRef.current < metaDuration - 10
            ) {
              e.currentTarget.currentTime = pendingResumeTimeRef.current;
              setCurrentTime(pendingResumeTimeRef.current);
            }
            pendingResumeTimeRef.current = null;
          }
          setIsLoading(false);
        }}
        onEnded={(e) => {
          setIsPlaying(false);
          if (currentEpisodeId && Number.isFinite(e.currentTarget.duration)) {
            savePosition(currentEpisodeId, e.currentTarget.duration, e.currentTarget.duration, true);
          }
          if (sleepMode === 'end') {
            setSleepMode('off');
            setSleepEndAt(null);
            return;
          }
          if (autoAdvance && nextEpisode) {
            setCurrentEpisodeId(nextEpisode.id);
          }
        }}
        onError={() => {
          setIsPlaying(false);
          setIsLoading(false);
          setAudioError(true);
          if (currentEpisodeId) {
            setAvailabilityMap((prev) => ({ ...prev, [currentEpisodeId]: 'missing' }));
          }
        }}
      />

      <AudioPlayer
        episode={currentEpisode}
        isPlaying={isPlaying}
        isLoading={isLoading}
        audioError={audioError}
        currentTime={currentTime}
        duration={duration}
        playbackRate={playbackRate}
        volume={volume}
        isMuted={isMuted}
        autoAdvance={autoAdvance}
        sleepMode={sleepMode}
        sleepRemainingSeconds={sleepRemainingSeconds}
        bookmarks={currentBookmarks}
        hasPrev={Boolean(prevEpisode)}
        hasNext={Boolean(nextEpisode)}
        onTogglePlay={handleTogglePlayerPlay}
        onSeek={handleSeek}
        onSkip={handleSkip}
        onPrev={handlePrev}
        onNext={handleNext}
        onToggleAutoAdvance={() => setAutoAdvance((prev) => !prev)}
        onChangeRate={setPlaybackRate}
        onToggleMute={handleToggleMute}
        onChangeVolume={handleChangeVolume}
        onSetSleepTimer={handleSetSleepTimer}
        onAddBookmark={handleAddBookmark}
        onDeleteBookmark={handleDeleteBookmark}
        onClose={() => {
          const audio = audioRef.current;
          if (currentEpisodeId && audio && Number.isFinite(audio.duration) && audio.duration > 0) {
            savePosition(currentEpisodeId, audio.currentTime, audio.duration, true);
          }
          setCurrentEpisodeId(null);
        }}
      />

      <NotesModal
        episode={activeNotesEpisode}
        hasActivePlayer={Boolean(currentEpisode)}
        isCurrentAudio={Boolean(activeNotesEpisode && currentEpisodeId === activeNotesEpisode.id)}
        isPlaying={isPlaying}
        canPlayAudio={Boolean(activeNotesEpisode && availabilityMap[activeNotesEpisode.id] !== 'missing')}
        onPlayToggle={handlePlayToggleEpisode}
        onClose={() => setActiveNotesEpisodeId(null)}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        liveAudioCount={availableAudioCount}
        liveNotesCount={availableNotesCount}
        totalEpisodes={episodesData.length}
        totalAudioSeconds={totalAudioSeconds}
      />
    </div>
  );
}
