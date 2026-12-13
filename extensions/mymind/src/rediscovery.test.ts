import assert from "node:assert/strict";
import test from "node:test";
import { adjacentIndex, rediscoveryCards } from "./rediscovery";
import { MyMindObjectSchema } from "./types";

function card(id: string, deleted?: string) {
  return MyMindObjectSchema.parse({ id, deleted, created: "", modified: "", bumped: "" });
}

test("samples a past year without repeating the previous or a deleted card", async () => {
  const item = await rediscoveryCards(async ({ q, limit }) => {
    assert.equal(limit, 100);
    assert.match(q ?? "", /^created:\d{4}$/);
    assert.ok(Number(q?.slice(8)) < new Date().getFullYear());
    return [card("old"), card("gone", "deleted"), card("other")];
  }, "old");
  assert.equal(item[0]?.id, "other");
});

test("falls back to recent saves when the sampled year has no alternatives", async () => {
  const item = await rediscoveryCards(async ({ q }) => (q ? [card("old")] : [card("old"), card("new")]), "old");
  assert.equal(item[0]?.id, "new");
});

test("handles single-card and empty libraries", async () => {
  assert.equal((await rediscoveryCards(async () => [card("only")], "only"))[0]?.id, "only");
  assert.deepEqual(await rediscoveryCards(async () => [card("gone", "deleted")]), []);
});

test("keeps up to twelve distinct cards for manual paging", async () => {
  const items = Array.from({ length: 20 }, (_, i) => card(String(i)));
  const cards = await rediscoveryCards(async () => [...items, ...items]);
  assert.equal(cards.length, 12);
  assert.equal(new Set(cards.map((item) => item.id)).size, 12);
});

test("previous and next wrap around and restore the same position", () => {
  assert.equal(adjacentIndex(0, -1, 12), 11);
  assert.equal(adjacentIndex(11, 1, 12), 0);
  assert.equal(adjacentIndex(adjacentIndex(5, 1, 12), -1, 12), 5);
  assert.equal(adjacentIndex(0, 1, 1), 0);
});
