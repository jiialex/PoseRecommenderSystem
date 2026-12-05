type PixabayInspiration = {
  imageUrl: string;
  photoUrl: string;
};

type PixabayHit = {
  webformatURL?: unknown;
  pageURL?: unknown;
  tags?: unknown;
};

type PixabaySearchResponse = {
  hits?: PixabayHit[];
};

type PixabaySearchResult = PixabayInspiration;

type PoseImageCandidate = {
  name: string;
  description: string;
  bodyPositioning: string;
  handPlacement: string;
};

const PIXABAY_API = 'https://pixabay.com/api/';
const REQUEST_TIMEOUT_MS = 10_000;
const IMAGES_PER_POSE = 50;
const FALLBACK_PAGE_SIZE = 200;
const MINIMUM_IMAGE_COUNT = 24;
const MAXIMUM_IMAGE_COUNT = 96;
let warnedMissingApiKey = false;

function pixabayUrl(value: unknown): string {
  if (typeof value !== 'string') return '';

  try {
    const url = new URL(value);
    return url.protocol === 'https:'
      && (url.hostname === 'pixabay.com' || url.hostname.endsWith('.pixabay.com'))
      ? url.toString()
      : '';
  } catch {
    return '';
  }
}

function preferenceText(preferences: Record<string, unknown>, key: string): string {
  const value = preferences[key];
  return typeof value === 'string' ? value.trim() : '';
}

function searchContext(preferences: Record<string, unknown>): string[] {
  const subject = preferenceText(preferences, 'subject');
  return [
    preferenceText(preferences, 'occasion'),
    subject === 'individual'
      ? preferenceText(preferences, 'gender')
      : subject,
    preferenceText(preferences, 'outfit'),
    preferenceText(preferences, 'location'),
    preferenceText(preferences, 'interest').slice(0, 24),
    preferenceText(preferences, 'mood'),
    preferenceText(preferences, 'style'),
    'portrait photography',
  ].filter(Boolean);
}

function poseSearchTerms(pose: PoseImageCandidate): string[] {
  const ignoredTerms = new Set([
    'the', 'a', 'an', 'and', 'or', 'to', 'with', 'for', 'of', 'in', 'on',
    'at', 'by', 'from', 'beside', 'toward', 'while', 'then', 'your', 'one',
    'pose', 'photo', 'photography', 'portrait', 'naturally', 'slightly',
    'lightly', 'relaxed', 'keep', 'place', 'use', 'look',
  ]);
  const terms = `${pose.name} ${pose.description} ${pose.bodyPositioning} ${pose.handPlacement}`
    .toLowerCase()
    .match(/[a-z]+/g) || [];

  return Array.from(new Set(
    terms.filter((term) => term.length > 2 && !ignoredTerms.has(term)),
  )).slice(0, 8);
}

function tagsFor(hit: PixabayHit): string[] {
  return typeof hit.tags === 'string'
    ? hit.tags.split(',').map((tag) => tag.toLowerCase().trim()).filter(Boolean)
    : [];
}

function tagWords(tags: string[]): Set<string> {
  return new Set(tags.flatMap((tag) => tag.match(/[a-z]+/g) || []));
}

function hasAnyTag(tags: string[], terms: string[]): boolean {
  return tags.some((tag) => terms.some((term) => tag === term || tag.startsWith(`${term} `)));
}

function isBabyShoot(tags: string[]): boolean {
  const words = tagWords(tags);
  const babyTerms = ['baby', 'newborn', 'infant', 'toddler'];
  const photoTerms = ['portrait', 'photoshoot', 'photography', 'photograph', 'photo'];
  const excludedTerms = [
    'maternity',
    'pregnancy',
    'pregnant',
    'expecting',
    'mother',
    'mom',
    'father',
    'dad',
    'parent',
    'family',
    'woman',
    'women',
    'man',
    'men',
    'shower',
    'birthday',
    'party',
    'booties',
    'shoe',
    'shoes',
    'footwear',
    'clothes',
    'clothing',
    'nursery',
    'toy',
    'toys',
    'product',
  ];

  return babyTerms.some((term) => words.has(term))
    && (photoTerms.some((term) => words.has(term))
      || hasAnyTag(tags, ['baby boy', 'baby girl', 'newborn baby']))
    && !excludedTerms.some((term) => words.has(term));
}

