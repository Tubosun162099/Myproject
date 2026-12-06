// Saves and loads the shelf: one private JSON file in Vercel Blob.
// Every request must carry the passcode set in the SHELF_PASSCODE env var.
import { get, put } from "@vercel/blob";
import { timingSafeEqual, createHash } from "node:crypto";

const FILE = "shelf/sites.json";
const MAX_BYTES = 2_000_000;

function passOk(given) {
  const want = process.env.SHELF_PASSCODE || "";
  if (!want || typeof given !== "string") return false;
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(want).digest();
  return timingSafeEqual(a, b);
}

function clean(s) {
  const url = String(s?.url || "");
  if (!/^https:\/\//i.test(url)) return null;
  return {
    id: String(s.id || "").slice(0, 40),
    url: url.slice(0, 2000),
    name: String(s.name || "").slice(0, 120),
    note: String(s.note || "").slice(0, 1000),
    tags: Array.isArray(s.tags) ? s.tags.map((t) => String(t).slice(0, 40)).slice(0, 20) : [],
    fav: !!s.fav,
    added: Number(s.added) || Date.now(),
  };
}

async function readBody(req) {
  if (req.body && typeof req.body === "object") return req.body;
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > MAX_BYTES) throw new Error("too_big");
    chunks.push(c);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8") || "{}");
}

export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  if (!process.env.SHELF_PASSCODE) return res.status(500).json({ error: "SHELF_PASSCODE is not set" });
  if (!passOk(req.headers["x-passcode"])) return res.status(401).json({ error: "Wrong passcode" });
  if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).json({ error: "no_storage" });

  try {
    if (req.method === "GET") {
      const r = await get(FILE, { access: "private", useCache: false });
      if (!r) return res.status(200).json({ sites: [] });
      const text = await new Response(r.stream).text();
      const data = JSON.parse(text || "{}");
      return res.status(200).json({ sites: Array.isArray(data.sites) ? data.sites : [] });
    }
    if (req.method === "PUT") {
      const body = await readBody(req);
      if (!Array.isArray(body.sites)) return res.status(400).json({ error: "Expected { sites: [] }" });
      const sites = body.sites.map(clean).filter(Boolean).slice(0, 5000);
      await put(FILE, JSON.stringify({ sites, savedAt: Date.now() }), {
        access: "private",
        addRandomSuffix: false,
        allowOverwrite: true,
        contentType: "application/json",
      });
      return res.status(200).json({ ok: true, count: sites.length });
    }
    res.setHeader("Allow", "GET, PUT");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (e) {
    if (e?.message === "too_big") return res.status(413).json({ error: "Too much data" });
    console.error(e);
    return res.status(500).json({ error: "Storage error" });
  }
}
