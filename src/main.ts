import { startFilm } from './film';

/* duas perguntas, o mesmo formato: em qual unidade agendar, e qual unidade avaliar */
for (const [ask, dialog] of [['[data-agendar]', '#agendar'], ['[data-avaliar]', '#avaliar']]) {
  const box = document.querySelector<HTMLDialogElement>(dialog)!;
  document.querySelectorAll(ask).forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); box.showModal(); }));
  box.addEventListener('click', (e) => { const t = e.target as Element; if (t === box || t.closest('[data-fechar], a')) box.close(); });
}

/* o filme entra depois que a página parada já está na tela; quem prefere sem
   movimento desliga no rodapé, e a escolha fica guardada */
const KEY = 'rubaiyat-parado', calm = document.querySelector<HTMLButtonElement>('[data-calm]')!;
let still = false; try { still = localStorage.getItem(KEY) === '1'; } catch { /* janela privada */ }
const offer = () => { calm.hidden = false; calm.textContent = still ? 'Ver com movimento' : 'Ver sem movimento'; calm.onclick = () => { try { still ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch { /* tudo bem */ } scrollTo(0, 0); location.reload(); }; };
const begin = () => { if (startFilm()) offer(); };
const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
if (still) offer(); else { const go = () => (idle ? idle(begin, { timeout: 400 }) : setTimeout(begin, 80)); document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }); }

/* contas do Google e da Meta: só no endereço definitivo */
if (import.meta.env.MODE === 'definitivo') { const medir = () => setTimeout(() => void import('./medicao'), 1200); document.readyState === 'complete' ? medir() : addEventListener('load', medir, { once: true }); }
