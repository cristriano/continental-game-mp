# To-do / ideias futuras

## Toggle de idioma PT-PT / EN-US — ADIADO
Motivo: por agora só há jogadores PT. Retomar quando houver jogadores EN.
O preview de avaliação foi removido; o conteúdo está no commit `37eb1e7`
(`client/public/preview-idioma.html`) e pode ser restaurado daí.

### Inventário do que precisa de tradução (esforço estimado)
- Interface do cliente (~100 textos: homepage, lobby, barra, mesa, botões,
  pop-ups, toasts): ~1–2 h
- Texto do ecrã Regras (longo, precisa de aprovação do utilizador): ~1 h
- Log e erros do servidor: as mensagens são geradas no servidor; para mudarem
  de idioma é preciso refactor — servidor passa a enviar chaves + parâmetros
  e cada cliente renderiza na sua língua: ~3–4 h
- Toggle + persistência (botão PT/EN na barra, localStorage): ~30 min

### Decisões pendentes (D1–D6) com recomendação
- **D1 Âmbito do EN:** (a) só interface, log fica em PT / (b) tudo incluindo
  log e erros / (c) servidor envia PT e EN e cada cliente escolhe.
  Recomendação: **(b)** — único que fica coerente a 100%.
- **D2 Termos do jogo em EN:** Trio → Set, Sequência → Run, monte → deck,
  descarte → discard, mão → round, abrir → open, pegar → draw, multa → penalty.
  Recomendação: aceitar a proposta (ou indicar termos alternativos).
- **D3 Códigos das rondas (TT, TS, SS…):** manter T/S nos dois idiomas
  (em EN Set e Sequence começam ambos por S). Recomendação: manter T/S.
- **D4 Onde vive o toggle:** botão PT/EN na barra de topo (homepage e jogo),
  escolha guardada por dispositivo (localStorage), predefinição PT-PT.
  Recomendação: sim, assim.
- **D5 Idiomas misturados na mesma sala:** cada jogador vê o jogo na SUA
  língua (toggle por dispositivo). Recomendação: confirmar que é o comportamento
  desejado.
- **D6 Quem escreve as traduções EN:** (a) eu redijo e o utilizador aprova antes
  de publicar / (b) o utilizador fornece os textos. Recomendação: (a).

## Apps móveis (iOS / Android) — avaliação (dez/2026)

Trabalhado numa sessão fork (ver `FORK-MOBILE-PROMPT.md`). A sessão principal
fica para a app web (Windows + browser do telemóvel).

### Opções avaliadas

| Via | Mac? | Conta Apple | Custo | Notas |
|---|---|---|---|---|
| PWA ("Adicionar ao ecrã principal") | não | nenhuma | 0€ | ~meio dia; no iOS tem restrições (armazenamento, push só iOS 16.4+) |
| Capacitor (app nativa com a web dentro) | não p/ Android; iOS precisa Mac ou CI | grátis p/ APK; iOS precisa Apple ID | Android 0€ (APK direto); iOS 99€/ano p/ loja | ~2–4 dias; backend Render mantém-se, cross-play com a web |
| Apple ID grátis + build na cloud (GitHub Actions / Codemagic) | não | grátis | 0€ | app caduca de 7 em 7 dias; máx. 3 dispositivos |
| AltStore PAL (marketplace UE, disponível em PT) | não (build no CI) | grátis p/ instalar | 1,50€/ano por telemóvel (taxa Apple) | .ipa tem de ser submetido e aprovado no marketplace |
| React Native (reescrita) | — | — | semanas | não recomendado |

Fontes verificadas em dez/2026: AltStore PAL (1,50€/ano, sem expiração de 7 dias,
sem computador); Apple ID grátis (Personal Team) caduca a 7 dias; Ionic Appflow
descontinuado para novos utilizadores (fev/2025); builds iOS sem Mac via
GitHub Actions (runner macOS) ou Codemagic (500 min/mês grátis).

### Decisões do utilizador (dez/2026)

- **D1 Caminho:** recomendação aceite como base de trabalho — Capacitor para
  Android (APK) + PWA no iOS; iOS nativo fica em standby.
- **D2 Android:** APK direto grátis (sem Play Store por agora; Play Store = 25€
  uma vez, só se houver publicação pública).
- **D3 iOS:** PWA por agora. App nativa iOS só avança com nova decisão
  (AltStore PAL a 1,50€/ano vs conta Apple Developer a 99€/ano; ambas precisam
  de build no CI sem Mac).
- Nota: o telemóvel principal do utilizador é iPhone; testar o APK exige um
  dispositivo Android (a confirmar com o utilizador na fork).

### Factos técnicos críticos para a app mobile

- `client/src/socket.js` deriva `http://localhost:3001` quando o hostname é
  localhost — dentro da WebView do Capacitor isso está ERRADO. O build mobile
  tem de ser feito com `VITE_SERVER_URL=https://continental-game-mp.onrender.com`.
- CORS do servidor (`server/src/server.js`): allowlist por `CLIENT_ORIGIN`
  (vírgulas). A app Capacitor serve de `https://localhost` (Android) e
  `capacitor://localhost` (iOS) — essas origens têm de ser adicionadas ao
  `CLIENT_ORIGIN` na Render ou a app é bloqueada.
- O backend mantém-se igual: quem joga na app e na web joga na mesma sala.
- A app já usa `env(safe-area-inset-*)` (notch) e WebSockets (funcionam em WebView).
