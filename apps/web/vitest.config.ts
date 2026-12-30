import { fileURLToPath } from 'node:url';
import { defineConfig, mergeConfig } from 'vitest/config';
import base from './vite.config';

// Shared code in packages/web has no packages of its own, so its imports are looked up here
const here = (name: string) => fileURLToPath(new URL(`./node_modules/${name}`, import.meta.url));
export default mergeConfig(base, defineConfig({
  resolve: { alias: Object.fromEntries(['react', 'react-dom', 'react-router-dom', 'axios', 'lucide-react'].map((name) => [name, here(name)])) },
  test: { environment: 'jsdom', include: ['tests/**/*.test.{ts,tsx}'], setupFiles: ['tests/setup.ts'], restoreMocks: true },
}));
