const AUDIO_BASE_OVERRIDE = (import.meta.env.VITE_AUDIO_BASE_URL || '').trim().replace(/\/+$/, '');
const NOTES_BASE_OVERRIDE = (import.meta.env.VITE_NOTES_BASE_URL || '').trim().replace(/\/+$/, '');

function resolveWithOptionalOverride(rawUrl, overrideBase, localPrefix) {
  if (!rawUrl) return '';
  if (/^https?:\/\//i.test(rawUrl) || rawUrl.startsWith('data:') || rawUrl.startsWith('blob:')) {
    return rawUrl;
  }

  const normalizedPath = rawUrl.replace(/^\/+/, '');
  if (overrideBase && normalizedPath.startsWith(`${localPrefix}/`)) {
    const filename = normalizedPath.slice(localPrefix.length + 1);
    return `${overrideBase}/${filename}`;
  }

  const base = import.meta.env.BASE_URL || './';
  const normalizedBase = base.endsWith('/') ? base : `${base}/`;
  return `${normalizedBase}${normalizedPath}`;
}

/**
 * Resolves an episode's audio URL cleanly for root deployments (Vercel/Netlify),
 * subpath deployments (GitHub Pages with base './'), external CDN URLs, or
 * a single VITE_AUDIO_BASE_URL env override (e.g. Cloudflare R2).
 */
export function resolveAudioUrl(audioUrl) {
  return resolveWithOptionalOverride(audioUrl, AUDIO_BASE_OVERRIDE, 'audio');
}

/**
 * Resolves an episode's lecture notes PDF URL, supporting VITE_NOTES_BASE_URL.
 */
export function resolveNotesUrl(notesUrl) {
  return resolveWithOptionalOverride(notesUrl, NOTES_BASE_OVERRIDE, 'notes');
}

export function isExternalUrl(url) {
  return /^https?:\/\//i.test(url || '');
}

/**
 * Formats seconds into mm:ss or h:mm:ss.
 */
export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const hrs = Math.floor(total / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const secs = total % 60;
  const paddedSecs = String(secs).padStart(2, '0');
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${paddedSecs}`;
  }
  return `${mins}:${paddedSecs}`;
}

/**
 * Formats remaining time concisely for cards and banners (e.g. "42m left", "1h 12m left").
 */
export function formatRemaining(remainingSeconds) {
  if (!Number.isFinite(remainingSeconds) || remainingSeconds <= 0) return '';
  if (remainingSeconds < 60) return '<1m left';
  const totalMins = Math.ceil(remainingSeconds / 60);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs > 0) {
    return mins > 0 ? `${hrs}h ${mins}m left` : `${hrs}h left`;
  }
  return `${mins}m left`;
}

/**
 * Parses a "h:mm:ss" or "mm:ss" string into total seconds.
 */
export function parseDurationToSeconds(durationStr) {
  if (!durationStr || typeof durationStr !== 'string') return 0;
  const parts = durationStr.trim().split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return 0;
}

/**
 * Formats a large duration in seconds into e.g. "26h 35m".
 */
export function formatTotalHours(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0m';
  const totalMins = Math.round(totalSeconds / 60);
  const hrs = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  if (hrs === 0) return `${mins}m`;
  return mins > 0 ? `${hrs}h ${mins}m` : `${hrs}h`;
}

/**
 * Probes whether an audio or PDF file actually exists.
 * Returns 'available' | 'missing' | 'unknown'.
 *
 * Important: Vite dev server and SPA static hosts return HTTP 200 with
 * Content-Type: text/html (index.html) for missing files under /audio/ or /notes/,
 * so we explicitly reject HTML responses.
 */
export async function probeAudioAvailability(rawUrl, signal, resolver = resolveAudioUrl) {
  const url = resolver(rawUrl);
  if (!url) return 'missing';

  try {
    const response = await fetch(url, { method: 'HEAD', signal });
    if (!response.ok) return 'missing';
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html') || contentType.includes('application/json')) {
      return 'missing';
    }
    return 'available';
  } catch (err) {
    if (err?.name === 'AbortError') return 'unknown';
    // External CDNs may block CORS HEAD requests even when <audio>/PDF links work fine.
    return isExternalUrl(url) ? 'unknown' : 'missing';
  }
}
