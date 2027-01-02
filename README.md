# Continental Multiplayer

> **Estado atual — proposta da Fase 10, 2027-01-01 (prevalece sobre os
> snapshots abaixo):** a Fase 9 está encerrada e publicada em
> `cb790e5d056f2664edc6269f9316e92be581f5b3`. Foi preparada localmente a
> proposta `FASE10_PLAN.md`, com F10.0 obrigatório e F10.1–F10.11 condicionais
> a aprovação expressa por lote; `NEXT_SESSION_PROMPT.md` contém agora o prompt
> autónomo dessa proposta. **Não foi iniciada qualquer implementação e não foi
> feito commit, push, deploy ou alteração de ambiente nesta preparação.** No
> início, HEAD e `origin/main` estavam em `cb790e5`, com ahead = 0; estes
> documentos ficam localmente modificados até autorização, por isso confirmar
> sempre o estado Git atual. Os registos abaixo são históricos.

> **Snapshot histórico T11 — release de código publicada e validada, 2027-01-01
> (registo histórico; superado pela nota da Fase 10 acima):** Q16 A autorizou o push dos seis
> commits `f08dff5`, `6079883` (B7), `535582b` (B9), `fc62fa9`, `940252e` e
> `edad235`; o push `29a9177..edad235` terminou com sucesso nesse release de
> código. Produção serve
> `index-CjwTsvy-.js` + `index-PNEeg89d.css`, sem `__socket`; o runtime confirmou
> `typeof window.__socket === "undefined"` com a app online, Socket.IO real OK,
> PWA 20/20 e CORS HTTP/polling/WebSocket verde (`POST_PUSH_CORS: ALL OK`).
> Às 2027-01-01T21:35:28Z, `/health` devolveu 200 e `/api/rooms`
> `{"rooms":[]}`; o agente não criou salas, bots ou jogos em produção.
> O utilizador concluiu o checklist manual 1–4, incluindo
> `window.__socket === undefined` a devolver `true` e a confirmação de que a app
> continua funcional. **Decisões documentais:** Q17 A criou `53233ac` localmente;
> Q18 B encerrou inicialmente T11 sem push; Q19 A autorizou depois um commit
> corretor e a publicação de `53233ac` em conjunto com este commit. Antes do
> commit corretor, HEAD era `53233ac88dc0789aa8f3d20916fedd7530924831` e
> `origin/main` estava em
> `edad235e981999ee42c0a5ae4857f7cadd9b2b3a`, com ahead = 1. O intervalo
> autorizado por Q19 A contém dois commits: `53233ac` e este corretor; antes do
> push, ahead = 2; depois, deve ser 0, confirmado com Git.
> O push autorizado por Q19 A exige preflight fresco de Git/remote e `/api/rooms`;
> o hash final e as provas pós-deploy devem ser verificados e registados na
> sessão/Paseo, não presumidos neste texto. A Fase 9 permanece encerrada, sem
> novo scope de código.
> A evidência do código está no Lote 17 e as decisões documentais no Lote 18 de
> `FASE9_E2E_MATRIX.md`; as limitações aceites e os itens diferidos continuam
> fora do scope. Os registos históricos
> abaixo preservam o estado da respetiva data.

