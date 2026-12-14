import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The backend only allows requests from this exact address (CLIENT_URL),
    // so fail loudly instead of silently moving to another port.
    strictPort: true,
  },
});
