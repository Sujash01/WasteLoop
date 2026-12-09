import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';

const target = process.env.VITE_API_TARGET || 'http://localhost:3000';
export default defineConfig({
  plugins: [react(), tailwind()],
  server: { proxy: {
    '/api': { target }, '/media': { target },
    '/socket.io': { target, ws: true }
  } }
});
