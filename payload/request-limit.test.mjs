// Run with: node --test payload/request-limit.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";
import { LIMITS, countRequest, tooMany, whoAsks } from "./request-limit.mjs";

const fakeCache = () => {
  const kept = new Map();
  return { kept, get: async (k) => kept.get(k) ?? null, set: async (k, v) => void kept.set(k, v) };
};
const T0 = Date.UTC(2030, 0, 1, 12);
const MINUTE = 60_000;
/** A test's own day, so counts kept in memory never meet. */
const day = (n) => T0 + n * 86_400_000;

test("an address gets its share in ten minutes, then waits, then goes on", async () => {
  const cache = fakeCache();
  for (let i = 0; i < LIMITS.lesson.burst; i++) assert.equal(await countRequest("lesson", "a", { cache, now: day(1) }), null);
  const full = await countRequest("lesson", "a", { cache, now: day(1) + MINUTE });
  assert.deepEqual(full, { scope: "burst", retryAfter: 540 });
  assert.equal(await countRequest("lesson", "b", { cache, now: day(1) + MINUTE }), null);
  assert.equal(await countRequest("lesson", "a", { cache, now: day(1) + 10 * MINUTE }), null);
});

test("requests that arrive together can't slip past each other", async () => {
  const results = await Promise.all(Array.from({ length: 40 }, () => countRequest("lesson", "a", { cache: fakeCache(), now: day(2) })));
  assert.equal(results.filter((r) => r === null).length, LIMITS.lesson.burst);
});

test("an address stops for the day, and so does everyone together", async () => {
  const cache = fakeCache();
  const ask = async (who, times, from) => {
    let ok = 0;
    let last = null;
    for (let i = 0; i < times; i++) {
      last = await countRequest("lesson", who, { cache, now: day(3) + (from + Math.floor(i / 10) * 10) * MINUTE });
      if (!last) ok++;
    }
    return { ok, scope: last?.scope };
  };
  assert.deepEqual(await ask("a", 70, 0), { ok: 60, scope: "day" });
  assert.deepEqual(await ask("b", 60, 0), { ok: 60, scope: undefined });
  assert.deepEqual(await ask("c", 40, 0), { ok: 30, scope: "all" });
  assert.equal(await countRequest("lesson", "a", { cache, now: day(4) }), null);
});

test("another copy of the function sees the shared count", async () => {
  const cache = fakeCache();
  await countRequest("extras", "a", { cache, now: day(5) });
  for (const key of cache.kept.keys()) if (key.includes(":burst:")) cache.kept.set(key, LIMITS.extras.burst);
  assert.equal((await countRequest("extras", "a", { cache, now: day(5) })).scope, "burst");
});

test("a broken or hanging cache still leaves this copy counting", async () => {
  const broken = { get: () => Promise.reject(new Error("down")), set: () => new Promise(() => {}) };
  const results = await Promise.all(Array.from({ length: 5 }, () => countRequest("generate-journey", "a", { cache: broken, now: day(6) })));
  assert.equal(results.filter((r) => r === null).length, 3);
});

test("one home counts as one, whatever its device", () => {
  const who = (ip) => whoAsks({ "x-real-ip": ip });
  assert.equal(who("2001:db8:1:2:aaaa::1"), who("2001:0db8:0001:0002:bbbb:cccc:dddd:eeee"));
  assert.equal(who("2001:db8::5"), who("2001:db8:0:0:9::1"));
  assert.notEqual(who("2001:db8:1:2::1"), who("2001:db8:1:3::1"));
  assert.notEqual(who("203.0.113.1"), who("203.0.113.2"));
  assert.equal(whoAsks({ "x-forwarded-for": "203.0.113.1, 10.0.0.1" }), who("203.0.113.1"));
});

test("the answer says how long to wait", async () => {
  const req = { headers: { "x-real-ip": "198.51.100.7" } };
  const sent = {};
  const res = { setHeader: (k, v) => (sent[k] = v), status: (s) => ((sent.status = s), res), json: (b) => (sent.body = b) };
  for (let i = 0; i < LIMITS["explain-it-back"].burst; i++) assert.equal(await tooMany("explain-it-back", req, res), false);
  assert.equal(await tooMany("explain-it-back", req, res), true);
  assert.equal(sent.status, 429);
  assert.equal(sent.body.scope, "burst");
  assert.equal(sent["Retry-After"], String(sent.body.retry_after));
});