function matchesSelectedGender(
  words: Set<string>,
  preferences: Record<string, unknown>,
): boolean {
  if (preferenceText(preferences, 'subject') !== 'individual') return true;

  const gender = preferenceText(preferences, 'gender');
  if (gender !== 'female' && gender !== 'male') return false;

  const femaleTags = ['female', 'woman', 'women', 'girl', 'girls', 'lady', 'ladies', 'bride', 'mother', 'mom'];
  const maleTags = ['male', 'man', 'men', 'boy', 'boys', 'gentleman', 'gentlemen', 'groom', 'father', 'dad', 'guy', 'guys'];
  const selectedTags = gender === 'female' ? femaleTags : maleTags;
  const oppositeTags = gender === 'female' ? maleTags : femaleTags;

  return selectedTags.some((tag) => words.has(tag))
    && !oppositeTags.some((tag) => words.has(tag));
}

function matchesSelectedOccasion(tags: string[], occasion: string): boolean {
  switch (occasion) {
    case 'baby shoot':
      return isBabyShoot(tags);
    case 'baby shower':
      return hasAnyTag(tags, ['baby shower', 'babyshower']);
    case 'bridal shower':
      return hasAnyTag(tags, ['bridal shower', 'wedding shower']);
    case 'birthday':
      return hasAnyTag(tags, ['birthday', 'birthday party', 'birthday cake', 'cake smash']);
    case 'wedding':
      return hasAnyTag(tags, ['wedding', 'bride', 'groom', 'marriage', 'wedding ceremony']);
    case 'graduation':
      return hasAnyTag(tags, ['graduation', 'graduate', 'graduation ceremony', 'graduation portrait']);
    case 'celebration':
      return hasAnyTag(tags, ['celebration', 'celebration party', 'party', 'festive']);
    case 'anniversary':
      return hasAnyTag(tags, ['anniversary', 'anniversary couple']);
    case 'professional':
      return hasAnyTag(tags, ['professional', 'business', 'corporate', 'headshot', 'office portrait']);
    case 'fashion':
      return hasAnyTag(tags, ['fashion', 'fashion model', 'model', 'editorial']);
    case 'casual':
      return hasAnyTag(tags, ['casual', 'casual portrait', 'lifestyle portrait']);
    default:
      return true;
  }
}

function matchesSelectedSubject(
  tags: string[],
  words: Set<string>,
  preferences: Record<string, unknown>,
): boolean {
  switch (preferenceText(preferences, 'subject')) {
    case 'individual':
      return matchesSelectedGender(words, preferences);
    case 'children':
      return ['child', 'children', 'kid', 'kids', 'baby', 'infant', 'newborn', 'toddler'].some((tag) => words.has(tag));
    case 'couple':
      return hasAnyTag(tags, ['couple', 'couples', 'romantic couple', 'wedding couple', 'lovers']);
    case 'friends':
      return hasAnyTag(tags, ['friend', 'friends', 'friendship']);
    case 'family':
      return hasAnyTag(tags, ['family', 'family portrait', 'family photography']);
    case 'group':
      return hasAnyTag(tags, ['group', 'group portrait', 'group photo', 'team']);
    default:
      return true;
  }
}

function matchesSelectedInterest(words: Set<string>, interest: string): boolean {
  const ignoredTerms = new Set(['and', 'for', 'the', 'with', 'photo', 'photos', 'photography', 'interest']);
  const terms = (interest.toLowerCase().match(/[a-z]+/g) || [])
    .filter((term) => term.length > 2 && !ignoredTerms.has(term));
  return terms.length === 0 || terms.some((term) => words.has(term));
}