> **Snapshot histórico — correção Q15 A, 2027-01-01 (pré-push; superado pela
> nota atual acima):** o utilizador confirmou `NODE_ENV=production` na Render e
> `VITE_SERVER_URL=https://continental-game-mp.onrender.com` na Vercel,
> preservando `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
> Neste estado local, `origin/main..HEAD` contém **seis commits**: `f08dff5`
> (documentação anterior), `6079883` (B7), `535582b` (B9), `fc62fa9` (matriz),
> `940252e` (documentação) e o commit de correção Q15 A que contém esta nota.
> **Não houve push/deploy**; na última sonda read-only, produção continuava
> pré-B7/B9 e `/api/rooms` estava vazio. T11 aguarda autorização explícita para
> push/deploy, seguida de validação read-only, rollback se necessário e
> checklist manual. Confirmar com `git rev-list --count origin/main..HEAD`
> imediatamente antes do push. Referências abaixo a HEAD `f08dff5`, «por
> commitar», «sem NODE_ENV», «VITE_SERVER_URL por confirmar», «matriz por
> validar», «sem commits» ou ao prompt da Fase 8 como atual são snapshots
> históricos, não o estado deste commit.

Jogo Continental multiplayer com cliente React/Vite, servidor Node/Socket.IO
autoritativo e regras partilhadas em `shared/`.

## Estado da aplicação e histórico de release

- Frontend: https://continental-game-mp.vercel.app
- Backend: https://continental-game-mp.onrender.com
- Repositório: `cristriano/continental-game-mp`, branch `main`; o código da Fase 9
  foi publicado até `edad235` após Q16 A e a documentação até `cb790e5` após Q19 A.
  No início do planeamento da Fase 10, HEAD e `origin/main` estavam em `cb790e5`,
  com ahead = 0; confirmar o estado atual e as alterações documentais locais com Git.
- Web app em Windows, Android e iOS, incluindo PWA; app Android nativa removida
  por decisão do utilizador.
- Modo espectador, drag unificado por pointer events, contra em modo tap, bots,
  reconexão/takeover, layout responsivo e D1 V1 mobile + proposta A desktop já
  implementados.
- Melds com janelas de 5 cartas em sequências e 3 em trios; acima desses
  limites, scroll nativo apenas dentro do grupo, com vizinhos imóveis. O joker
  usa agora as mesmas dimensões e margens das outras cartas.
- **Fases 0–8 concluídas, commitadas e publicadas.** A Fase 8 foi seguida pelos
  hotfixes `8259290` (credenciais na reconexão) e `29a9177` (joker nas melds),
  ambos validados manualmente pelo utilizador. Na Fase 9, T01–T10 foram
  executados com 20 migrações, B7/B9 e regressões completas; Q16 A autorizou o
  push dos seis commits até `edad235`. As validações automatizadas pós-deploy e
  o checklist manual 1–4 estão concluídos. Q18 B encerrou a Fase 9; Q19 A
  autorizou depois a publicação documental em tarefa separada.
- Commits de implementação da Fase 8: `97bcf7e` (seis previews estáticas),
  `a533738` (entrada D1), `5462d3e` (preview geral), `94503d4` (HTML5 legado) e
  `d2cf3b5` (popup/tap), seguidos da documentação `cbbc9ee`, do hotfix
  `8259290`, da preview temporária `59e8803` e do commit final `29a9177`.

## Documentação de implementação

- `IMPLEMENTATION_PLAN.md` — plano aprovado original das fases 0–9, backlog A1–G8,
  decisões, dependências, gates, riscos e histórico do repositório.
- `FASE10_PLAN.md` — proposta atual de tratamento das pendências, com F10.0
  obrigatório e F10.1–F10.11 condicionais a aprovação expressa por lote.
- `TODO.md` — índice operacional das fases e histórico de decisões.
- `NEXT_SESSION_PROMPT.md` — prompt autónomo da proposta da Fase 10; autoriza apenas
  triagem/baseline F10.0 até haver decisões expressas para os lotes seguintes.
- `FASE9_E2E_MATRIX.md` — matriz histórica por script, com execução e evidência nos
  Lotes 1–18, incluindo Q11 A/Q12 A e a publicação documental Q19 A.
- `AGENTS.md` — instruções obrigatórias de trabalho, ambiente, testes, commits,
  previews e convenções técnicas.
- `DEPLOYMENT.md` — configuração Vercel/Render e sequência de release.

As secções históricas dos documentos preservam o estado à data de cada fase.
Para a proposta atual prevalecem o topo destes ficheiros, `FASE10_PLAN.md` e
`NEXT_SESSION_PROMPT.md`; o estado publicado da Fase 9 está registado nos Lotes
17–18 de `FASE9_E2E_MATRIX.md`. Os IDs Q têm séries colidentes: consultar o aviso
em `TODO.md` e citar descritor + Lote + data/commit, nunca um Qn isolado.

## Executar localmente

Em Git Bash no PC do utilizador:

```bash
export PATH="$PATH:/c/Program Files/nodejs"

# Terminal 1 — backend em :3001
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd install
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd run dev

# Terminal 2 — frontend Vite, normalmente :5173
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd install
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run dev
```

Abrir o URL mostrado pelo Vite. Para testar multiplayer, criar uma sala, abrir
outro browser/janela incógnito, entrar com o código e preencher os quatro
lugares com jogadores ou bots.

## Verificação

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
cd /d/Pessoal/projects/continental-game-mp/server && F6_SOAK_GAMES=100 node --test tests/simulation.test.js
```

Baseline histórico antes da Fase 8 (2026-12-31): **306/306 testes do servidor**,
build com 83 módulos e soak **7/7** com `F6_SOAK_GAMES=100` — 100 jogos, 700
rondas, 110 046 passos, 12 terminações pela cycle guard e **0 stalls**. Depois
dos cleanups aprovados, a Fase 8 ficou com **302/302 testes** (quatro testes
exclusivamente popup removidos), build com **78 módulos** e o mesmo soak 7/7.

Verificação local final da Fase 9 (T10): **327/327 testes**, build de **78
módulos**, bundle sem `__socket`, soak **7/7** (100 jogos, 700 rondas, 110 046
passos, 12 cycle-guard e 0 stalls), PWA **20/20**, 20 migrados + 19 Dev e dois
jogos completos de quatro clientes até `GAME_END`, sem `INVALID_ORDER`.
Produção pós-deploy: `index-CjwTsvy-.js` e `index-PNEeg89d.css`, zero
ocorrências de `__socket`, runtime com handle `undefined` e app online, CORS
HTTP/polling/WebSocket verde, PWA 20/20 e Socket.IO real OK. Às
2027-01-01T21:35:28Z, Render `/health` devolveu 200 e `/api/rooms`
`{"rooms":[]}`; o agente não criou salas, bots ou jogos. O valor histórico
pós-hotfixes era 302/302; a evidência local está no Lote 16 e a pós-release no
Lote 17 de `FASE9_E2E_MATRIX.md`.

