import assert from "node:assert/strict";
import test from "node:test";
import { parsePins, pinIndex, resolvePins } from "./pins";
import { MyMindObjectSchema } from "./types";

function object(id: string, deleted?: string) {
  const date = "2026-01-01T00:00:00Z";
  return MyMindObjectSchema.parse({ id, deleted, created: date, modified: date, bumped: date });
}

test("resolves one batch in saved order including position zero, skipping missing and deleted items", async () => {
  const pins = parsePins([
    { objectId: "last", position: 4 },
    { objectId: "gone", position: 1 },
    { objectId: "first", position: 0 },
    { objectId: "deleted", position: 2 },
  ]);
  const objects = await resolvePins(pins, async (query) => {
    assert.deepEqual(query, { ids: ["first", "gone", "deleted", "last"], limit: 4 });
    return [object("last"), object("deleted", "2026-02-01"), object("first")];
  });
  assert.deepEqual(
    objects.map((item) => item.id),
    ["first", "last"],
  );
  assert.equal(pins.length, 4);
});

test("empty pins never request the full library", async () => {
  assert.deepEqual(await resolvePins(parsePins([]), () => assert.fail("unexpected request")), []);
});

test("malformed pins and failed object requests do not look like an empty list", async () => {
  assert.throws(() => parsePins({}));
  assert.throws(() => parsePins([{ objectId: "item", position: -1 }]));
  await assert.rejects(
    resolvePins([{ objectId: "item", position: 1 }], async () => {
      throw new Error("offline");
    }),
    /offline/,
  );
});

test("widget navigation follows saved order and wraps beyond twelve pins", () => {
  const objects = Array.from({ length: 17 }, (_, i) => object(String(i)));
  assert.equal(pinIndex(objects, "0", -1), 16);
  assert.equal(pinIndex(objects, "16", 1), 0);
  assert.equal(pinIndex(objects, "11", 1), 12);
  assert.equal(pinIndex(objects, "12", -1), 11);
});

test("widget selection follows a reordered pin and falls back when removed", () => {
  const objects = [object("b"), object("a")];
  assert.equal(pinIndex(objects, "a"), 1);
  assert.equal(pinIndex(objects.reverse(), "a"), 0);
  assert.equal(pinIndex(objects, "missing"), 0);
  assert.equal(pinIndex([object("a")], "a", -1), 0);
  assert.equal(pinIndex([], "a"), -1);
});
