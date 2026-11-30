import { defineConfig } from 'vite';

// Three pages: the side panel, the toolbar popup, and the hidden offscreen page where Gemini Nano reads the ad in the background.
export default defineConfig({
  build: { rollupOptions: { input: { main: 'index.html', offscreen: 'offscreen.html', popup: 'popup.html' } } }
});
