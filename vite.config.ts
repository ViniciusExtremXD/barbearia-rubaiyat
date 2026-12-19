import { defineConfig, type Plugin } from 'vite';
import { cpSync } from 'node:fs';

/* Duas saídas:
   - `npm run publicar`: a prévia, em /barbearia-rubaiyat/ no GitHub Pages, escondida do Google;
   - `npm run final`: o site de barbeariarubaiyat.com.br, na pasta final/ e em um .zip para a hospedagem. */
const SITE = 'https://barbeariarubaiyat.com.br/';

const definitivo = (): Plugin => ({
  name: 'definitivo',
  transformIndexHtml: {
    order: 'pre',
    handler(html) {
      const swap = (a: string | RegExp, b: string) => { if (!(typeof a === 'string' ? html.includes(a) : a.test(html))) throw new Error(`não achei no index.html: ${a}`); html = html.replace(a, () => b); };
      swap('<meta name="robots" content="noindex" />', `<link rel="canonical" href="${SITE}" />`);
      swap(/<meta property="og:image" content="[^"]+" \/>/, `<meta property="og:url" content="${SITE}" />\n    <meta property="og:image" content="${SITE}og.jpg" />\n    <meta name="twitter:card" content="summary_large_image" />`);
      const ld = html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)!, data = JSON.parse(ld[1]);
      for (const b of data['@graph']) Object.assign(b, { url: SITE, image: `${SITE}og.jpg` });
      html = html.replace(ld[1], () => JSON.stringify(data));
      return html;
    },
  },
  closeBundle() { cpSync('definitivo', 'final', { recursive: true }); },
});

export default defineConfig(({ command, mode }) => {
  const final = mode === 'definitivo';
  return {
    base: command === 'build' && !final ? process.env.BASE || '/barbearia-rubaiyat/' : '/',
    build: { target: 'es2022', outDir: final ? 'final' : 'dist', emptyOutDir: true },
    server: { port: 4340 },
    plugins: final ? [definitivo()] : [],
  };
});
