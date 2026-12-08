type UnsplashInspiration = {
  imageUrl: string;
  photoCredit: {
    name: string;
    profileUrl: string;
    photoUrl: string;
  };
};

type UnsplashPhotoResponse = {
  urls?: { regular?: unknown };
  links?: { html?: unknown };
  user?: {
    name?: unknown;
    links?: { html?: unknown };
  };
};

const UNSPLASH_API = 'https://api.unsplash.com/search/photos';
const REQUEST_TIMEOUT_MS = 10_000;
let warnedMissingApiKey = false;

function trackedUnsplashUrl(value: unknown): string {
  if (typeof value !== 'string') return '';

  try {
    const url = new URL(value);
    if (
      url.protocol !== 'https:'
      || !['unsplash.com', 'www.unsplash.com'].includes(url.hostname)
    ) {
      return '';
    }
    url.searchParams.set('utm_source', 'posely');
    url.searchParams.set('utm_medium', 'referral');
    return url.toString();
  } catch {
    return '';
  }
}

function imageUrl(value: unknown): string {
  if (typeof value !== 'string') return '';

  try {
    const url = new URL(value);
    return url.protocol === 'https:' && url.hostname === 'images.unsplash.com'
      ? url.toString()
      : '';
  } catch {
    return '';
  }
}

export async function searchUnsplashInspiration(
  preferences: Record<string, unknown>,
  count: number,
): Promise<UnsplashInspiration[]> {
  const occasion =
    typeof preferences.occasion === 'string' ? preferences.occasion.trim() : '';
  const accessKey = process.env.UNSPLASH_ACCESS_KEY?.trim();
  if (!occasion || !accessKey) {
    if (occasion && !accessKey && !warnedMissingApiKey) {
      console.warn(
        '[unsplash] UNSPLASH_ACCESS_KEY is not configured; using existing pose images.',
      );
      warnedMissingApiKey = true;
    }
    return [];
  }

  const query = [
    occasion,
    preferences.outfit,
    preferences.location,
    preferences.mood,
    preferences.style,
    'portrait pose photography',
  ]
    .filter((value): value is string => typeof value === 'string' && Boolean(value.trim()))
    .join(' ')
    .slice(0, 100);
  const url = new URL(UNSPLASH_API);
  url.searchParams.set('query', query);
  url.searchParams.set('per_page', String(Math.min(30, Math.max(1, count))));
  url.searchParams.set('orientation', 'portrait');
  url.searchParams.set('content_filter', 'high');

  try {
    const response = await fetch(url, {
      headers: { Authorization: `Client-ID ${accessKey}` },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });

    if (!response.ok) {
      console.error(`[unsplash] Search responded with status ${response.status}`);
      return [];
    }

    const data = (await response.json()) as { results?: UnsplashPhotoResponse[] };
    if (!Array.isArray(data.results)) return [];

    return data.results
      .map((photo) => {
        const name = typeof photo.user?.name === 'string' ? photo.user.name : '';
        const source = imageUrl(photo.urls?.regular);
        const profileUrl = trackedUnsplashUrl(photo.user?.links?.html);
        const photoUrl = trackedUnsplashUrl(photo.links?.html);
        if (!source || !name || !profileUrl || !photoUrl) return null;

        return {
          imageUrl: source,
          photoCredit: { name, profileUrl, photoUrl },
        };
      })
      .filter((photo): photo is UnsplashInspiration => photo !== null);
  } catch (error) {
    console.error(
      '[unsplash] Search request failed:',
      error instanceof Error ? error.message : error,
    );
    return [];
  }
}
