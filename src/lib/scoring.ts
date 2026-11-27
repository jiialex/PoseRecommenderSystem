export type Prefs = { occasion?: string; outfitType?: string; mood?: string; location?: string;
  style?: string; genderCategory?: string; peopleCount: number };
const W = { occasion: .2, outfit: .2, mood: .15, location: .15, style: .1, gender: .1, base: .1 };
const has = (json: string, v?: string) => !v || (JSON.parse(json) as string[]).includes(v);
export function scorePose(p: any, f: Prefs) {
  const m: string[] = []; let s = W.base;
  const chk = (k: string, json: string, v: string | undefined, w: number) => { if (v && has(json, v)) { s += w; m.push(k); } };
  chk("occasion", p.occasions, f.occasion, W.occasion);
  chk("outfit", p.outfitTypes, f.outfitType, W.outfit);
  chk("mood", p.moods, f.mood, W.mood);
  chk("location", p.locations, f.location, W.location);
  chk("style", p.styles, f.style, W.style);
  if (!f.genderCategory || p.genderCategory === "ANY" || p.genderCategory === f.genderCategory) { s += W.gender; m.push("category"); }
  return { score: Math.round(s * 100), matched: m,
    reason: m.length ? `Matches your ${m.join(", ")}.` : "A versatile pose that works in many situations." };
}
