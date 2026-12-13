import assert from "node:assert/strict";
import test from "node:test";
import { pickRediscovery } from "./rediscovery";
import { MyMindObjectSchema } from "./types";

function card(id: string, deleted?: string) {
  return MyMindObjectSchema.parse({ id, deleted, created: "", modified: "", bumped: "" });
}

test("samples a past year without repeating the previous or a deleted card", async () => {
  const item = await pickRediscovery(async ({ q, limit }) => {
    assert.equal(limit, 100);
    assert.match(q ?? "", /^created:\d{4}$/);
    assert.ok(Number(q?.slice(8)) < new Date().getFullYear());
    return [card("old"), card("gone", "deleted"), card("other")];
  }, "old");
  assert.equal(item?.id, "other");
});

test("falls back to recent saves when the sampled year has no alternatives", async () => {
  const item = await pickRediscovery(async ({ q }) => (q ? [card("old")] : [card("old"), card("new")]), "old");
  assert.equal(item?.id, "new");
});

test("handles single-card and empty libraries", async () => {
  assert.equal((await pickRediscovery(async () => [card("only")], "only"))?.id, "only");
  assert.equal(await pickRediscovery(async () => [card("gone", "deleted")]), undefined);
});
