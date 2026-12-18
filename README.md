# Barbearia Rubaiyat

Site da Barbearia Rubaiyat (Osasco), em prévia: https://viniciusextremxd.github.io/barbearia-rubaiyat/

Um filme 3D conduzido pela rolagem. A navalha é a protagonista: ela atravessa a tela e o que corta vira a próxima
foto (toalha quente, navalha, corte). O resultado vem em seguida: a nota 5,0 do Google se levanta em aço. Depois a câmera entra no nome gravado na lâmina e a página fica clara, com serviços,
equipe, aplicativo e contato. No fim, três pontos de aço caem
num mapa de Osasco, cada um no lugar da sua unidade, e viram o ponto do letreiro.

## Rodar

```bash
npm install
npm run dev        # http://localhost:4340
npm run build      # gera dist/ para /barbearia-rubaiyat/ (outro endereço: BASE=/ npm run build)
npm run publicar   # gera e publica no branch gh-pages
```

## Onde está cada coisa

| Arquivo | O que é |
|---|---|
| `index.html` | todo o conteúdo: textos, preços, unidades, links de agendamento |
| `src/styles.css` | o visual; sem `html.is-live` é uma página comum, empilhada e legível |
| `src/film.ts` | o roteiro: onde a navalha, as fotos, o vapor e os pontos estão em cada momento |
| `src/stage.ts` | o palco: rolagem, capítulos, troca da página parada pelo filme |
| `src/scene.ts` | a cena em WebGL2 puro: fundo com foto, vapor e corte; aço, madeira e aço escovado |
| `src/shapes.ts`, `src/logo.json` | as peças: navalha feita por conta, letreiro e ponto com o contorno do logo (letra Anton) |
| `src/mapa.json`, `public/img/mapa*.webp` | as ruas e a posição das unidades, em metros; feitos por `scripts/mapa.mjs` |
| `src/nota.json`, `public/nota.svg` | o 5,0 em aço, com a letra Anton; feito por `scripts/nota.mjs` |

- `?filme` aceita desenhar sem placa de vídeo e expõe `__film.seek(x)` e `__film.close(q)` para testes.
- "Ver sem movimento", no rodapé, desliga o filme e fica lembrado.
- As fotos vêm do site atual e do Instagram da barbearia; as da parte "Instagram" abrem o post original.
- As ruas vêm do OpenStreetMap (crédito obrigatório, já no canto do mapa). Posição, endereço e nota de cada unidade vêm da
  ficha no Google Maps, lida em 18/12/2026: 1.024, 652 e 390 avaliações, todas com nota 5,0.
  O site diz "mais de mil", "mais de 650" e "mais de 390" para não envelhecer. Se a nota mudar, trocar na cena `#google`, no topo,
  nas unidades, em `src/nota.json` e em `public/nota.svg`.
- Não marcar essas notas nos dados estruturados (`aggregateRating`): o Google não aceita a empresa marcando a própria nota.

## Antes de ir para o endereço definitivo

- Confirmar com a barbearia: número da unidade Dionysia (Google e agenda dizem 350, que é o usado aqui; o
  site atual, 500 loja 8), hora de fechar (a agenda diz 20h; o Google, 21h), preços e uso das fotos.
- Tirar `<meta name="robots" content="noindex">` e trocar o endereço da capa (`og:image`).
- Ligar a medição (Google e Meta) que o site atual usa.
