import { startFilm } from './film';

/* agendar: a pergunta é só em qual unidade */
const book = document.querySelector<HTMLDialogElement>('.book')!;
document.querySelectorAll('[data-agendar]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); book.showModal(); }));
book.addEventListener('click', (e) => { const t = e.target as Element; if (t === book || t.closest('[data-fechar], a')) book.close(); });

/* o filme entra depois que a página parada já está na tela; quem prefere sem
   movimento desliga no rodapé, e a escolha fica guardada */
const KEY = 'rubaiyat-parado', calm = document.querySelector<HTMLButtonElement>('[data-calm]')!;
let still = false; try { still = localStorage.getItem(KEY) === '1'; } catch { /* janela privada */ }
const offer = () => { calm.hidden = false; calm.textContent = still ? 'Ver com movimento' : 'Ver sem movimento'; calm.onclick = () => { try { still ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, '1'); } catch { /* tudo bem */ } scrollTo(0, 0); location.reload(); }; };
const begin = () => { if (startFilm()) offer(); };
const idle = (window as Window & { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
if (still) offer(); else { const go = () => (idle ? idle(begin, { timeout: 400 }) : setTimeout(begin, 80)); document.readyState === 'complete' ? go() : addEventListener('load', go, { once: true }); }
