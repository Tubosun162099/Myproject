// Stores links and categories so they show on every device.
// Pictures stay in each browser. Needs these environment variables on Vercel:
//   INSP_PASSCODE                                  the passcode (set as a sensitive variable)
//   KV_REST_API_URL / KV_REST_API_TOKEN            added by the Upstash Redis integration
//   (or UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN)
const crypto = require("crypto");

const STORE_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const STORE_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const PASS = process.env.INSP_PASSCODE || "";
const MAX_FAILS = 10;

async function redis(...cmd) {
  const r = await fetch(STORE_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${STORE_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify(cmd),
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}

const hash = s => crypto.createHash("sha256").update(String(s)).digest();
const samePass = given => crypto.timingSafeEqual(hash(given), hash(PASS));

const clean = it => ({
  id: String(it.id || "").slice(0, 40),
  title: String(it.title || "").slice(0, 80),
  url: String(it.url || "").slice(0, 2000),
  note: String(it.note || "").slice(0, 1000),
  category: String(it.category || "").slice(0, 40),
  added: Number(it.added) || Date.now(),
});

module.exports = async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  if (!PASS) return res.status(503).json({ error: "no-passcode" });
  const given = String(req.headers["x-passcode"] || "");
  const haveStore = !!(STORE_URL && STORE_TOKEN);

  try {
    const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || "unknown";
    const failKey = "insp:fail:" + ip;
    if (haveStore && (Number(await redis("GET", failKey)) || 0) >= MAX_FAILS)
      return res.status(429).json({ error: "too-many-tries" });
    if (!samePass(given)) {
      if (haveStore) { await redis("INCR", failKey); await redis("EXPIRE", failKey, 900); }
      return res.status(401).json({ error: "wrong-passcode" });
    }
    if (!haveStore) return res.status(503).json({ error: "no-store" });

    if (req.method === "GET") {
      const flat = (await redis("HGETALL", "insp:items")) || [];
      const items = [];
      for (let i = 0; i < flat.length; i += 2) { try { items.push(JSON.parse(flat[i + 1])); } catch {} }
      const c = await redis("GET", "insp:cats");
      return res.status(200).json({ items, cats: c ? JSON.parse(c) : null });
    }

    const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});

    if (req.method === "POST") {
      const args = [];
      for (const raw of (Array.isArray(body.items) ? body.items : []).slice(0, 1000)) {
        const it = clean(raw);
        if (it.id && it.url) args.push(it.id, JSON.stringify(it));
      }
      if (args.length) await redis("HSET", "insp:items", ...args);
      if (Array.isArray(body.cats)) {
        const cats = body.cats.filter(c => typeof c === "string").map(c => c.slice(0, 40)).slice(0, 100);
        await redis("SET", "insp:cats", JSON.stringify(cats));
      }
      return res.status(200).json({ ok: true });
    }

    if (req.method === "DELETE") {
      const ids = (Array.isArray(body.ids) ? body.ids : []).map(String).slice(0, 1000);
      if (ids.length) await redis("HDEL", "insp:items", ...ids);
      return res.status(200).json({ ok: true });
    }

    return res.status(405).json({ error: "method" });
  } catch (e) {
    return res.status(500).json({ error: "store" });
  }
};
