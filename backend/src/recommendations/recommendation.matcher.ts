export type PoseRecommendationInput = {
  id: string;
  minPeople: number;
  maxPeople: number;
  genderCategory: string;
  occasions: unknown;
  outfitTypes: unknown;
  locations: unknown;
  moods: unknown;
  styles: unknown;
  [key: string]: unknown;
};

export type RecommendationPreferences = {
  people?: unknown;
  occasion?: unknown;
  outfit?: unknown;
  location?: unknown;
  mood?: unknown;
  style?: unknown;
  gender?: unknown;
};

const OCCASION_ALIASES: Record<string, string[]> = {
  anniversary: ['anniversary', 'wedding'],
  celebration: ['celebration', 'birthday', 'graduation'],
  'traditional celebration': ['celebration', 'birthday', 'traditional'],
  fashion: ['fashion', 'editorial', 'professional'],
};

export function normalizeText(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function parseList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map(normalizeText).filter(Boolean);
  }
  if (typeof value !== 'string') return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) {
      return parsed.map(normalizeText).filter(Boolean);
    }
  } catch {
    // Fall through to comma-separated values.
  }

  return value
    .split(',')
    .map(normalizeText)
    .filter(Boolean);
}

export function peopleCount(value: unknown): number {
  const count = Number(value || 1);
  if (!Number.isFinite(count)) return 1;
  return Math.min(20, Math.max(1, Math.floor(count)));
}

export function listMatches(value: unknown, wantedValue: unknown): boolean {
  const wanted = normalizeText(wantedValue);
  if (!wanted) return true;

  const available = parseList(value);
  return available.includes(wanted);
}

export function recommendPoses<T extends PoseRecommendationInput>(
  poses: T[],
  preferences: RecommendationPreferences,
  limit = 12,
): Array<T & { score: number; reason: string }> {
  const people = peopleCount(preferences.people);
  const occasion = normalizeText(preferences.occasion);
  const exactPeopleMatches = poses.filter(
    (pose) => people >= pose.minPeople && people <= pose.maxPeople,
  );
  let candidates = exactPeopleMatches.length ? exactPeopleMatches : poses;

  if (occasion) {
    const exactOccasionMatches = candidates.filter(
      (pose) => parseList(pose.occasions).includes(occasion),
    );
    if (exactOccasionMatches.length) {
      candidates = exactOccasionMatches;
    }
  }

  const outfit = normalizeText(preferences.outfit);
  if (outfit) {
    const exactOutfitMatches = candidates.filter(
      (pose) => parseList(pose.outfitTypes).includes(outfit),
    );
    if (exactOutfitMatches.length) {
      candidates = exactOutfitMatches;
    }
  }

  const fields = [
    { input: 'outfit', field: 'outfitTypes', label: 'outfit' },
    { input: 'location', field: 'locations', label: 'location' },
    { input: 'mood', field: 'moods', label: 'mood' },
    { input: 'style', field: 'styles', label: 'style' },
  ] as const;

  const hasOccasion = !occasion
    || candidates.some((pose) => listMatches(pose.occasions, occasion));

  const ranked = candidates
    .map((pose) => {
      let score = 0;
      const matchedPreferences: string[] = [];
      const peopleGap =
        people < pose.minPeople
          ? pose.minPeople - people
          : people > pose.maxPeople
            ? people - pose.maxPeople
            : 0;

      if (occasion && listMatches(pose.occasions, occasion)) {
        score += 20;
        matchedPreferences.push('occasion');
      } else if (occasion) {
        score -= 8;
      }

      for (const { input, field, label } of fields) {
        const wanted = normalizeText(preferences[input]);
        if (!wanted) continue;
        if (listMatches(pose[field], preferences[input])) {
          score += input === 'outfit' ? 10 : 3;
          matchedPreferences.push(label);
        } else if (input === 'outfit') {
          score -= 5;
        }
      }

      score += peopleGap === 0 ? 1 : -peopleGap * 2;

      if (
        normalizeText(preferences.gender)
        && pose.genderCategory !== 'ANY'
        && normalizeText(pose.genderCategory) !== normalizeText(preferences.gender)
      ) {
        score -= 1;
      }

      let reason: string;
      if (peopleGap > 0) {
        reason =
          `No pose is listed for exactly ${people} ${people === 1 ? 'person' : 'people'} yet; adapt this pose for your group.`;
      } else if (occasion && parseList(pose.occasions).includes(occasion)
        && outfit && parseList(pose.outfitTypes).includes(outfit)) {
        reason =
          `Exact match for your ${occasion} occasion and ${outfit} outfit.`;
      } else if (occasion && parseList(pose.occasions).includes(occasion)) {
        reason =
          `Exact match for your ${occasion} occasion.`;
      } else if (occasion && !hasOccasion) {
        reason =
          `No exact ${occasion} poses yet; this is a close match for your other preferences.`;
      } else if (matchedPreferences.length) {
        reason =
          `Matches your ${matchedPreferences.join(', ')} preferences.`;
      } else {
        reason =
          `Fits your photo for ${people} ${people === 1 ? 'person' : 'people'}.`;
      }

      return { ...pose, score, reason };
    })
    .sort((a, b) => b.score - a.score);

  const preferredStyle = normalizeText(preferences.style);
  const styleDiverse: typeof ranked = [];
  const usedIds = new Set<string>();
  const usedStyles = new Set<string>();

  for (const pose of ranked) {
    if (styleDiverse.length >= limit) break;
    const poseStyles = parseList(pose.styles);
    const styleKey = preferredStyle && poseStyles.includes(preferredStyle)
      ? preferredStyle
      : poseStyles[0] || 'unlisted';
    if (!usedStyles.has(styleKey) && !usedIds.has(pose.id)) {
      styleDiverse.push(pose);
      usedIds.add(pose.id);
      usedStyles.add(styleKey);
    }
  }

  for (const pose of ranked) {
    if (styleDiverse.length >= limit) break;
    if (!usedIds.has(pose.id)) {
      styleDiverse.push(pose);
      usedIds.add(pose.id);
    }
  }

  return styleDiverse.slice(0, limit);
}
