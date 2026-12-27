import { getStore } from "@netlify/blobs";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { createHmac, timingSafeEqual } from "node:crypto";

export const config = {
  path: "/api/*",
  rateLimit: { windowLimit: 60, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

// Reject fabricated session cookies before retrieving any ledger data.
// Flask still validates the underlying token and expiry against SQLite.
function sign(token) {
  return createHmac("sha256", process.env.JOB_TOKEN)
    .update("session:" + token)
    .digest("hex");
}

function sessionCookie(req) {
  const match = req.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)__Host-nexo=([A-Za-z0-9_-]{54})\.([a-f0-9]{64})(?:;|$)/);
  if (
    !match ||
    !timingSafeEqual(Buffer.from(match[2]), Buffer.from(sign(match[1])))
  )
    return "";
  return "__Host-nexo=" + match[1];
}

function invoke(event, folder) {
  return new Promise((resolve, reject) => {
    const child = execFile(
      "./server/bin/python3.12",
      ["-B", "server/bridge.py"],
      {
        env: {
          DATA_DIR: folder,
          URL: process.env.URL,
          NEXO_INVITE: process.env.NEXO_INVITE,
          EB_REDIRECT: process.env.EB_REDIRECT,
          EB_APP_ID: process.env.EB_APP_ID,
          EB_KEY: process.env.EB_KEY,
          PATH: join(process.cwd(), "server/bin") + ":" + process.env.PATH,
        },
        maxBuffer: 10 * 1024 ** 2,
        timeout: 52000,
      },
      (error, stdout, stderr) => {
        if (error) {
          console.error(
            "Server failure",
            error.code,
            stderr.split("\n").at(-2)?.split(":")[0].slice(0, 50),
          );
          reject(new Error("Backend unavailable"));
        } else resolve(stdout);
      },
    );
    child.stdin.on("error", reject);
    child.stdin.end(JSON.stringify(event));
  });
}

export default async function api(req, context) {
  const url = new URL(req.url);
  if (
    !process.env.NEXO_INVITE ||
    !process.env.JOB_TOKEN ||
    url.origin !== process.env.URL ||
    !url.pathname.startsWith("/api/")
  )
    return new Response(null, { status: 403 });
  const maintenance = url.pathname === "/api/maintenance";
  if (
    maintenance &&
    (!process.env.JOB_TOKEN ||
      req.headers.get("authorization") !== "Bearer " + process.env.JOB_TOKEN)
  )
    return new Response(null, { status: 403 });
  if (!["GET", "POST"].includes(req.method))
    return new Response(null, { status: 405 });
  const cookie = sessionCookie(req);
  const auth =
    req.method === "POST" &&
    ["/api/register", "/api/login"].includes(url.pathname);
  if (
    auth &&
    (req.headers.get("x-nexo") !== "1" ||
      !req.headers.get("content-type")?.startsWith("application/json"))
  )
    return new Response(null, { status: 403 });
  if (!maintenance && !cookie && !auth) {
    if (url.pathname === "/api/me" && req.method === "GET")
      return Response.json(
        { name: "", configured: false, private: true, uploadMB: 3 },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    return new Response(null, { status: 401 });
  }
  const store = getStore({ name: "private-ledger", consistency: "strong" });
  const current = await store.getWithMetadata("ledger", {
    type: "arrayBuffer",
  });
  const folder = await mkdtemp(join(tmpdir(), "ledger-"));
  try {
    const file = join(folder, "ledger.db");
    const original = current && Buffer.from(current.data);
    if (original) await writeFile(file, original, { mode: 0o600 });
    if (maintenance && original) {
      const day = Math.floor(Date.now() / 86400000);
      const slot = "backup-" + (day % 7);
      const backup = await store.getMetadata(slot);
      if (backup?.metadata.day !== day)
        await store.set(slot, original, { metadata: { day } });
    }
    const result = JSON.parse(
      await invoke(
        {
          maintenance,
          path: url.pathname + url.search,
          method: req.method,
          headers: Object.fromEntries(
            ["cookie", "content-type", "x-nexo"].map((k) => [
              k,
              k === "cookie" ? cookie : req.headers.get(k) || "",
            ]),
          ),
          ip: context.ip,
          body: Buffer.from(await req.arrayBuffer()).toString("base64"),
        },
        folder,
      ),
    );
    // Commit before issuing cookies or acknowledging a write. Concurrent
    // requests must never replace a newer snapshot with a stale one.
    const updated = await readFile(file);
    if (!original || !updated.equals(original)) {
      const condition = current
        ? { onlyIfMatch: current.etag }
        : { onlyIfNew: true };
      const saved = await store.set("ledger", updated, condition);
      if (!saved.modified) {
        if (result.pendingSession) {
          await invoke({ revoke: result.pendingSession }, folder);
          return Response.redirect(url.origin + "/?bank=error", 303);
        }
        return new Response(null, { status: 409 });
      }
    }
    const headers = new Headers(result.headers);
    const setCookie = headers.get("set-cookie");
    if (setCookie)
      headers.set(
        "set-cookie",
        setCookie.replace(
          /^__Host-nexo=([A-Za-z0-9_-]{54});/,
          (_, token) => "__Host-nexo=" + token + "." + sign(token) + ";",
        ),
      );
    headers.delete("content-length");
    return new Response(
      result.body ? Buffer.from(result.body, "base64") : null,
      { headers, status: result.status },
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
