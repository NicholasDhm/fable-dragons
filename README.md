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
- **Poder de cada dragão:** com 2 ou 3 cabeças, a combinação dá um poder próprio (`FD.FORMS` em `js/powers.js`), que fica mais forte no Ancião.
- **Cartas:** "Poder" muda o jeito de jogar, "Atributo" só aumenta números. Toda escolha traz pelo menos duas de poder.
- **Nevasca:** fecha uma arena de gelo; a investida dela contra um pilar a atordoa.
- **Cinzal:** suga tudo e se cura comendo soldados (até 3 por vez); dano suficiente durante a sucção o atordoa.
- **Nocthar:** perde uma cabeça com 66% e com 33% de vida, e ela segue lutando sozinha; apaga a luz e aparece nas suas costas.
- **Álbum:** os 10 dragões de três cabeças. Clicar em um inicia um treino com ele; treino não conta como descoberta.
- **Voo:** evita corpo a corpo, chuva e investida, mas não flechas, orbes e virotes.
- A melhor caçada e o álbum ficam no `localStorage`.

## Arquivos

- `js/config.js`: números, biomas, chefes, poderes e pose das cabeças
- `js/sim.js`: regras, sem DOM
- `js/powers.js`, `js/bosses.js`: poderes das combinações e cartas, golpes próprios dos chefes
- `js/dragon.js`: desenho do dragão, usado também pelos chefes
- `js/render.js`, `js/render_powers.js`, `js/audio.js`, `js/main.js`: mundo e efeitos, som, entrada e telas

## Testes

```sh
node test/bot.mjs 9        # um bot joga 9 partidas inteiras, para balanceamento
node test/powers.mjs       # cada combinação, carta e mecânica de chefe
PW=/caminho/playwright-core node test/browser.mjs /tmp/telas   # navegador real, com capturas
PW=/caminho/playwright-core node test/browser_powers.mjs /tmp/telas   # desenha todos os poderes e chefes
```

`CHROME` aponta para um executável do Chromium, se o Playwright não achar o dele.
