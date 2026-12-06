const YOUTUBE_ID_PATTERN = /^[a-zA-Z0-9_-]{11}$/;

export function extractYouTubeVideoId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.toLowerCase();

    if (host === 'youtu.be' || host.endsWith('.youtu.be')) {
      const id = parsed.pathname.replace(/^\/+/, '').split('/')[0] ?? '';
      return YOUTUBE_ID_PATTERN.test(id) ? id : null;
    }

    if (
      host === 'youtube.com' ||
      host.endsWith('.youtube.com') ||
      host === 'youtube-nocookie.com' ||
      host.endsWith('.youtube-nocookie.com')
    ) {
      const vParam = parsed.searchParams.get('v');
      if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) {
        return vParam;
      }

      for (const prefix of ['/embed/', '/shorts/', '/live/', '/v/']) {
        if (parsed.pathname.startsWith(prefix)) {
          const id = parsed.pathname.slice(prefix.length).split('/')[0] ?? '';
          return YOUTUBE_ID_PATTERN.test(id) ? id : null;
        }
      }
    }
  } catch {
    return null;
  }

  return null;
}

export function getYouTubeEmbedUrl(url: string): string | null {
  const id = extractYouTubeVideoId(url);
  return id ? `https://www.youtube.com/embed/${id}` : null;
}

export function getYouTubeWatchUrl(url: string): string | null {
  const id = extractYouTubeVideoId(url);
  return id ? `https://www.youtube.com/watch?v=${id}` : null;
}

export function buildYouTubeAutoplayEmbedUrl(
  url: string,
  options?: { autoplay?: boolean; muted?: boolean; loop?: boolean }
): string | null {
  const id = extractYouTubeVideoId(url);
  if (!id) return null;

  const autoplay = options?.autoplay ?? true;
  const muted = options?.muted ?? true;
  const loop = options?.loop ?? true;

  const params = new URLSearchParams({
    autoplay: autoplay ? '1' : '0',
    mute: muted ? '1' : '0',
    playsinline: '1',
    rel: '0',
    modestbranding: '1',
    iv_load_policy: '3',
    cc_load_policy: '0',
    enablejsapi: '1',
  });

  if (loop) {
    params.set('loop', '1');
    params.set('playlist', id);
  }

  return `https://www.youtube.com/embed/${id}?${params.toString()}`;
}

export function isDirectVideoSource(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('data:video/') ||
    trimmed.startsWith('blob:') ||
    /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed)
  );
}

