/* Medição da barbearia, só na versão definitiva (vite build --mode definitivo).
   São as mesmas contas do site antigo. Carrega depois da página, para não
   atrasar nada. O contêiner GTM-KQHQMFB ficou de fora: está vazio. */
type Janela = Window & { dataLayer: unknown[]; gtag: (...a: unknown[]) => void; fbq?: unknown; _fbq?: unknown };
const w = window as unknown as Janela;
const GA = 'G-KPMZB49MY3', ADS = 'AW-333934924', GTM = 'GTM-NJ89DRK7', PIXEL = '542955337614789';
/* no site antigo, este rótulo contava o clique nos botões de agendar */
const AGENDAR = `${ADS}/R57hCNawuosZEMzinZ8B`;

const load = (src: string) => { const s = document.createElement('script'); s.async = true; s.src = src; document.head.append(s); };

w.dataLayer = w.dataLayer || [];
w.gtag = function () { w.dataLayer.push(arguments); }; // o gtag lê o objeto arguments, não uma lista
w.gtag('js', new Date()); w.gtag('config', GA); w.gtag('config', ADS);
load(`https://www.googletagmanager.com/gtag/js?id=${GA}`);
w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
load(`https://www.googletagmanager.com/gtm.js?id=${GTM}`);

/* a fila do pixel, como no código da Meta: guarda as chamadas até o script chegar */
type Fbq = { (...a: unknown[]): void; callMethod?: (...a: unknown[]) => void; queue: unknown[]; push: unknown; loaded: boolean; version: string };
const fbq = function (...a: unknown[]) { fbq.callMethod ? fbq.callMethod(...a) : fbq.queue.push(a); } as Fbq;
fbq.queue = []; fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; w.fbq = w._fbq = fbq;
load('https://connect.facebook.net/en_US/fbevents.js');
fbq('init', PIXEL); fbq('track', 'PageView');

/* cliques que valem: escolher a unidade na agenda, WhatsApp, rota, avaliar, aplicativo */
document.addEventListener('click', (e) => {
  const a = (e.target as Element).closest?.('a[href]') as HTMLAnchorElement | null; if (!a) return;
  const h = a.href, unidade = /h9vl/.test(h) ? 'Salém Bechara' : /vpyn/.test(h) ? 'Santo Antônio' : /wtde/.test(h) ? 'Dionysia' : undefined;
  if (h.includes('appbarber.com.br')) { w.gtag('event', 'agendar', { unidade }); w.gtag('event', 'conversion', { send_to: AGENDAR }); fbq('track', 'Schedule', { content_name: unidade }); }
  else if (h.includes('wa.me')) { w.gtag('event', 'whatsapp'); fbq('track', 'Contact'); }
  else if (h.includes('google.com/maps')) w.gtag('event', 'como_chegar');
  else if (h.includes('writereview')) w.gtag('event', 'avaliar_google');
  else if (h.includes('play.google.com') || h.includes('apps.apple.com')) w.gtag('event', 'aplicativo');
}, { capture: true });
export {};
