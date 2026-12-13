import type { MyMindObject } from "./types";

type LoadCards = (query: { q?: string; limit: number }) => Promise<MyMindObject[]>;

// The objects endpoint supports date filters but has no random sort or cursor.
export async function pickRediscovery(load: LoadCards, previous?: string): Promise<MyMindObject | undefined> {
  const year = new Date().getFullYear() - 1 - Math.floor(Math.random() * 6);
  const older = await load({ q: "created:" + year, limit: 100 });
  let choices = older.filter((item) => !item.deleted && item.id !== previous);
  if (!choices.length) {
    const recent = (await load({ limit: 100 })).filter((item) => !item.deleted);
    choices = recent.filter((item) => item.id !== previous);
    if (!choices.length) return recent[0];
  }
  return choices[Math.floor(Math.random() * choices.length)];
}
