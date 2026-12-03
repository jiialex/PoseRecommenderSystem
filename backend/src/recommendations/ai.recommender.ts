export type AiRecommendationCandidate = {
  id: string;
  name: string;
  description: string;
  bodyPositioning: string;
  handPlacement: string;
  facialExpression: string;
  cameraAngle: string;
  tips: string;
  difficulty: string;
  occasions: unknown;
  outfitTypes: unknown;
  locations: unknown;
  moods: unknown;
  styles: unknown;
};

export type AiRecommendationOrder = {
  id: string;
  reason: string;
};

export async function rankExactOccasionPoses(
  candidates: AiRecommendationCandidate[],
  preferences: Record<string, unknown>,
): Promise<AiRecommendationOrder[] | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const prompt = [
    'You are an occasion-specific photography pose advisor.',
    'Only rank the poses supplied below. Never add, substitute or translate to another occasion.',
    'Every selected pose must describe a real physical pose or real candid moment.',
    'Prefer useful style diversity, but never replace an exact occasion match.',
    'Return JSON only as an array of objects with keys "id" and "reason".',
    `Preferences: ${JSON.stringify(preferences)}`,
    `Exact occasion candidate poses: ${JSON.stringify(candidates)}`,
  ].join('\n');

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-flash-lite-latest:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.45,
            topP: 0.8,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
          },
        }),
      },
    );

    if (!response.ok) return null;
    const data = await response.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (typeof text !== 'string') return null;

    const parsed = JSON.parse(text.replace(/^```json\s*/i, '').replace(/```$/i, '').trim());
    if (!Array.isArray(parsed)) return null;

    const allowedIds = new Set(candidates.map((pose) => pose.id));
    const seen = new Set<string>();
    return parsed
      .filter((item) =>
        item
        && typeof item.id === 'string'
        && allowedIds.has(item.id)
        && !seen.has(item.id),
      )
      .map((item) => {
        seen.add(item.id);
        return {
          id: item.id,
          reason: typeof item.reason === 'string' && item.reason.trim()
            ? item.reason.trim()
            : 'A strong exact match for the selected occasion.',
        };
      });
  } catch {
    return null;
  }
}
