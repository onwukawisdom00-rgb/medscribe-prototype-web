import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The website calls "/api/..." on its own address. Vite passes those on to the backend
// on this computer, so a phone only ever needs the website's address.
const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const api = { '/api': { target: env.API_URL || 'http://localhost:3001', changeOrigin: true } };

export default defineConfig({
  plugins: [react()],
  server: { host: true, port: 5173, proxy: api },
  preview: { host: true, port: 4173, proxy: api },
});
