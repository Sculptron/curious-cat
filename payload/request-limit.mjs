// Limits how many lessons one address, and everyone together, can ask for.
//
// Every lesson is paid for by the owner of the site, and the link needs no
// login, so a leaked link must not be able to run up the bill. The numbers leave
// room for a family on one Wi-Fi: a lesson takes a few minutes to read.
//
// Counts live in Vercel's Runtime Cache, shared by all copies of a function in a
// region, and in this copy's own memory, which still counts when many requests
// arrive at once or the cache is unreachable. It is a brake and not an exact
// meter. The monthly limit in the Claude Console is what truly caps the cost.
import { createHash } from "node:crypto";
import { getCache } from "@vercel/functions";

const BURST_SECONDS = 600;
const DAY_SECONDS = 86_400;
const CACHE_TIMEOUT_MS = 800;

/** `burst` is per address in ten minutes, `day` per address in a day, `all` for everyone in a day. */
export const LIMITS = {
  lesson: { burst: 15, day: 60, all: 150 },
  extras: { burst: 15, day: 60, all: 150 },
  "say-back": { burst: 30, day: 120, all: 300 },
  "choose-picture": { burst: 60, day: 240, all: 600 },
  // Only the app from before the redesign calls these.
  "generate-journey": { burst: 3, day: 5, all: 10 },
  "explain-it-back": { burst: 3, day: 5, all: 10 },
};

/** Who is asking, as a short code so no address is stored. One IPv6 home shares its first four groups. */
export function whoAsks(headers) {
  const address = headers["x-real-ip"] || String(headers["x-forwarded-for"] ?? "").split(",")[0].trim() || "unknown";
  return createHash("sha256").update(network(address)).digest("hex").slice(0, 16);
}

function network(address) {
  if (!address.includes(":") || address.includes(".")) return address;
  const [head, tail] = address.split("::");
  const before = head ? head.split(":") : [];
  const after = tail ? tail.split(":") : [];
  const gap = tail === undefined ? [] : Array(Math.max(0, 8 - before.length - after.length)).fill("0");
  return [...before, ...gap, ...after].slice(0, 4).map((group) => group.toLowerCase().replace(/^0+(?=.)/, "")).join(":");
}

const here = new Map();

const inTime = (promise) => {
  let timer;
  const late = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Cache too slow")), CACHE_TIMEOUT_MS);
  });
  return Promise.race([promise, late]).finally(() => clearTimeout(timer));
};

/**
 * Counts one request to `name`. Returns null when it may go ahead, or
 * { scope, retryAfter } with the seconds until it may be tried again.
 */
export async function countRequest(name, who, { cache = getCache({ namespace: "limit" }), now = Date.now() } = {}) {
  const { burst, day, all } = LIMITS[name];
  const seconds = Math.floor(now / 1000);
  const counters = [
    { scope: "burst", max: burst, length: BURST_SECONDS, of: who },
    { scope: "day", max: day, length: DAY_SECONDS, of: who },
    { scope: "all", max: all, length: DAY_SECONDS, of: "all" },
  ].map((c) => ({ ...c, key: `${name}:${c.scope}:${c.of}:${Math.floor(seconds / c.length)}`, left: c.length - (seconds % c.length) }));

  for (const [key, entry] of here) if (entry.until <= seconds) here.delete(key);

  const shared = await Promise.all(counters.map((c) => inTime(cache.get(c.key)).catch(() => 0)));
  // From here to the end of the loop nothing waits, so requests in this copy can't slip past each other.
  const counts = counters.map((c, i) => Math.max(Number(shared[i]) || 0, here.get(c.key)?.count ?? 0));
  const full = counters.find((c, i) => counts[i] >= c.max);
  if (full) return { scope: full.scope, retryAfter: full.left };
  counters.forEach((c, i) => here.set(c.key, { count: counts[i] + 1, until: seconds + c.left }));

  await Promise.all(counters.map((c, i) => inTime(cache.set(c.key, counts[i] + 1, { ttl: c.left })).catch(() => {})));
  return null;
}

/** Answers with 429 and returns true when this request is one too many. */
export async function tooMany(name, req, res) {
  const full = await countRequest(name, whoAsks(req.headers));
  if (!full) return false;
  res.setHeader("Retry-After", String(full.retryAfter));
  res.status(429).json({ error: "Too many requests", scope: full.scope, retry_after: full.retryAfter });
  return true;
}
