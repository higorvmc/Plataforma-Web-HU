import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// A porta 5173 precisa ser esta, porque o back-end só aceita requisições dela (CORS).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
});
