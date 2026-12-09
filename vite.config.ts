/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// base "./": funciona em https://<usuario>.github.io/<repositorio>/ sem configurar o nome do repositório.
export default defineConfig({
  base: "./",
  plugins: [react(), tailwindcss()],
  worker: { format: "es" },
  build: { chunkSizeWarningLimit: 2000 },
  test: { include: ["testes/**/*.test.ts"], environment: "node", testTimeout: 120000 },
});
