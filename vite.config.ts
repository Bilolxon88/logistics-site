import { defineConfig, loadEnv } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { nitro } from "nitro/vite";
import { sites } from "./scripts/vite/sites-vite-plugin";
import hosting from "./.openai/hosting.json";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const databaseId =
    process.env.CLOUDFLARE_D1_DATABASE_ID ??
    env.CLOUDFLARE_D1_DATABASE_ID ??
    "00000000-0000-4000-8000-000000000000";
  const isVercel = process.env.VERCEL === "1";

  return {
    plugins: [
      vinext(),
      sites({ mockAuth: false }),
      isVercel
        ? nitro()
        : cloudflare({
            viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
            inspectorPort: false,
            config: {
              main: "./worker/index.ts",
              compatibility_flags: ["nodejs_compat"],
              d1_databases: [
                {
                  binding: hosting.d1,
                  database_name: "logistics-mobility",
                  database_id: databaseId,
                },
              ],
            },
          }),
    ],
  };
});
