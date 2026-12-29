# PROMPT PARA A FORK — App mobile Continental (PWA + Capacitor/APK Android)

> Cole todo o texto abaixo (da linha "## Contexto" até ao fim) como primeira
> mensagem na sessão fork. Apaga este bloco de instruções antes de colar.

## Contexto

Estás a trabalhar no projeto **Continental Multiplayer**, um jogo de cartas
multijogador (jogo "Continental"/Conquián) em `D:\Pessoal\projects\continental-game-mp`
(Git Bash: `/d/Pessoal/projects/continental-game-mp`). Lê primeiro o `AGENTS.md`
da raiz do repo — tem todas as convenções, comandos e notas técnicas, e é
carregado automaticamente, mas confirma que o leste.

Estado atual: a **app web está madura e em produção** — frontend React 19 + Vite 8
na Vercel (`https://continental-game-mp.vercel.app`), backend Node + Socket.IO na
Render (`https://continental-game-mp.onrender.com`), regras partilhadas em
`shared/`. O utilizador testa em iPhone (Safari) e Windows (Chrome) e aprova
mudanças visuais por screenshots. O servidor é autoritativo; salas em memória.

**Esta sessão fork é SÓ para a app mobile.** A app web (Windows + browser do
telemóvel) continua a ser trabalhada na sessão principal — não faças mudanças de
layout/comportamento da web aqui salvo o estritamente necessário para a app mobile
(e nesse caso coordena: avisa o utilizador que a mudança afeta também a web).

## Objetivo desta sessão

1. **PWA** — tornar a app web instalável ("Adicionar ao ecrã principal") em iOS e
   Android: `manifest.webmanifest`, ícones (192/512, maskable), meta tags iOS
   (`apple-mobile-web-app-capable`, `apple-touch-icon`, `theme-color` com o verde-azulado
   escuro do tema), service worker mínimo. **Cuidado no service worker:**
   nunca cachear pedidos `/socket.io/` nem `/api/` (network-only); cachear apenas
   assets estáticos. `display: standalone`.
2. **Capacitor → APK Android** — embrulhar a app web numa app Android instalável
   por APK direto (sem Play Store). Build local no PC Windows do utilizador.
3. **iOS nativo: STANDBY.** Não avances sem nova decisão explícita do utilizador
   (opções avaliadas em `TODO.md`: AltStore PAL a 1,50€/ano/telemóvel com build no
   CI, vs conta Apple Developer a 99€/ano; ambas sem Mac nosso, via GitHub Actions
   ou Codemagic).

## Decisões já tomadas pelo utilizador (não reabrir sem motivo)

- Caminho: Capacitor para Android + PWA no iOS; iOS nativo em standby.
- Android: APK direto grátis (Play Store só se um dia houver publicação pública — 25€ uma vez).
- iOS: PWA por agora.
- O backend na Render **mantém-se igual**: quem joga na app e quem joga na web
  têm de poder jogar na MESMA sala (cross-play). Não cries backend paralelo.

## Factos técnicos críticos (já verificados no código)

1. **URL do servidor no build mobile:** `client/src/socket.js` usa
   `import.meta.env.VITE_SERVER_URL`; se não existir, deriva do hostname — e
   dentro da WebView do Capacitor o hostname é `localhost`, o que aponta para
   `http://localhost:3001` (ERRADO). **O build mobile tem de ser feito com
   `VITE_SERVER_URL=https://continental-game-mp.onrender.com`** (variável de
   ambiente no comando de build). Decide e documenta como isso fica configurado
   (ex.: script `npm run build:mobile` no `client/package.json`).
2. **CORS:** `server/src/server.js` usa allowlist por `CLIENT_ORIGIN` (variável
   separada por vírgulas). A app Capacitor serve de `https://localhost` (Android,
   androidScheme https por defeito) e `capacitor://localhost` (iOS). Esse(s)
   origem(ns) têm de ser adicionadas ao `CLIENT_ORIGIN` na Render — é uma mudança
   de configuração no dashboard da Render que o UTILIZADOR tem de fazer (ou tu,
   se tiveres acesso); avisa-o com o valor exato a por. Testa o bloqueio e a
   correção com um build local antes de pedir a mudança.
3. A app já usa `env(safe-area-inset-*)` (notch) e WebSockets — ambos funcionam
   em WebView. Verifica mesmo assim o layout com notch/status bar no telemóvel.
