import { createServer } from "node:http";
import { DatabaseSync } from "node:sqlite";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { handleApi } from "../server/api.js";

const root = fileURLToPath(new URL("../", import.meta.url));
export function localDatabase(file) {
  if (file !== ":memory:") mkdirSync(dirname(file), { recursive: true });
  const sqlite = new DatabaseSync(file);
  sqlite.exec(
    "PRAGMA foreign_keys=ON; CREATE TABLE IF NOT EXISTS migrations(name TEXT PRIMARY KEY)",
  );
  for (const name of readdirSync(resolve(root, "drizzle"))
    .filter((n) => n.endsWith(".sql"))
    .sort()) {
    if (sqlite.prepare("SELECT name FROM migrations WHERE name=?").get(name))
      continue;
    sqlite.exec("BEGIN");
    try {
      sqlite.exec(readFileSync(resolve(root, "drizzle", name), "utf8"));
      sqlite.prepare("INSERT INTO migrations VALUES(?)").run(name);
      sqlite.exec("COMMIT");
    } catch (error) {
      sqlite.exec("ROLLBACK");
      throw error;
    }
  }
  function statement(query, values = []) {
    return {
      bind: (...args) => statement(query, args),
      first: () => sqlite.prepare(query).get(...values),
      all: () => ({ results: sqlite.prepare(query).all(...values) }),
      run: () => sqlite.prepare(query).run(...values),
    };
  }
  return {
    prepare: statement,
    close: () => sqlite.close(),
    batch(items) {
      sqlite.exec("BEGIN IMMEDIATE");
      try {
        for (const item of items) item.run();
        sqlite.exec("COMMIT");
      } catch (error) {
        sqlite.exec("ROLLBACK");
        throw error;
      }
    },
  };
}

export function serve(db) {
  const assets = Object.fromEntries(
    readdirSync(resolve(root, "public"))
      .filter((n) => /\.(svg|js|css|webp)$/.test(n))
      .map((n) => ["/" + n, n]),
  );
  const html =
    '<!doctype html><html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Logistics & Mobility · Dispetcher paneli</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/dashboard.css"><script type="module" src="/dispatch.js"></script></head><body><div id="app"><p role="status">Logistics & Mobility yuklanmoqda…</p></div></body></html>';
  return createServer(async (req, res) => {
    try {
      const url = new URL(req.url, "http://" + req.headers.host);
      if (url.pathname.startsWith("/api/")) {
        const chunks = [];
        let bytes = 0;
        for await (const chunk of req) {
          bytes += chunk.length;
          if (bytes > 8192) {
            res.writeHead(413, { "Content-Type": "application/json" });
            res.end(JSON.stringify({ error: "So‘rov juda katta." }));
            return;
          }
          chunks.push(chunk);
        }
        const request = new Request(url, {
          method: req.method,
          headers: req.headers,
          body: chunks.length ? Buffer.concat(chunks) : undefined,
        });
        const response = await handleApi(request, db);
        res.writeHead(response.status, Object.fromEntries(response.headers));
        res.end(await response.text());
        return;
      }
      const asset = assets[url.pathname];
      if (asset && Object.hasOwn(assets, url.pathname)) {
        const type = asset.endsWith(".js")
          ? "text/javascript"
          : asset.endsWith(".css")
            ? "text/css"
            : asset.endsWith(".webp")
              ? "image/webp"
              : "image/svg+xml";
        res.writeHead(200, { "Content-Type": type + "; charset=utf-8" });
        res.end(readFileSync(resolve(root, "public", asset)));
        return;
      }
      const pagePath = url.pathname.replace(/\/$/, "") || "/";
      if (!["/", "/panel", "/yuklar", "/avtopark", "/xarita", "/tahlil"].includes(pagePath)) {
        res.writeHead(404);
        res.end("Sahifa topilmadi");
        return;
      }
      res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
      res.end(html);
    } catch {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ error: "Server xatosi." }));
    }
  });
}
if (
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url)
) {
  const db = localDatabase(
    resolve(root, process.env.DATABASE_PATH || "data/logistics.sqlite"),
  );
  const port = Number(process.env.PORT || 4178);
  serve(db).listen(port, "127.0.0.1", () =>
    console.log("Logistics & Mobility: http://127.0.0.1:" + port),
  );
}
