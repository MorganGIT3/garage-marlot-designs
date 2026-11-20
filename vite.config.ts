import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, type PluginOption } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

const here = path.dirname(fileURLToPath(import.meta.url));

// `npm run dev:https` (mode « https ») sert l'app en HTTPS sur le réseau local :
// le micro et l'appareil photo du téléphone exigent HTTPS.
export default defineConfig(({ mode }) => {
  const plugins: PluginOption[] = [react(), tailwindcss()];
  if (mode === "https") plugins.push(basicSsl());
  return {
    plugins,
    resolve: {
      alias: {
        "@": path.resolve(here, "src"),
        "@shared": path.resolve(here, "supabase/functions/_shared"),
      },
    },
    server: { host: true, port: 5173 },
    preview: { host: true, port: 4173 },
    build: {
      target: "es2022",
      chunkSizeWarningLimit: 1800,
    },
  };
});
