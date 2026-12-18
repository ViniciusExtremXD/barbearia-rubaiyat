# Barbearia Rubaiyat

Site da Barbearia Rubaiyat (Osasco), em prévia: https://viniciusextremxd.github.io/barbearia-rubaiyat/

Um filme 3D conduzido pela rolagem. A navalha é a protagonista: ela atravessa a tela e o que corta vira a próxima
foto (toalha quente, navalha, corte). Depois a câmera entra no nome gravado na lâmina e a página fica clara, com serviços,
equipe, aplicativo e contato. No fim, três pontos de aço marcam as três unidades e viram o ponto do letreiro.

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

- `?filme` aceita desenhar sem placa de vídeo e expõe `__film.seek(x)` e `__film.close(q)` para testes.
- "Ver sem movimento", no rodapé, desliga o filme e fica lembrado.
- As fotos vêm do site atual e do Instagram da barbearia.

## Antes de ir para o endereço definitivo

- Confirmar com a barbearia: número da unidade Dionysia (a agenda diz 350; o site atual, 500 loja 8), preços e uso das fotos.
- Tirar `<meta name="robots" content="noindex">` e trocar o endereço da capa (`og:image`).
- Ligar a medição (Google e Meta) que o site atual usa.
