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

A sessão principal trata da app web (Windows + browser do telemóvel, incl. PWA).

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

- **D1 Caminho:** REVOGADO por D4 (ver abaixo).
- **D2 Android:** REVOGADO por D4.
- **D3 iOS:** PWA por agora. App nativa iOS só avança com nova decisão
  (AltStore PAL a 1,50€/ano vs conta Apple Developer a 99€/ano; ambas precisam
  de build no CI sem Mac).
- **D4 (dez/2026, mais recente): APK/Capacitor REMOVIDO.** O utilizador mudou
  de ideias: fica só a **web app em todas as plataformas** (Windows, Android e
  iOS via browser + PWA instalável), por ser mais fácil de manter. Todo o
  trabalho Capacitor/APK (scaffolding, botão back, fixes de reconexão mobile)
  foi revertido; o código completo fica no histórico git (commits `60d3a55` a
  `495ee20`).
- Nota: o telemóvel principal do utilizador é iPhone.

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

### Como refazer o APK Android (nota, dez/2026)

Se um dia for preciso voltar a ter app Android instalável por APK, os passos
validados foram (tudo existiu e funcionou — código no histórico git, commits
`60d3a55` a `495ee20`):

1. **Toolchain** (portátil, sem admin): JDK Temurin 21 e Android SDK em
   `D:\Pessoal\tools` (ainda lá estão em dez/2026; se foram apagados,
   reinstalar — Capacitor 9 exige Java 21 e compileSdk 37).
2. `cd client && npm install @capacitor/core @capacitor/cli @capacitor/android @capacitor/app`
3. `npx cap init "Continental" "pt.cristriano.continental" --web-dir dist`
   (bundle local, SEM `server.url`).
4. `client/.env.mobile` com `VITE_SERVER_URL=https://continental-game-mp.onrender.com`
   + script `build:mobile` (`vite build --mode mobile`) — dentro da WebView o
   hostname é localhost, não se pode derivar o URL do servidor.
5. `npx cap add android`, depois build: `npm run build:mobile`, `npx cap sync android`,
   `gradlew.bat assembleDebug` (escrever `sdk.dir` em `android/local.properties`
   com barras PARA A FRENTE: `sdk.dir=D:/Pessoal/tools/android-sdk`).
6. **CORS**: adicionar `https://localhost` ao `CLIENT_ORIGIN` na Render
   (já foi adicionado em dez/2026 — verificar se continua lá).
7. Ícones/splash: `client/resources/icon.png` (1024, transparente) + 
   `npx capacitor-assets generate --android --iconBackgroundColor "#010809" ...`
8. Testes de device: emulador MuMuPlayer no PC (ADB em `127.0.0.1:16384`);
   atenção — toques sintéticos por ADB têm coordenadas erradas no MuMu
   (usar teclado/TAB ou rato real na janela).

**Fixes de reconexão mobile descobertos na validação** (no commit `495ee20`,
revertidos com a remoção — reaplicar se o APK voltar): (1) token do lugar em
`localStorage` no nativo (sessionStorage morre com o processo Android);
(2) takeover no `reconnect_room` do servidor quando o cliente envia flag
`native` (o socket antigo só é detetado morto no ping timeout ~45s).
