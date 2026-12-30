import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const root = fileURLToPath(new URL('../../', import.meta.url));

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@shared': `${root}packages/web` },
    // Files in packages/web use this dashboard's copies of these
    dedupe: ['react', 'react-dom', 'react-router-dom', 'axios', 'lucide-react'],
  },
  server: { fs: { allow: [root] } },
});
