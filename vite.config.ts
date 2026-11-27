import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";
import { sites } from "./scripts/vite/sites-vite-plugin";
import hosting from "./.openai/hosting.json";

export default defineConfig({
  plugins: [
    vinext(),
    sites({ mockAuth: false }),
    cloudflare({
      viteEnvironment: { name: "rsc", childEnvironments: ["ssr"] },
      inspectorPort: false,
      config: {
        main: "./worker/index.ts",
        compatibility_flags: ["nodejs_compat"],
        d1_databases: [
          {
            binding: hosting.d1,
            database_name: "logistics-mobility",
            database_id: "00000000-0000-4000-8000-000000000000",
          },
        ],
      },
    }),
  ],
});
