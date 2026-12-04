import type { ClipEntry } from "./index.js";

export interface SearchResult {
  entry: ClipEntry;
  score: number;
}

function fuzzyScore(query: string, text: string): number {
  if (!query) return 0;
  const q = query.toLowerCase();
  const t = text.toLowerCase();
  if (t.includes(q)) return 100 + (1000 - Math.min(t.length, 1000));
  let qi = 0;
  let score = 0;
  let lastIdx = -1;
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      const gap = lastIdx === -1 ? 0 : ti - lastIdx - 1;
      score += 10 - Math.min(gap, 9);
      if (ti === 0 || /[\s\-_/.]/.test(t[ti - 1])) score += 5;
      qi++;
      lastIdx = ti;
    }
  }
  if (qi < q.length) return 0;
  return score;
}

export function searchClips(entries: ClipEntry[], query: string, limit = 50): SearchResult[] {
  const q = query.trim();
  if (!q) return entries.map((entry) => ({ entry, score: 0 })).slice(0, limit);
  const results: SearchResult[] = [];
  for (const entry of entries) {
    const content = fuzzyScore(q, entry.content);
    const app = fuzzyScore(q, entry.sourceApp);
    const why = fuzzyScore(q, entry.why);
    const score = content * 1.0 + app * 0.8 + why * 0.6;
    if (score > 0) results.push({ entry, score });
  }
  results.sort((a, b) => b.score - a.score);
  return results.slice(0, limit);
}
