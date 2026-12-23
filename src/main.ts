import { startFilm } from './film';

/* duas perguntas, o mesmo formato: em qual unidade agendar, e qual unidade avaliar */
for (const [ask, dialog] of [['[data-agendar]', '#agendar'], ['[data-avaliar]', '#avaliar']]) {
  const box = document.querySelector<HTMLDialogElement>(dialog)!;
  document.querySelectorAll(ask).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); box.showModal(); }));
  box.addEventListener('click', (e) => { const t = e.target as Element; if (t === box || t.closest('[data-fechar], a')) box.close(); });
}

/* o filme entra depois que a página parada já está na tela, sempre com movimento */
const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
const go = () => (idle ? idle(() => startFilm(), { timeout: 400 }) : setTimeout(startFilm, 80));
document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true });

/* contas do Google e da Meta: só no endereço definitivo */
if (import.meta.env.MODE === 'definitivo') { const medir = () => setTimeout(() => void import('./medicao'), 1200); document.readyState === 'complete' ? medir() : addEventListener('load', medir, { once: true }); }
