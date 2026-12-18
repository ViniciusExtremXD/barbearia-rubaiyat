import { defineConfig } from 'vite';
/* a prévia fica em /barbearia-rubaiyat/ no GitHub Pages */
export default defineConfig(({ command }) => ({ base: command === 'build' ? process.env.BASE || '/barbearia-rubaiyat/' : '/', build: { target: 'es2022' }, server: { port: 4340 } }));