4. Duas opções de embrulho Capacitor: (a) **bundle local** do build Vite
   (`webDir: "dist"` — recomendado: shell próprio, funciona sem o site no ar);
   (b) `server.url` a apontar para o site Vercel (mais simples, mas é só um
   bookmark com rede obrigatória). Recomendação: (a). Se escolheres (a), o ponto 1
   aplica-se; se (b), o socket já vai pelo site.
5. **Botão back do Android**: por defeito o Capacitor fecha a app. Decide com o
   utilizador o comportamento (ex.: na mesa, pedir confirmação antes de sair;
   noutras páginas, navegar para trás).

## Ambiente (PC Windows do utilizador)

- Git Bash (`/d/...`), Node em `C:\Program Files\nodejs` — `export PATH="$PATH:/c/Program Files/nodejs"` em cada comando; **npm é `npm.cmd`**; npx é `npx.cmd`.
- Para o APK precisas de **JDK 17+** e **Android SDK** (cmdline-tools + platform-tools + build-tools + platform android-34/35). Verifica o que já existe (`java -version`, `echo $ANDROID_HOME`, `ls ~/Android/Sdk`) e instala o que falta (Android Studio ou só as cmdline-tools). Aceita licenças do SDK.
- Build do APK sem Android Studio: `cd android && gradlew.bat assembleDebug` (debug APK assina com debug keystore — chega para sideload).
- Ícones/splash: ferramenta `@capacitor/assets` (precisa de uma imagem fonte 1024×1024 — propoe ao utilizador criar uma a partir do logo "CONTINENTAL" da app).
- O telemóvel principal do utilizador é **iPhone**; testar o APK exige um
  dispositivo Android — **pergunta ao utilizador se tem um Android disponível**
  para testes antes de investires no build final.

## Convenções (reforço — detalhe completo no AGENTS.md)

- Comunica em **PT-PT**, conciso, sem emojis.
- **Regista um run `paseo-progress` ANTES de qualquer trabalho multi-passo**
  (depois de avaliares os passos). Comandos `paseo-progress` correm de `D:\Pessoal`.
  O dashboard é partilhado com a sessão principal (mesmo workspace).
- Commits: heredoc com `Generated by Mistral Vibe.` + `Co-Authored-By: Mistral Vibe <vibe@mistral.ai>`; `git add` com caminhos explícitos; verifica `git diff --cached --name-only | grep -i zone`.
- Mudanças visuais que afetem a web: preview temporária e aprovação do utilizador antes do commit final (como na sessão principal).
- Ações destrutivas só com autorização explícita. Não faças force push.
- Blocos ` ```ui `: strings simples, sem `\"` nem `\n` literais.

## Plano de trabalho proposto (ajusta e apresenta ao utilizador antes de executar)

- **Fase 0 — Setup:** verificar ambiente Android (JDK/SDK), `npm install
  @capacitor/core @capacitor/cli @capacitor/android` no `client/`, `npx cap init`
  (appId sugerido: `pt.cristriano.continental`, appName `Continental`,
  webDir `dist`), `capacitor.config` com a decisão bundle-vs-server.url.
- **Fase 1 — PWA:** manifest + ícones + service worker + meta iOS; testar
  instalabilidade no Chrome (DevTools → Application → Manifest) e no iPhone do
  utilizador (ele instala e dá feedback).
- **Fase 2 — APK:** `npx cap add android`, build com `VITE_SERVER_URL` do Render,
  `npx cap sync`, `gradlew.bat assembleDebug`; resolver CORS (ponto 2) com o
  utilizador; instalar o APK no Android de teste e validar: login/criar sala,
  jogar uma mão completa, cross-play com um jogador na web, reconexão, notch,
  botão back.
- **Fase 3 — iOS nativo:** só com nova decisão do utilizador (fora de âmbito por agora).

## O que NÃO tocar

- Regras do jogo, moteur do servidor, protocolo Socket.IO, layout/comportamento
  da app web existente (salvo o mínimo necessário e sempre com aviso ao utilizador).
- `shared/` só se estritamente necessário.

## Primeiro passo

Lê `AGENTS.md`, `TODO.md` (secção apps móveis) e este contexto; verifica o
ambiente Android; **pergunta ao utilizador se tem dispositivo Android para
testes**; depois apresenta o plano por fases com estimativas e regista o run
`paseo-progress` antes de executares a Fase 0.