function matchesSelectedPreferences(
  hit: PixabayHit,
  preferences: Record<string, unknown>,
): boolean {
  const tags = tagsFor(hit);
  const words = tagWords(tags);
  return matchesSelectedOccasion(
    tags,
    preferenceText(preferences, 'occasion').toLowerCase(),
  )
    && matchesSelectedSubject(tags, words, preferences)
    && matchesSelectedInterest(words, preferenceText(preferences, 'interest'));
}

async function searchImages(
  query: string,
  perPage: number,
  apiKey: string,
  preferences: Record<string, unknown>,
): Promise<PixabaySearchResult[]> {
  const url = new URL(PIXABAY_API);
  url.searchParams.set('key', apiKey);
  url.searchParams.set('q', query.slice(0, 100));
  url.searchParams.set('image_type', 'photo');
  url.searchParams.set('orientation', 'vertical');
  url.searchParams.set('safesearch', 'true');
  url.searchParams.set('order', 'popular');
  url.searchParams.set('per_page', String(perPage));

  const response = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  if (!response.ok) {
    console.error(`[pixabay] Search responded with status ${response.status}`);
    return [];
  }

  const data = (await response.json()) as PixabaySearchResponse;
  if (!Array.isArray(data.hits)) return [];

  return data.hits.flatMap((hit) => {
    if (!matchesSelectedPreferences(hit, preferences)) return [];
    const imageUrl = pixabayUrl(hit.webformatURL);
    const photoUrl = pixabayUrl(hit.pageURL);
    return imageUrl && photoUrl ? [{ imageUrl, photoUrl }] : [];
  });
}

async function searchPoseImages(
  pose: PoseImageCandidate,
  preferences: Record<string, unknown>,
  apiKey: string,
): Promise<PixabaySearchResult[]> {
  return searchImages(
    [...searchContext(preferences).slice(0, 5), ...poseSearchTerms(pose), ...searchContext(preferences).slice(5)].join(' '),
    IMAGES_PER_POSE,
    apiKey,
    preferences,
  );
}

export async function searchPixabayInspiration(
  poses: PoseImageCandidate[],
  preferences: Record<string, unknown>,
): Promise<PixabayInspiration[]> {
  const apiKey = process.env.PIXABAY_API_KEY?.trim();
  if (!apiKey) {
    if (!warnedMissingApiKey) {
      console.warn('[pixabay] PIXABAY_API_KEY is not configured; no Pixabay images will be returned.');
      warnedMissingApiKey = true;
    }
    return [];
  }

  const poseSearches = await Promise.all(
    poses.map(async (pose) => {
      try {
        return await searchPoseImages(pose, preferences, apiKey);
      } catch (error) {
        console.error(
          '[pixabay] Search request failed:',
          error instanceof Error ? error.message : error,
        );
        return [];
      }
    }),
  );

  const images = new Map<string, PixabaySearchResult>();
  const addUnique = (results: PixabaySearchResult[]) => {
    for (const result of results) {
      if (images.size >= MAXIMUM_IMAGE_COUNT) break;
      if (!images.has(result.imageUrl)) images.set(result.imageUrl, result);
    }
  };
  poseSearches.forEach(addUnique);

  if (images.size < MINIMUM_IMAGE_COUNT && images.size < MAXIMUM_IMAGE_COUNT) {
    try {
      const fallbackImages = await searchImages(
        searchContext(preferences).join(' '),
        FALLBACK_PAGE_SIZE,
        apiKey,
        preferences,
      );
      addUnique(fallbackImages);
    } catch (error) {
      console.error(
        '[pixabay] Broader search request failed:',
        error instanceof Error ? error.message : error,
      );
    }
  }

  return Array.from(images.values());
}
