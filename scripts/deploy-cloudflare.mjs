import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { loadEnv } from "vite";

const env = {
  ...loadEnv("production", process.cwd(), ""),
  ...process.env,
};
const databaseId = env.CLOUDFLARE_D1_DATABASE_ID?.trim();

if (!databaseId || databaseId === "00000000-0000-4000-8000-000000000000") {
  console.error(
    "Set CLOUDFLARE_D1_DATABASE_ID in .env to the ID of your Cloudflare D1 database.",
  );
  process.exit(1);
}

if (!process.env.npm_execpath) {
  console.error("Run this script with `npm run deploy`.");
  process.exit(1);
}

function run(args) {
  const result = spawnSync(process.execPath, args, {
    cwd: process.cwd(),
    env,
    stdio: "inherit",
  });

  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

run([process.env.npm_execpath, "run", "build"]);
run([resolve("node_modules/wrangler/bin/wrangler.js"), "deploy"]);
