/* Confere final/ e empacota em um .zip para subir na hospedagem. */
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, statSync } from 'node:fs';
const html = readFileSync('final/index.html', 'utf8'), erros = [];
if (/noindex/.test(html)) erros.push('ainda tem noindex');
if (/github\.io|["(]\/barbearia-rubaiyat\//.test(html)) erros.push('ainda aponta para a prévia');
if (!/rel="canonical" href="https:\/\/barbeariarubaiyat\.com\.br\/"/.test(html)) erros.push('sem canonical');
for (const f of ['.htaccess', 'robots.txt', 'sitemap.xml', '404.html', 'og.jpg', 'icon.png']) if (!existsSync(`final/${f}`)) erros.push(`falta ${f}`);
if (erros.length) { console.error(erros.join('\n')); process.exit(1); }
const zip = 'rubaiyat-site-final.zip'; rmSync(zip, { force: true });
/* o tar do Windows sabe fazer .zip; em outro sistema, usa o zip */
const win = `${process.env.SystemRoot}\\System32\\tar.exe`;
if (existsSync(win)) execFileSync(win, ['-a', '-c', '-f', zip, '-C', 'final', '.']); else execFileSync('zip', ['-qr', `../${zip}`, '.'], { cwd: 'final' });
console.log(zip, Math.round(statSync(zip).size / 1024), 'KB');
