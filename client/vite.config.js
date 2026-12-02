import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The API port comes from the root .env so the proxy follows it (default 3000).
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '..', '');
  return {
    plugins: [react()],
    server: { port: 5173, proxy: { '/api': `http://localhost:${env.PORT ?? 3000}` } }
  };
});
