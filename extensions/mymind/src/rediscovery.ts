import type { MyMindObject } from "./types";

type LoadCards = (query: { q?: string; limit: number }) => Promise<MyMindObject[]>;

// The objects endpoint supports date filters but has no random sort or cursor.
export async function rediscoveryCards(load: LoadCards, previous?: string): Promise<MyMindObject[]> {
  const year = new Date().getFullYear() - 1 - Math.floor(Math.random() * 6);
  const older = await load({ q: "created:" + year, limit: 100 });
  const available = older.filter((item) => !item.deleted);
  if (!available.some((item) => item.id !== previous)) {
    available.push(...(await load({ limit: 100 })).filter((item) => !item.deleted));
  }
  const cards = [...new Map(available.map((item) => [item.id, item])).values()];
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  if (cards.length > 1 && cards[0].id === previous) [cards[0], cards[1]] = [cards[1], cards[0]];
  return cards.slice(0, 12);
}

export function adjacentIndex(index: number, direction: 1 | -1, length: number) {
  return (index + direction + length) % length;
}
