import { put, list, del } from "@vercel/blob";

const TOKEN = process.env.BLOB_READ_WRITE_TOKEN;
const MEMBERS_KEY = "members.json";

async function loadMembers() {
  if (!TOKEN) return [];
  const { blobs } = await list({ prefix: MEMBERS_KEY, token: TOKEN });
  const found = blobs.find((b) => b.pathname === MEMBERS_KEY);
  if (!found) return [];
  const res = await fetch(found.url, { cache: "no-store" });
  if (!res.ok) return [];
  const data = await res.json().catch(() => null);
  return Array.isArray(data?.members) ? data.members : [];
}

async function saveMembers(members) {
  await put(MEMBERS_KEY, JSON.stringify({ members }, null, 2), {
    access: "public",
    contentType: "application/json",
    addRandomSuffix: false,
    allowOverwrite: true,
    token: TOKEN,
  });
}

function json(res, status, obj) {
  res.status(status).json(obj);
}

export default async function handler(req, res) {
  if (!TOKEN) {
    return json(res, 500, { ok: false, error: "Blob storage is not configured" });
  }
  try {
    if (req.method === "GET") {
      const members = await loadMembers();
      return json(res, 200, { members });
    }

    if (req.method === "POST") {
      const body = typeof req.body === "string" ? JSON.parse(req.body || "{}") : (req.body || {});
      const name = String(body.name || "").trim().slice(0, 60);
      const role = String(body.role || "").trim().slice(0, 60);
      if (!name) return json(res, 400, { ok: false, error: "Name is required" });

      const members = await loadMembers();
      const now = new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

      // Edit existing member
      if (body.id) {
        const m = members.find((x) => x.id === body.id);
        if (!m) return json(res, 404, { ok: false, error: "Member not found" });
        m.name = name;
        m.role = role;
        if (body.photo && typeof body.photo === "string" && body.photo.startsWith("data:image/")) {
          const base64 = body.photo.split(",")[1];
          const buffer = Buffer.from(base64, "base64");
          const uploaded = await put(`photos/${m.id}.jpg`, buffer, {
            access: "public",
            contentType: "image/jpeg",
            addRandomSuffix: false,
            allowOverwrite: true,
            token: TOKEN,
          });
          m.photoUrl = uploaded.url;
          delete m.photo;
        }
        await saveMembers(members);
        return json(res, 200, { ok: true, member: m });
      }

      // New member - photo is required
      if (!body.photo || typeof body.photo !== "string" || !body.photo.startsWith("data:image/")) {
        return json(res, 400, { ok: false, error: "Photo is required" });
      }
      const id = "m" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const base64 = body.photo.split(",")[1];
      const buffer = Buffer.from(base64, "base64");
      const uploaded = await put(`photos/${id}.jpg`, buffer, {
        access: "public",
        contentType: "image/jpeg",
        addRandomSuffix: false,
        allowOverwrite: true,
        token: TOKEN,
      });
      const member = { id, name, role, photoUrl: uploaded.url, date: now };
      members.unshift(member);
      await saveMembers(members);
      return json(res, 200, { ok: true, member });
    }

    if (req.method === "DELETE") {
      const id = String(req.query.id || "");
      if (!id) return json(res, 400, { ok: false, error: "id is required" });
      const members = await loadMembers();
      const m = members.find((x) => x.id === id);
      const next = members.filter((x) => x.id !== id);
      await saveMembers(next);
      if (m?.photoUrl) {
        try { await del(m.photoUrl, { token: TOKEN }); } catch {}
      }
      return json(res, 200, { ok: true });
    }

    res.setHeader("Allow", "GET, POST, DELETE");
    return json(res, 405, { ok: false, error: "Method not allowed" });
  } catch (e) {
    console.error(e);
    return json(res, 500, { ok: false, error: String(e?.message || e) });
  }
}
