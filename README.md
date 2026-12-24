# Fable Dragons

Roguelite de ação visto de cima: você nasce filhote com uma cabeça e termina ancião com três. JavaScript puro, Canvas 2D e WebAudio; sem dependências, build ou assets. Criado em 2026-12-24.

## Abrir

`open index.html` (funciona direto do disco, sem servidor).

## Controles

| Tecla | Ação |
| --- | --- |
| WASD ou setas | mover |
| Mouse / clique esquerdo | mirar / soprar com todas as cabeças |
| Espaço | bote: atravessa golpes, morde, quebra a guarda do cavaleiro |
| Shift ou E | voar e pousar (a partir de Jovem); o pouso causa impacto |
| Q ou clique direito | Juízo, com a barra cheia |
| 1, 2, 3 | escolher poder |
| Esc ou P / M | pausar / silenciar |

## Regras

- **Evolução:** Filhote (1 cabeça), Jovem (2, nível 4), Adulto (3, após Nevasca), Ancião (após Cinzal). Vencer Nocthar encerra a partida. Os rivais chegam nos níveis 8, 12 e 16.
- **Cabeça nova:** nasce com o elemento mais comido desde a última evolução. O inimigo solta o elemento da região onde surgiu; no centro é sorteado.
- **Reações:** gelo + fogo = Vapor; queimando + raio = Plasma; congelado + raio = Estilhaço.
- **Voo:** evita corpo a corpo, chuva e investida, mas não flechas, orbes e virotes.
- A melhor caçada fica no `localStorage`.

## Arquivos

- `js/config.js`: números, biomas, chefes, poderes e pose das cabeças
- `js/sim.js`: regras, sem DOM
- `js/dragon.js`: desenho do dragão, usado também pelos chefes
- `js/render.js`, `js/audio.js`, `js/main.js`: mundo e efeitos, som, entrada e telas

## Testes

```sh
node test/bot.mjs 9        # um bot joga 9 partidas inteiras, para balanceamento
PW=/caminho/playwright-core node test/browser.mjs /tmp/telas   # navegador real, com capturas
```

`CHROME` aponta para um executável do Chromium, se o Playwright não achar o dele.