Scripts E2E e Puppeteer estão em `D:/Pessoal/tools/browser`; correr em
primeiro plano com timeout. Inventário final: **146 `.cjs` + 4 `.mjs`**, com
**22** referências a `window.__socket` = 19 Dev + 3 arquivados A0; os 20
migrados e os 4 limpos de popup estão a zero e 146/146 passam `node --check`.

## Controlos atuais

- Tocar/clicar no deck ou descarte quando for a vez de pegar.
- Tocar/clicar nas cartas para as selecionar.
- Selecionar uma carta e `Descartar`.
- Selecionar cartas do contrato e `Abrir` para abrir.
- Drag de rato e toque usa o mesmo pipeline por pointer events.
- Controlos do jogo por toque e rato; F10.11 deve decidir se é necessária uma exceção de teclado e com que âmbito para o chat.

## Previews e páginas temporárias

- Na Fase 8, com aprovação explícita, foram removidos `preview.html`,
  `preview-d1.html`, `diag-viewport.html`, `preview-announcements.html`,
  `preview-compact-landscape.html`, `preview-d2d3.html`,
  `preview-landscape-fix.html` e `preview-popup.html`, juntamente com as
  entradas Vite associadas. O build final só tem `index.html`.
- Chat G4 incluído no planeamento da Fase 10 como F10.11; preview A/B/C apenas visual e intocável fora do lote aprovado:
  https://continental-game-mp.vercel.app/preview-chat.html
- Deploy verificado em 2026-12-31: os URLs inventariados nesta revisão,
  incluindo `preview-joker.html` e `offline.html`, devolvem 404;
  `preview-chat.html` devolve 200.
  `preview-rounds.html`, `preview-rounds-fixed.html`,
  `preview-melds-scroll.html` e `preview-melds-5-3.html` foram removidas em
  `b0f310a`; `offline.html` foi removido em `a3ec7c7` (D8 revertido).

Não implementar estas previews como se fossem funcionalidades aprovadas nem
apagar outras páginas sem o gate de cleanup aplicável.

## Fase 10 — proposta de tratamento de pendências

A proposta local está em `FASE10_PLAN.md` e o prompt autónomo em `NEXT_SESSION_PROMPT.md`. A nova sessão começa apenas por F10.0 (triagem, reprodução e baseline); F10.1–F10.11 exigem aprovação expressa por lote depois do relatório.

Ordem recomendada: `F10.0 → F10.1/F10.2/F10.3 → F10.4 → F10.5 → F10.6–F10.11 independentes`. Flip A/A2, expansão D12, reativação A0, toggle de idioma e itens rejeitados ficam fora do núcleo. O chat G4 está incluído como F10.11, lote separado e condicional.

**Estado:** proposta não validada nem iniciada. Esta preparação alterou apenas documentação local, sem commit, push, deploy ou alteração de ambiente.

## Fase 9 — release T11 publicada e validada (histórico)

A matriz foi validada (Q1 A) e T01–T10 executaram os 20 scripts migrados, as 4
limpezas popup, os 19 Dev, B7 (`window.__socket` só em `import.meta.env.DEV`) e
B9 (allowlist fail-closed em HTTP, polling e WebSocket, 403 limpo e 25 testes
novos). As decisões residuais Q3/Q6/Q7/Q11/Q12 continuam registadas, sem guards
ou asserções removidas.

Q16 A publicou os seis commits de código até `edad235`; nesse release,
`origin/main` ficou nesse commit. Produção serve `index-CjwTsvy-.js` sem
`__socket`, com runtime `undefined` e app online, CORS HTTP/polling/WebSocket
verde, PWA 20/20 e Socket.IO real OK. O utilizador concluiu o checklist manual
1–4, incluindo a consola de produção e a confirmação de que a app continua
funcional. A evidência do código está no Lote 17 e as decisões documentais no
Lote 18 de `FASE9_E2E_MATRIX.md`.

**Decisões documentais:** Q18 B encerrou T11 sem push; Q19 A autorizou depois a
publicação de `53233ac` com um commit corretor, após preflight fresco de
Git/remote e `/api/rooms`. O hash final e as provas pós-deploy devem ser
confirmados na sessão/Paseo. Nenhum rollback foi executado. A reestimativa Q2 A
mantém-se em **6–12 dias úteis** e a Abordagem A/A2 do flip, chat e as restantes
exclusões continuam fora do scope.
