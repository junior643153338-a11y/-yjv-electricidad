import { getStore } from "@netlify/blobs";
import { execFile } from "node:child_process";
import { mkdtemp, readFile, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

export const config = { path: "/api/*" };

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
              req.headers.get(k) || "",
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
      if (!saved.modified) return new Response(null, { status: 409 });
    }
    const headers = new Headers(result.headers);
    headers.delete("content-length");
    return new Response(
      result.body ? Buffer.from(result.body, "base64") : null,
      { headers, status: result.status },
    );
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}
