import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Root base '/' works seamlessly for user GitHub Pages (nebaml2028.github.io)
// and custom DNS domains configured later via public/CNAME.
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          three: ['three'],
        },
      },
    },
  },
});
