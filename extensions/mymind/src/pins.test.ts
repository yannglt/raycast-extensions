import assert from "node:assert/strict";
import test from "node:test";
import { parsePins, pinPage, resolvePins } from "./pins";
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

test("widget pages keep saved order and wrap around a partial last page", () => {
  const objects = Array.from({ length: 17 }, (_, i) => object(String(i)));
  assert.deepEqual(pinPage(objects, "0", -1), objects.slice(15));
  assert.deepEqual(pinPage(objects, "15", 1), objects.slice(0, 3));
  assert.deepEqual(pinPage(objects, "10", 1), objects.slice(12, 15));
  assert.deepEqual(pinPage(objects, "12", -1), objects.slice(9, 12));
});

test("widget finds the page of a moved pin and handles removed pins and empty lists", () => {
  const objects = ["b", "c", "d", "a"].map((id) => object(id));
  assert.deepEqual(pinPage(objects, "a"), [objects[3]]);
  assert.deepEqual(pinPage(objects, "missing"), objects.slice(0, 3));
  assert.deepEqual(pinPage([], "a"), []);
});
