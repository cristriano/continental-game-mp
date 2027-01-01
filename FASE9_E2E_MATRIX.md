# Fase 9 — matriz de migração E2E

> **Estado: VALIDADA pelo utilizador — resposta exata «Q1 A» (opção «Valido como
> está»), registada no Paseo como Q1 A em 2027-01-01T14:05:10Z.** Resultou de
> inspeção estática local e de uma revisão independente, ambas apenas de
> leitura. A validação não autoriza commit, push ou deploy; cada um desses
> passos exige autorização própria.
>
> **Recontagem read-only na sessão de implementação (sem desvios):** 146 `.cjs`,
> 4 `.mjs`; 42 com `window.__socket` com nomes idênticos à secção 3; 19
> `.onevent` (exatamente os 19 Dev); 16 `.emit` / 15 `.emit(`; 15 `.on(` = 8
> escutas de socket + 7 `page.on`; 4 aliases com 5 declarações; 3 URLs
> explícitas de produção; núcleo de 27 reproduzido como 23 + 2 + 2; anexos da
> secção 5 e os 7 clientes Socket.IO próprios confirmados. Evidência:
> `C:\Users\pcco0\AppData\Local\Temp\fase9-verify-out.json`.
>
> **Cópia externa pré-migração (secção 4.2 do prompt):** em
> `D:\Pessoal\projects\continental-game-mp-backups\2027-01-01T140510Z-fase9-e2e-scripts`
> — 146 `.cjs` + 4 `.mjs` do topo, `SHA256SUMS.txt` com 150/150 OK, amostras
> `cmp` 6/6 OK, `MANIFEST.md` com instruções de recuperação; originais intactos.

> **Estado atual T11 — release de código publicada e validada, 2027-01-01
> (prevalece sobre os snapshots abaixo):** Q16 A autorizou o push dos seis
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
> A evidência do código está no Lote 17 e as decisões documentais no Lote 18
> abaixo; as limitações aceites e os itens diferidos continuam fora do scope.
> Os registos históricos abaixo preservam o estado da respetiva data.

> **Snapshot histórico — correção Q15 A, 2027-01-01 (pré-push; superado pela
> nota atual acima):** o utilizador confirmou `NODE_ENV=production` na Render e
> `VITE_SERVER_URL=https://continental-game-mp.onrender.com` na Vercel,
> mantendo `CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`.
> Neste estado local, `origin/main..HEAD` contém **seis commits**: `f08dff5`
> (documentação anterior), `6079883` (B7), `535582b` (B9), `fc62fa9` (matriz),
> `940252e` (documentação) e o commit de correção Q15 A que contém esta nota.
> **Não houve push/deploy**; na última sonda read-only, produção continuava
> pré-B7/B9 e `/api/rooms` estava vazio. T11 aguarda autorização explícita para
> push/deploy, seguida de validação read-only, rollback se necessário e
> checklist manual. Confirmar com `git rev-list --count origin/main..HEAD`
> imediatamente antes do push. Os Lotes abaixo preservam o estado do momento de
> cada execução, incluindo «por commitar», «sem NODE_ENV» e «env por confirmar»;
> essas formulações são históricas, não o estado deste commit.

## 1. Perímetro e método

- Perímetro: apenas os ficheiros `.cjs` no topo de
  `D:\Pessoal\tools\browser`, sem recursão. Pastas de cópias de segurança,
  capturas, dependências e artefactos ficam fora.
- Recontagem: **146 `.cjs`**, **42** com `window.__socket` e **4 `.mjs`** sem
  referências ao handle.
- Categorias sobrepostas por ficheiro: **19** com `.onevent`, **16** com
  `.emit` e **15** com `.on(`. Não são somáveis. Dos 15 `.on(`, apenas 8 são
  escutas do socket; os outros 7 são `page.on` do Puppeteer. Dos 16 `.emit`,
  15 têm `.emit(`; a diferença é o invólucro de `.emit` em `debug-socket.cjs`.
- Quatro scripts usam o alias `s`, com cinco declarações porque
  `fase0-baseline-shots.cjs` tem duas: `b5-rotate-v2-test.cjs`,
  `debug-socket.cjs`, `fase0-baseline-shots.cjs` e `fase8-profiler.cjs`.
- Três dos 42 têm URLs explícitas de produção:
  `check-prod-lobby-pt.cjs`, `prod-hover-check.cjs` e
  `pwa-rotation-reconnect-test.cjs`.
- Já existem sete scripts com cliente Socket.IO próprio que podem servir de
  padrão, sem cópia cega: `fase5-prod-probe`, `fase7-d11-check`,
  `fase7-d11-prod-probe`, `fase7-pw-socket-check`, `flip-dto-probe`,
  `multiroom-socket-test` e `room-list-test`.
- A matriz deve ser recontada na sessão de implementação. Qualquer diferença
  de nomes ou contagens bloqueia a migração até nova validação.

### Critério reconciliado dos 27 históricos

A revisão independente mostrou que o total 27 é reproduzido por um critério
estreito e declarativo: **23 scripts com navegação HTTP para previews
removidas + 2 scripts de `offline.html` + 2 scripts com blocos popup-only do
contra = 27**. É este o núcleo usado na secção 4.

Uma pesquisa literal mais ampla encontra outras referências: geradores de
HTML, leitores de artefactos locais, demonstrações, guardas de ausência e
auxiliares dos dois modos. Esses casos não são escondidos nem misturados no total; ficam na
secção 5 com disposição própria. Em particular, `pwa-test.cjs` e a guarda de
`preview-hover.html` em `hover-test.cjs` **não** são código morto.

## 2. Destinos e provas

- **Migrar:** reescrever a dependência para UI/DOM ou para um cliente
  Socket.IO próprio e executar o teste antes e depois no mesmo ambiente. Não
  enfraquecer asserções.
- **Dev:** manter a injeção `.onevent` somente em `vite dev`, com estados de
  teste determinísticos. Nunca usar este mecanismo em `vite preview` ou
  produção.
- **Arquivar:** retirar do gate ativo e preservar o ficheiro como histórico.
  Arquivar não significa apagar ou mover; qualquer movimento ou remoção exige
  autorização própria.
- **Excluir de produção:** não executar esse fluxo em produção ao abrigo de
  Q13 A. A versão local pode ser migrada; salas e alterações em produção
  exigem autorização explícita separada.
- **Prova A0 para arquivados:** inventário e justificação registados, ficheiro
  fora do gate ativo e proibido executá-lo contra uma URL removida. Se for
  reativado, exige nova matriz, `node --check` e execução antes/depois.

## 3. Matriz dos 42 scripts com `window.__socket`

| # | Script | Uso atual | Destino e ambiente | Prova de aceite proposta |
|---:|---|---|---|---|
| 1 | `afk-seat-test.cjs` | Escuta `.on(game_state)` | **Migrar**, local, para UI/DOM | Três faltas, modal AFK e «Reclamar lugar» a repor a mão; sem handle. |
| 2 | `b5-rotate-v2-test.cjs` | Alias `s`; emite ações e desliga | **Migrar**, local, UI/DOM ou cliente próprio | Criar, rodar e copiar o convite; token antigo rejeitado e novo aceite. |
| 3 | `capture-melds-stress.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Sete rondas × quatro layouts com os mesmos estados, sem erros. |
| 4 | `capture-rounds-matrix.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Mesma matriz de rondas/layouts e geometria antes/depois. |
| 5 | `check-lobby-pt.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local, limpeza por UI | Textos em PT e saída da sala pela UI; zero erros de página. |
| 6 | `check-prod-lobby-pt.cjs` | Cria sala em produção e faz limpeza por `.emit` | **Migrar só local; excluir de produção** | Fluxo local equivalente. Produção apenas com um teste de fumo novo, sem escrita. |
| 7 | `debug-socket.cjs` | Alias `s`; invólucro de `.emit`, `.on` e `preview.html` | **Arquivar**; também está nos 27 | A0; as provas B7 passam a ser bundle/runtime. |
| 8 | `desktop-big-test.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local/preview, para UI/DOM | Larguras nos níveis atuais, incluindo 1000/1400 px; rever comentários desatualizados. |
| 9 | `difficulty-select-test.cjs` | Escuta `.on` e emite ações de bots/dificuldade | **Migrar**, local, UI/DOM; cliente próprio só para DTO | Medium por omissão, Hard persistido e rejeição depois do início. |
| 10 | `fase0-baseline-shots.cjs` | Duas declarações com alias `s`; ações e escuta | **Migrar**, local, para UI/DOM | Cinco viewports e regressão D12 sem handle; credenciais pelo fluxo real. |
| 11 | `fase6-landscape-repro.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Os três problemas de landscape ficam cobertos com os mesmos estados. |
| 12 | `fase6-shots.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Comparação de píxeis com os mesmos estados e allowlist aprovada. |
| 13 | `fase6-touch-lift.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Seleção por toque preservada em landscape. |
| 14 | `fase7-axe-audit.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Mesmos estados axe/WCAG, sem novas violações. |
| 15 | `fase7-bugfix-repro.cjs` | Só espera por `connected` | **Migrar**, local, espera por seletores DOM | Layout, foco e fullscreen sem handle; popup de password não é o contra removido. |
| 16 | `fase7-contra-shots.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Capturas do contra tap, «+ multa» e «Passo» com os mesmos estados. |
| 17 | `fase7-d13-check.cjs` | Escuta `.on(game_state)` | **Migrar**, local, para UI/DOM | Abrir, cancelar e confirmar saída; foco e estado final corretos. |
| 18 | `fase7-d14-check.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Badge apenas no lugar desligado e retângulos sem deslocação. |
| 19 | `fase7-d14-orient.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Três badges simultâneos sem sobreposição nos dois viewports. |
| 20 | `fase7-d15-check.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Métricas dos badges e ausência de quebra indevida de linha. |
| 21 | `fase7-d2d3-shots.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Capturas D2/D3 equivalentes na app atual. |
| 22 | `fase7-d5-check.cjs` | Injeção `.onevent` e espera `connected` | **Dev**, com espera do segundo cliente por DOM | Foco inicial, retenção de foco, Escape e devolução de foco. |
| 23 | `fase7-d6-check.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Movimento reduzido e animações normais preservados. |
| 24 | `fase7-flip-rotate.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Rotação a meio do flip sem deformação; flip A/A2 fica fora. |
| 25 | `fase7-landscape-probe.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Geometria landscape equivalente nos mesmos estados. |
| 26 | `fase7-repro-melds.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Estado de melds do reporte sem sobreposição nos viewports previstos. |
| 27 | `fase7-scroll-test.cjs` | Só espera por `connected` | **Migrar**, local, espera por DOM | Scroll e `browser-chrome` conforme o comportamento atual, sem handle. |
| 28 | `fase8-profiler.cjs` | Alias `s`; escuta `.on(game_state)` | **Arquivar** | A0; E11 foi concluído. Novo profiler exige âmbito próprio. |
| 29 | `flip-gate-test.cjs` | Escuta `.on` e emite `action/drawDeck` | **Migrar**, local, UI/DOM e cliente próprio para DTO | Gate ativo: overlay, ausência de informação futura e draw só depois da abertura. |
| 30 | `gate-pixshots.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Capturas e retângulos equivalentes; zero diferenças fora da allowlist. |
| 31 | `ghost-test.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local/preview, limpeza por UI | Ghost touch e rato com tamanhos e escala atuais. |
| 32 | `home-test.cjs` | Escuta `inviteToken` e limpeza por `.emit` | **Migrar**, local, para UI/DOM | Password errada/certa e convite pela ligação visível; limpeza pela UI. |
| 33 | `hover-test.cjs` | Duas limpezas `.emit`; comentários iniciais desatualizados | **Migrar**, local, hover por defeito e limpeza UI | Hover em ponteiro fino, ausência em toque e guarda de `preview-hover.html` preservada. |
| 34 | `measure-joker.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local, limpeza por UI | Joker e carta normal com as mesmas medidas no hotfix aceite. |
| 35 | `measure-portrait.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local, limpeza por UI | Topbar e ações da mão sem quebra indevida de linha. |
| 36 | `probe-scroll.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Scroll touch e classe `browser-chrome` nos mesmos estados. |
| 37 | `prod-hover-check.cjs` | Cria sala/jogo em produção e faz limpeza por `.emit` | **Migrar só local; excluir de produção** | Hover e ausência de chevron em local. Produção apenas de leitura. |
| 38 | `pwa-rotation-no-reload-test.cjs` | Só lê/espera `window.__socket.connected` | **Migrar** para DOM e eventos de rede/CDP | Quatro casos sem recarregamento, transporte ativo e classe correta; produção só de leitura. |
| 39 | `pwa-rotation-reconnect-test.cjs` | Esperas `connected`; teste marcado como obsoleto | **Arquivar** | A0; substituto: teste sem recarregamento e regressões atuais de reconexão. |
| 40 | `repro-melds-overlap.cjs` | Injeção `.onevent` | **Dev**, apenas `vite dev` | Mesmos estados sem sobreposição entre melds, pilhas, lugares, ações e mão. |
| 41 | `verify-portrait.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local/preview, limpeza por UI | Layouts portrait e geometria das cartas preservados. |
| 42 | `verify-selbadge.cjs` | `.emit(leave_room)` na limpeza | **Migrar**, local/preview, limpeza por UI | Badge de seleção visível e correto em todos os estados previstos. |

**Totais dos 42:** 20 **Migrar** — dois deles também **Excluir de
produção** —, 19 **Dev** e 3 **Arquivar**. `debug-socket.cjs` está também no
núcleo dos 27, mas conta apenas uma vez no esforço.

## 4. Núcleo reconciliado dos 27 históricos

O núcleo é 23 navegações HTTP + 2 de `offline.html` + 2 popup-only. A
recomendação é **Arquivar/A0** para 26 e **Migrar local** para
`ux-fixes-test.cjs`. Não autoriza apagar ou mover ficheiros.

| # | Script | Critério | Disposição e cobertura |
|---:|---|---|---|
| 1 | `check-preview-idioma.cjs` | HTTP para `preview-idioma.html` | **Arquivar/A0**; idioma adiado, conteúdo recuperável do commit `37eb1e7`. |
| 2 | `debug-contra.cjs` | HTTP para `preview.html`; textos da era popup | **Arquivar/A0**; cobertura por `contra-tap-test` e `passo-press-test`. |
| 3 | `debug-socket.cjs` | HTTP para `preview.html` | **Arquivar/A0**; também na matriz dos 42. |
| 4 | `desktopshot.cjs` | HTTP para `preview.html` | **Arquivar/A0**; capturas atuais por viewport. |
| 5 | `drag-test.cjs` | HTTP para `preview.html` | **Arquivar/A0**; cobertura por `drag-unified-test`. |
| 6 | `drop-test.cjs` | HTTP para `preview.html` | **Arquivar/A0**; cobertura por drag/ghost atuais. |
| 7 | `e2e.cjs` | HTTP para `preview.html` | **Arquivar/A0**; cobertura por flows/home/quatro clientes. |
| 8 | `e2e2.cjs` | HTTP para `preview.html` | **Arquivar/A0**; cobertura por flows/home/quatro clientes. |
| 9 | `fase7-d1-final-shots.cjs` | HTTP para `preview-d1.html` | **Arquivar/A0**; regressão visual na app atual. |
| 10 | `fase7-d1-force-check.cjs` | HTTP para `preview-d1.html` | **Arquivar/A0**; regressão visual na app atual. |
| 11 | `fase7-d1-isolated-check.cjs` | HTTP para `preview-d1.html` | **Arquivar/A0**; regressão visual na app atual. |
| 12 | `fase7-d1-landscape-check.cjs` | HTTP para `preview-d1.html` | **Arquivar/A0**; capturas landscape atuais. |
| 13 | `fase7-d1-preview-shots.cjs` | HTTP para `preview-d1.html` | **Arquivar/A0**; regressão visual na app atual. |
| 14 | `fase7-d1-probe.cjs` | HTTP para `preview-d1.html` | **Arquivar/A0**; regressão visual na app atual. |
| 15 | `fase7-preview-ann-check.cjs` | HTTP para `preview-announcements.html` | **Arquivar/A0**; D4 cancelado, não reintroduzir. |
| 16 | `fase7-shotpage.cjs` | HTTP para `preview-d2d3.html` | **Arquivar/A0**; cobertura D2/D3 na app atual. |
| 17 | `flash-test.cjs` | HTTP para `preview.html` | **Arquivar/A0**; capturas atuais da app. |
| 18 | `hishot.cjs` | HTTP para `preview.html` | **Arquivar/A0**; capturas atuais por viewport. |
| 19 | `measure.cjs` | HTTP para `preview.html` | **Arquivar/A0**; medições atuais por viewport. |
| 20 | `portraithishot.cjs` | HTTP para `preview.html` | **Arquivar/A0**; cobertura por `verify-portrait`. |
| 21 | `prod-smoke.cjs` | HTTP para `preview.html` | **Arquivar/A0**; usar `smoke-prod`/`root-smoke` e `pwa-test`. |
| 22 | `prod-smoke2.cjs` | HTTP para `preview.html` | **Arquivar/A0**; usar `smoke-prod`/`root-smoke` e `pwa-test`. |
| 23 | `shoot.cjs` | HTTP para `preview.html` | **Arquivar/A0**; capturas atuais da app. |
| 24 | `fase7-d8-check.cjs` | `offline.html`; D8 revertido | **Arquivar/A0**; o próprio script está obsoleto. |
| 25 | `fase7-d8-debug.cjs` | `offline.html`; D8 revertido | **Arquivar/A0**; debug de uma abordagem revertida. |
| 26 | `ux-fixes-test.cjs` | Bloco popup-only `.contra-panel` | **Migrar local**; remover ramos mortos e provar UX/contra tap. |
| 27 | `ux-fixes-prod.cjs` | Bloco popup-only e escrita em produção | **Arquivar/A0 e excluir de produção**; cobertura local por `ux-fixes-test`. |

## 5. Outras referências e ramos popup fora do núcleo

### Geradores e leitores de artefactos — proposta Arquivar/A0

- Geradores de previews anteriores: `build-rounds-preview.cjs`,
  `build-fixed-rounds-preview.cjs` e `build-melds-scroll-preview.cjs`.
- Geradores da Fase 7 que escreviam em `client/public`:
  `fase7-build-preview.cjs`, `fase7-build-preview-fix.cjs` e
  `fase7-build-preview-compact.cjs`. Arquivar evita recriar páginas removidas.
- Leitores de artefactos locais: `debug-melds-scroll.cjs`,
  `review-fixed-preview.cjs`, `review-melds-scroll-preview.cjs` e
  `fase7-check-preview-page.cjs`.
- Demonstração local D3: `fase7-popup-check.cjs`, que usa
  `preview-popup-d3.html`; não testa o contra removido.
- Verificação pontual: `difficulty-visual-check.cjs`. A página
  `preview-dificuldade.html` não consta da lista 404 verificada; confirmar o
  estado antes de qualquer remoção, embora a proposta seja apenas arquivar.

### Auxiliares da era do popup em testes ativos

| Script | Disposição | Prova |
|---|---|---|
| `flows-test.cjs` | **Migrar local**; remover apenas os ramos modais «Pegar/Passar» | Flows atual verde em modo tap, sem alterar asserções úteis. |
| `drag-unified-test.cjs` | **Migrar local**; remover auxiliares dos dois modos | Desktop, mobile e `all` verdes com pointer events. |
| `drag-anim-test.cjs` | **Migrar local**; remover auxiliar dos dois modos | Teste verde; registar separadamente a falha intermitente conhecida do TEST 2. |
| `fase1-flows-4173.cjs` | **Arquivar/A0** | Variante antiga; `flows-test.cjs` é a referência. |
| `ux-fixes-test.cjs` | **Migrar local**; já está no núcleo 27 | Geometria, duplo clique e contra tap sem ramos popup. |
| `ux-fixes-prod.cjs` | **Arquivar/A0 e excluir de produção**; já está no núcleo 27 | Não criar salas em produção; cobertura local pelo script anterior. |

### Guardas e falsos positivos que devem permanecer

- `pwa-test.cjs`: a referência a `offline.html` é uma guarda negativa válida.
- `hover-test.cjs`: a verificação de ausência de `preview-hover.html` é uma
  guarda válida; só a limpeza do socket entra na migração da secção 3.
- `fase7-popup-real-check.cjs`, `home-test.cjs`, `fase7-d5-check.cjs`,
  `fase7-bugfix-repro.cjs`, `pwa-rotation-reconnect-test.cjs` e
  `contra-tap-test.cjs`: a palavra «popup» não prova, por si só, código morto.
  Vários referem o popup de password atual ou uma guarda contra o modal antigo.

## 6. Reestimativa depois da matriz — Q22 A

Estimativa de planeamento, não promessa nem trabalho executado. Pressupõe as
recomendações acima, arquivamento sem reescrita, testes funcionais apenas
locais e nenhuma exceção às exclusões de Q23 A.

| Bloco | Estimativa |
|---|---:|
| Migração e prova dos 20 scripts do handle marcados **Migrar** | 3–6 dias |
| Limpeza dos 4 testes ativos com ramos popup | 0,5–1 dia |
| Revalidação dos 19 scripts **Dev** em `vite dev` | 1–3 dias |
| B7, bundle/runtime e controlos positivo e negativo | 0,5–1 dia |
| B9, extração de `corsOrigin`, 403 e testes HTTP/polling/WebSocket | 1–2 dias |
| Suite, build, soak, E2E, PWA e jogo local completo de quatro clientes | 1–2 dias |
| Release env-primeiro, rollback e documentação | 0,5–1 dia |
| **Total arredondado** | **8–16 dias úteis** |

A estimativa exclui esperas por decisões e janelas de deploy. Os primeiros três
pilotos — uma limpeza simples, uma migração para cliente próprio e um teste
**Dev** — devem servir para confirmar ou rever o intervalo antes do lote
restante. Se a validação arquivar mais scripts, o intervalo pode descer; se
exigir migrar todos os históricos ou manter todos os 42 ativos em produção,
deve subir.

## 7. Registo de execução (sessão de implementação, 2027-01-01)

A validação «Q1 A», a recontagem e a cópia externa estão no cabeçalho. Cada
entrada abaixo regista comando, ambiente, resultado, limitações e hashes
SHA-256 antes/depois. Os scripts externos ficam fora do Git; a evidência vive
nesta secção.

### Piloto 1 — `measure-joker.cjs` (linha 34; limpeza simples de `leave_room`)

- **Migração:** substituída a limpeza `window.__socket.emit("leave_room")` por
  saída via UI («Sair» + confirmação D13 «Sair da sala»), com log
  `cleanup UI: {"sair":true,"confirmar":true}`. Zero ocorrências restantes de
  `window.__socket` no script; `node --check` OK.
- **Comando:** `timeout 120 node /d/Pessoal/tools/browser/measure-joker.cjs`
  em primeiro plano, executado antes e depois no mesmo ambiente.
- **Ambiente:** backend `npm.cmd run dev` em :3001 com `BOT_DELAY_MS=100`,
  `FLIP_GATE_ENABLED=0` e `RATE_LIMIT_*_PER_MIN=200`; cliente `npm.cmd run dev`
  (vite dev) em `http://localhost:5173/` (o script fixa este URL).
- **Antes:** exit 0; `size-md`; normal 58×86 (rect 70×94, border 1px, padding
  3px 4px); joker 58×86 (rect 70×94, border 2px, padding 0). SHA-256
  `d566a1ed0ecdcccf65158bd6b57847a6ae134b5a0748ae5c4b4f113c0a057869`.
- **Depois:** exit 0; medições **idênticas** às do antes; cleanup UI
  `{"sair":true,"confirmar":true}`. SHA-256
  `e8321e837b965f9def6eca51fd8895f8280ee55a9a78b821221101aee921f57a`.
- **Servidor:** com saída por socket e por UI a sala fica com o lugar
  reservado (`humanCount: 1`) — comportamento do servidor, igual nos dois casos.
- **Limitações:** o script fixa `http://localhost:5173/`; logs em
  `C:\Users\pcco0\AppData\Local\Temp\fase9-pilot1-before.log` e
  `fase9-pilot1-after.log`.
- **Estado:** migrado e provado (piloto 1 de 3).

### Piloto 2 — `difficulty-select-test.cjs` (linha 9; migração com cliente Socket.IO próprio)

- **Migração:** removidas as 4 utilizações do handle da página — (a) escuta
  `game_state` para o DTO, (b) 2× `add_bot`, (c) `set_bot_difficulty` tardio,
  (d) limpeza `leave_room` — substituídas por: cliente Socket.IO próprio
  («Sonda», padrão de `flip-dto-probe.cjs`/`room-list-test.cjs`, `require` de
  `client/node_modules/socket.io-client`) que entra na sala como humano sentado
  para leituras de DTO e asserções de protocolo; ações pela UI/DOM
  («Adicionar bot», votos «Começar», saída «Sair» + confirmação D13).
- **Decisão registada (desvio):** o servidor valida membership **antes** da
  fase em `set_bot_difficulty` (`server/src/socket/handlers.js:210`), pelo que
  a asserção `INVALID_PHASE` exige um emissor sentado; um humano sentado tem de
  votar no início unânime (A6). Consequência: o voto de início passa a ter
  **3 votantes humanos** (2 páginas UI + cliente próprio) em vez de 2 — a
  semântica unânime mantém-se e as 13 asserções originais são preservadas
  integralmente (o rótulo do check foi atualizado para refletir os 3
  votantes). Alternativa não escolhida: claim de lugar de bot a meio do jogo
  (`join_room` com `preferSeatId`) para manter 2 votantes — rejeitada por
  introduzir efeitos colaterais sensíveis a timing no piloto.
- **Comando:** `timeout 180 node /d/Pessoal/tools/browser/difficulty-select-test.cjs`
  em primeiro plano, antes e depois no mesmo ambiente.
- **Ambiente:** backend :3001 com `BOT_DELAY_MS=100`, `FLIP_GATE_ENABLED=0`,
  `RATE_LIMIT_*_PER_MIN=200`; vite dev em `http://localhost:5173/`; cliente
  próprio em `http://localhost:3001`.
- **Antes:** exit 0, **13/13 ALL OK** (incl. `INVALID_PHASE` com ack
  `{"ok":false,"error":"A dificuldade só pode ser mudada antes de o jogo começar","code":"INVALID_PHASE"}`).
  SHA-256 `d20bcb470b54a03fbfa5e7a8f9f09a8f448d2c4c97d0a901bc505a9ba271a3c6`.
- **Depois:** `node --check` OK; **0 ocorrências** do handle; exit 0,
  **16/16 ALL OK** — as 13 asserções originais + 3 controlos novos (entrada do
  cliente próprio, bot pela UI, voto `start_game` do cliente próprio);
  `INVALID_PHASE` com ack idêntico ao do antes. SHA-256 final
  `8773ab4056b5f6985d68caad081e842120bbbe4c6f04ae3f39137f3d3ad1b316`.
  (Uma corrida intermédia, hash `47200e66…`, tinha 1 ocorrência residual do
  handle num comentário; corrigida e repetida.)
- **Limitações:** o cliente próprio fixa o `require` por caminho absoluto do
  `client/node_modules`; o cenário de voto passa de 2 para 3 humanos (ver
  desvio acima); logs em `C:\Users\pcco0\AppData\Local\Temp\fase9-pilot2-before.log`,
  `fase9-pilot2-after.log` e `fase9-pilot2-after2.log`.
- **Estado:** migrado e provado (piloto 2 de 3).

### Piloto 3 — `probe-scroll.cjs` (linha 36; teste Dev com injeção `.onevent`)

- **Natureza:** teste **Dev** — sem migração de código (a injeção `.onevent`
  mantém-se, apenas em `vite dev` pós-B7). `node --check` OK; SHA-256
  `9715d43398dddfaab4e73e6f1c31ecdf460f41b31adeb22921fe26e8a64f67c5`
  (ficheiro inalterado).
- **Comando:** `timeout 120 node /d/Pessoal/tools/browser/probe-scroll.cjs
  <label> <baseUrl>` em primeiro plano, duas vezes com o mesmo estado
  determinístico injetado.
- **Ambiente:** antes em `vite preview` (`http://127.0.0.1:4173/`, build de
  produção — pré-B7 o handle ainda existe em todo o lado); depois em
  `vite dev` (`http://localhost:5173/`). Backend :3001 comum. Verificado antes
  que o build local não contém `onrender` (sem `VITE_SERVER_URL`; deriva do
  hostname → servidor local).
- **Antes (preview):** exit 0; `htmlClass=browser-chrome`,
  `bodyOverflowY=auto`, `spacerH=140px`, `spacerDisplay=block`,
  `scrollHeight=530`, `innerHeight=390`, `scrollY0=0`,
  `gameRootOverflow=visible`, `feltPadTop=44px`, `swControlled=true`,
  `scrollYAfterProgrammatic=140`, drag `0→135` (vvH 390).
- **Depois (dev):** exit 0; **todos os valores idênticos**, exceto
  `swControlled=false` — diferença esperada (o SW só é registado no build de
  produção; em dev não há SW).
- **Conclusão:** o padrão Dev funciona em `vite dev` com os mesmos estados e
  geometria; pós-B7 o run em `vite preview` deve **falhar** (handle ausente no
  build de produção) — controle negativo a provar na etapa B7 (secção 5.5 do
  prompt).
- **Limitações:** logs em `C:\Users\pcco0\AppData\Local\Temp\fase9-pilot3-antes.log`
  e `fase9-pilot3-depois.log`; a comparação de capturas não foi feita neste
  piloto (apenas métricas e geometria).
- **Estado:** provado (piloto 3 de 3).

### Reestimativa pós-pilotos (confirmada pelo utilizador — Q2 A em 2027-01-01T14:22:56Z)

| Bloco | Estimativa inicial | Evidência dos pilotos | Reestimativa |
|---|---|---|---|
| Migrações (20 scripts) | 3–6 dias | piloto 1 (limpeza → UI) repetível em ~20–40 min/script; piloto 2 (cliente próprio) ~1,5–2 h com investigação de protocolo | 2–3,5 dias |
| Limpeza popup (4 testes) | 0,5–1 dia | ainda não piloted | 0,5–1 dia (inalterada) |
| Revalidação Dev (19) | 1–3 dias | piloto 3: ~15 min/script, sem edição de código | 0,5–1 dia |
| B7 | 0,5–1 dia | — | 0,5–1 dia |
| B9 | 1–2 dias | — | 1–2 dias |
| Regressões | 1–2 dias | — | 1–2 dias |
| Release e rollback | 0,5–1 dia | — | 0,5–1 dia |
| **Total** | **8–16 dias úteis** | | **6–12 dias úteis** (confirmada Q2 A) |

Notas: valores observados numa única sessão (esforço de agente, não dias de
calendário); a limpeza popup e as migrações mais complexas (`flip-gate-test`,
`b5-rotate-v2`, `fase0-baseline-shots`) ainda não foram piloted, pelo que a
proposta mantém margem. O desvio do piloto 2 (voto de 2→3 humanos) está
registado acima e confirmado na Q2 A (2027-01-01T14:22:56Z).

### Lote 1 — limpezas `leave_room` → UI (padrão do piloto 1; Q2 A)

Ambiente comum: backend :3001 (`BOT_DELAY_MS=100`, `FLIP_GATE_ENABLED=0`,
`RATE_LIMIT_*_PER_MIN=200`) + vite dev `http://localhost:5173/`; comandos em
primeiro plano com `timeout`; prova por equivalência antes/depois no mesmo
ambiente; `node --check` e contagem de ocorrências do handle em cada script.
Logs em `C:\Users\pcco0\AppData\Local\Temp\fase9-*.log`.

- **`verify-selbadge.cjs` (linha 42):** limpeza por socket → UI («Sair» +
  confirmação D13) nos 4 runs. Antes: 19/19 ALL OK, exit 0, SHA-256
  `3a137fe06a45bbab7b455c7982392e3cb144f038b43d76137a0f172203dcdeb5`.
  Depois: 19/19 ALL OK, exit 0, `cleanup UI {"sair":true,"confirmar":true}` ×4,
  0 ocorrências do handle, SHA-256
  `2cdd1ef1a1df8f4d8e3d6e5c23b1384e831012225f334dce434e51a5b7f5ee5b`.
  **Estado: migrado e verde.**
- **`verify-portrait.cjs` (linha 41):** mesma migração. Antes: 6 PASS + **1 FAIL
  pré-existente** («lobby 390px: todos os botões na mesma linha» — a top-bar do
  lobby faz wrap em 2 linhas a 390px), exit 1, SHA-256
  `322483b1e88c5e47a2876dce3b8571b30f56408424d6d59b0ff91dae97e078c9`.
  Depois: **exatamente os mesmos 6 PASS com valores idênticos e o mesmo 1 FAIL**
  (dados iguais), `cleanup UI true/true` ×2, 0 ocorrências do handle, SHA-256
  `e79d582b979b3fc4c8211c82382ec941f778277b82843462da74ee093ca0d026`.
  **Prova de pré-existência:** o run ANTES usou o script original e
  `git status`/`git diff HEAD` em `client/ server/ shared/` estão vazios (app
  byte-idêntica ao HEAD). **Decisão pendente (Q3):** a expectativa do lobby a
  390px parece desatualizada (top-bar cresceu, ex. seletor G3); a asserção
  **não** foi enfraquecida. **Decisão registada (Q3 A, 2027-01-01T14:27:30Z):**
  falha pré-existente conhecida, asserção mantida intacta; não bloqueia o lote.
  **Estado: migrado por equivalência; 1 falha pré-existente conhecida (Q3 A).**
- **`measure-portrait.cjs` (linha 35):** mesma migração (script sem checks —
  mede e imprime). Antes: exit 0, SHA-256
  `77e8fafead85b48051d208da0f06f04bb3036f57f944e900a9c83304a70bebdb`.
  Depois: exit 0, `cleanup UI true/true`, 0 ocorrências do handle, SHA-256
  `1dce471bf7a527d6526470a65aa83b8da36b399f8c66375d7bc744262590ba52`.
  Diff normalizado antes/depois: apenas a largura do código de sala aleatório
  (66 vs 70 px, fonte proporcional) e a linha de log do cleanup.
  **Estado: migrado e verde.**

### Lote 2 — limpezas → UI + atualização de tiers (matriz #8)

- **`ghost-test.cjs` (linha 31):** helper `cleanup(page)` por socket → UI
  («Sair» + confirmação D13 condicional) nas 2 chamadas (touch e rato, a meio
  do jogo). Antes: 6/6 ALL OK, exit 0, SHA-256
  `a97218e488bb9fed32ac40730f8e168aebb688fe7548a716dac6adb0a339f59d`.
  Depois: 6/6 ALL OK, exit 0, `cleanup UI {"sair":true,"modal":true,"confirmar":true}`
  ×2, 0 ocorrências do handle, SHA-256
  `78fcd516c26940be4232319c4bf035d62c69ff870a1d4e12ad386e250c2605d6`.
  Logs: `fase9-ghost-{before,after}.log`. **Estado: migrado e verde.**
- **`check-lobby-pt.cjs` (linha 5):** limpeza por socket → UI; no lobby o
  «Sair» sai direto (sem modal D13) — variante com confirmação condicional.
  Antes: exit 0, labels capturados, SHA-256
  `0fb90f96db4ab3b74a727372ec39654428afbecff397d4a5ad07662f1ff61997`.
  Depois: exit 0, **labels idênticos** (diff vazio), `cleanup UI
  {"sair":true,"modal":false,"confirmar":null}`, 0 ocorrências do handle,
  SHA-256 `f109fc2e8bb1b87a8ab9088ab3ba92ba33f15d1498814a6c40e89a980d841a57`.
  Logs: `fase9-lobbypt-{before,after}.log`. Limitação: o script não escuta
  erros de página (a prova «zero erros de página» da matriz assenta no exit 0
  e no `.catch`). **Estado: migrado e verde.**
- **`desktop-big-test.cjs` (linha 8):** limpeza → UI **e** expectativas
  atualizadas para os tiers atuais, conforme a prova validada da matriz
  («larguras nos níveis atuais, incluindo 1000/1400 px; rever comentários
  desatualizados»). **Prova da desatualização:** run ANTES com o script
  original → 3 FAIL a 1280px (esperava 72px/14px/150px; atual 58×86/12px/104px
  — tier tablet 1000–1399px do AGENTS.md); app byte-idêntica ao HEAD (git
  limpo). Sonda temporária (`fase9-tier-probe.cjs`, em Temp) mediu: 1000px e
  1399px → 58×86/12px/104; 1400px → 72×106/14px/150. Depois da atualização:
  **10/10 ALL OK**, exit 0, cleanup UI ok ×5, 0 ocorrências do handle, SHA-256
  antes `23310a49fd838751596993e1666d00c6eb9db1417485c7aa4f7981d18dfb6451` →
  depois `c972e470efe0de0db96a1d87101e8bf0a1cfd7f12f39d6c0475ec454ce5e9598`.
  Checks: 1400px 72×106/14px/150; 1280px 58×86/12px/104; fronteira 1000px
  58px; 900px 52px; mobile 390px 52px/9px. Logs: `fase9-dbig-{before,after}.log`.
  **Estado: migrado e verde (tiers atuais).** Nota: a atualização de
  expectativas ampara-se na prova validada da matriz #8 (Q1 A); fica registada
  aqui para eventual veto do utilizador.

### Lote 3 — `hover-test` e `home-test` (linhas 33 e 32)

- **`hover-test.cjs` (linha 33):** as 2 limpezas por socket → helper
  `cleanupUI` («Sair» + confirmação D13 condicional); comentário de cabeçalho
  atualizado (hover é o default aprovado em ponteiro fino — a matriz #33
  sinalizava comentários desatualizados); **guarda de `preview-hover.html`
  preservada intacta**. Antes: 7/7 ALL OK, exit 0, SHA-256
  `62187aab83b7e0fce000add6bb583026de4df0a14436f3855e504d671ac4ee69`.
  Depois: 7/7 ALL OK com **valores idênticos** (62→68, 706→681, joker 58/58,
  guarda `false`), `cleanup UI {"sair":true,"modal":true,"confirmar":true}` ×2,
  0 ocorrências do handle, SHA-256
  `a7a7a1ee0b7c451f2016ca8771dce2a3424d110ee3e631e6cfed7ed6095924a6`.
  Logs: `fase9-hover-{before,after}.log`. **Estado: migrado e verde.**
- **`home-test.cjs` (linha 32):** escuta de `inviteToken` por socket →
  **captura do link de convite pela UI visível**: patch de
  `navigator.clipboard.writeText` para registar o que o botão «Link» copia
  (App.jsx `copyInviteLink`) + clique no botão; o token é extraído do URL
  capturado e a página 3 navega pelo **próprio link capturado**. Limpezas por
  socket → UI («Sair»; no lobby sai direto e liberta o lugar). Antes: 13/13
  ALL OK, exit 0, SHA-256
  `8be2f06c27f3a267aac026e2859974114f7eebb47a989f1912db76c784ec0a6d`.
  Depois: **15/15 ALL OK**, exit 0 — link capturado
  `http://localhost:5173/?room=…&convite=…`, token de 12 chars, entrada sem
  password pelo link capturado, limpezas `modal:false` ×3 (saída direta no
  lobby), 0 ocorrências do handle, SHA-256
  `73848dfcbd78946152a67789d75a280d634d58fb50b17e1abfecc760cf1f13f6`.
  Logs: `fase9-home-{before,after}.log`. Nota: 2 controlos novos (clique no
  botão Link; link copiado pela UI) substituem 1 check de captura por socket —
  asserções de fundo preservadas. **Estado: migrado e verde.**

### Lote 4 — esperas `connected` → DOM (linhas 15 e 27)

Sinal DOM usado (a app renderiza o próprio estado de ligação a partir dos
eventos do socket): `.lobby-status.ok` («● online» na home/lobby, App.jsx:435
e NewLobby.jsx:95) ou `.net-dot.ok` (top-bar do jogo, App.jsx:495) — equivale
a `socket.connected` sem handle da página.

- **`fase7-bugfix-repro.cjs` (linha 15):** `waitConnected` por
  `window.__socket.connected` → `waitForFunction` nos seletores DOM acima.
  Antes: exit 0, JSON de medições capturado, SHA-256
  `a5abbe94e62dca9335b194d15069e8a8e23b68cb2d5119ec69d06924d84f60bd`.
  Depois: exit 0, **JSON idêntico** (diff vazio), 0 ocorrências do handle,
  SHA-256 `a88ff053fcdde44217e9ec3b1ba872efe890732ed488e750482556a169f2c592`.
  Logs: `fase9-bugfix-{before,after}.log` (tags `antes`/`depois` nas capturas).
  **Estado: migrado e verde.**
- **`fase7-scroll-test.cjs` (linha 27):** mesma migração de `waitConnected`.
  Antes: exit 0, JSON capturado, SHA-256
  `67f4399d5903ca140f832b4a25a65939c36fd6a4905f65d40201df2b647c81e3`.
  Primeiro run DEPOIS falhou com `ERR_CONNECTION_REFUSED` em `localhost:5173`
  **antes de qualquer espera** (infraestrutura transitória — o vite dev
  respondeu 200 imediamente depois; há muitos TIME_WAIT para a 3001 pela
  rotatividade de ligações E2E); **repetição do mesmo ficheiro migrado:
  exit 0, JSON idêntico** (diff vazio), 0 ocorrências do handle, SHA-256
  `05ad1a8ade30ff8da5e1b195726902117b1c6ba72f6f807c1f9cc00a53e9f746`.
  Logs: `fase9-scroll-{before,after}.log`. **Estado: migrado e verde**
  (falha transitória de rede registada, não relacionada com a migração).

### Lote 5 — fase via hook DOM e ligação via indicador DOM (linhas 17 e 38)

- **`fase7-d13-check.cjs` (linha 17):** escuta `game_state` por socket
  (`window.__last`) → fase lida do hook DOM sancionado `data-phase` em
  `.game-root`; bloco de hook substituído por espera de `.lobby-screen`.
  Antes: 9/9 ALL OK, exit 0, SHA-256
  `f7bcde90f5ce367b9667fc092af61deb4448f48e422ce3931e692438353eef47`.
  Depois: 9/9 ALL OK, **checks idênticos** (incl. `phase=contra` e
  `phase=lobby` lidos do DOM), exit 0, 0 ocorrências do handle e de
  `window.__last`, SHA-256
  `2310f2521fdb40b08592e967ba7d1877a932dd3072bc2a4244652d6528e6672e`.
  Logs: `fase9-d13-{before,after}.log`. **Estado: migrado e verde.**
- **`pwa-rotation-no-reload-test.cjs` (linha 38):** espera e leitura de
  `window.__socket?.connected` → indicador DOM de ligação
  (`.lobby-status.ok` / `.net-dot.ok`); `page.on("framenavigated")` é
  Puppeteer e fica intacto. Antes: 12/12 ALL OK, exit 0, SHA-256
  `7f1d864511c13c438a01cfec4eda777f885097bb79dc875639d6494561f41ba7`.
  Depois: 12/12 ALL OK, **output byte-idêntico** ao antes, exit 0, 0
  ocorrências do handle, SHA-256
  `663a3cab381ec507c41b6a26f957d1019a8f252001bb36eb5543a9071c08b9d9`.
  Logs: `fase9-protnr-{before,after}.log`. **Estado: migrado e verde.**

### Lote 6 — `flip-gate-test.cjs` (linha 29; gate ativo + cliente próprio)

- **Ambiente:** backend reiniciado com o gate **ATIVO** (sem `FLIP_GATE_ENABLED=0`;
  `BOT_DELAY_MS=100`, rate limits 200) — o teste exige o gate ativo (cabeçalho do
  script). Salas em memória perdidas no reinício (só salas de teste locais);
  vite dev :5173 inalterado.
- **Migração:** página só via UI/DOM; DTO e asserções de protocolo via cliente
  Socket.IO próprio sentado («Sonda», entra antes dos bots). Consequências
  registadas no cabeçalho do script: sala com 2 humanos + 2 bots; voto A6 com
  2 votantes (clique UI + `start_game` da Sonda); o gate exige ack de **todos**
  os humanos ligados, logo a Sonda emite `opening_flip_done` no fim da animação
  (caption final / overlay ausente) — sem isso só o fallback de 15 s limparia o
  gate; ação direta `drawDeck` emitida pela Sonda durante o pending; muestreo
  limitado pelo sinal DOM de fim de animação, porque o pending só termina após
  o ack da Sonda; check de mão pós-flip compara o DOM da página com o DTO de
  viewer da Sonda (ambos os lugares recebem 7 cartas — a igualdade mantém-se;
  nuance registada).
- **Antes (script original, gate ativo):** 27/27 ALL OK, exit 0 — flip de 114
  cartas, 100 pares, gate aberto por ack 1 ms após o overlay. SHA-256
  `3733a4d8140f7569849e4156947265ed42e926c37b806c6d8011bef66c21b014`.
- **Depois (migrado, mesmo ambiente):** **29/29 ALL OK**, exit 0 — flip de 39
  cartas (comprimento aleatório por run), 32 pares, `FLIP_PENDING` com ack
  idêntico, gate aberto **2944 ms** após o ack da Sonda (ack-driven, <5 s; o
  ack automático da página chegou ~3 s depois, dentro do outro da animação —
  muito antes do fallback de 15 s), mão publicada/renderizada dto 7 = dom 7,
  evento `opening_flip_done` registado, checks F5 verdes, 0 ocorrências do
  handle e de `window.__last`. SHA-256
  `d2a56803e56b9376b1afa78b2cf2731e5513fffce45b678cdb7d548202f3c04a`.
- **Comparação:** o comprimento do flip é aleatório por run (posição do K♥),
  pelo que a comparação é por checks (os 27 originais preservados + 2 novos:
  entrada da Sonda; overlay removido após o gate) e invariantes, não
  byte-a-byte. Logs: `fase9-flipgate-{before,after}.log`.
- **Estado: migrado e verde (gate ativo).**

### Lote 7 — `b5-rotate-v2-test.cjs` (linha 2; alias `s` + `create_room` por socket)

- **Ambiente:** corre por omissão contra **vite preview**
  (`http://127.0.0.1:4173/`, build de produção — preview reiniciado para este
  teste) + backend :3001; o flow é só de lobby (sem início de jogo), pelo que o
  gate ativo não interfere.
- **Migração:** `create_room` pelo socket da página (alias `s`) → cliente
  Socket.IO próprio («Sonda») que cria a sala e recebe o ack com
  `code`/`seatId`/`seatToken`; a página apenas semeia Web Storage
  (`continental_roomCode`/`continental_name`/`continental_seatId`/
  `continental_seatToken` — API Web pura) e recarrega, reconectando pela
  própria app com o `seatToken` (mesmos paths do servidor: `create_room` +
  `reconnect_room`); `window.__socket.disconnect()` → `son.disconnect()` antes
  do reload; espera de ligação → indicador DOM (`.lobby-status.ok` /
  `.net-dot.ok`). Clipboard, toast, rotação e flows de URL já eram UI/DOM e
  ficaram intactos.
- **Antes (original, preview):** 15/15 ALL OK, exit 0, SHA-256
  `25ed2684b5a62ce233d112d1ee08f005af8070c7d17a45227b837205a6327c97`.
- **Depois (migrado, mesmo ambiente):** **15/15 ALL OK**, **checks idênticos**
  (diff vazio em nomes+estado), exit 0, 0 ocorrências do handle, SHA-256
  `d2c5e065f5658fd1e63a31c047b2ea659a2480b52403c4828961909d3fb68bf7`.
  Logs: `fase9-b5-{before,after}.log`.
- **Nota B7:** por correr contra o build de produção (preview) sem qualquer
  handle, este script é também candidato a controle positivo pós-B7 em preview.
- **Estado: migrado e verde.**

### Lote 8 — `afk-seat-test.cjs` (linha 1; listener `game_state` → hooks DOM)

- **Script:** `afk-seat-test.cjs` (matriz #1, «Migrar»). Única ocorrência do
  handle: `window.__socket.on("game_state", …)` para capturar `window.__last`
  (usado no check «o jogo arrancou» via `phase` e no reclaim via `viewerSeatId`).
- **Decisão de ambiente (registada):** o header do script exige
  `FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`. Com o gate
  **ativo** o flip inicial nunca completaria com o humano AFK (o ack de
  `opening_flip_done` é exigido a todos os humanos ligados), pelo que o teste
  não faria sentido. Backend reiniciado para o env documentado
  (`FLIP_GATE_ENABLED=0 TURN_TIMEOUT_MS=4000 BOT_DELAY_MS=100`,
  `RATE_LIMIT_*=200`) **antes do ANTES e mantido igual no DEPOIS**; o
  comportamento com gate ativo fica coberto pelo `flip-gate-test` (Lote 6) e
  será revalidado nas regressões (T10).
- **Migração:** removido o listener `game_state`/`window.__last`; check
  «o jogo arrancou» → hook DOM `.game-root[data-phase]` (poll curto de 15 s só
  para tolerância de timing de render; a asserção é a mesma — a fase saiu do
  lobby); check de reclaim → `!modal && .hand-card > 0`, equivalente ao
  anterior `viewerSeatId` porque o servidor só povoa `cards` para o viewer
  sentado (DTO de espetador tem sempre `cards: []`); adicionada a limpeza UI
  padrão no fim (`Sair` → modal D13 `confirm-leave-modal` → `Sair da sala`),
  sem asserção nova (linha de log informativa apenas).
- **Antes (original, vite dev :5173):** 6/6 PASS, ALL OK, exit 0, modal aos
  16 s, reclaim `handCards=7 viewerSeatId=seat1`, SHA-256
  `1fafb3f77dd8e8493bc53ccabe9e73a6a3a77e252e05389722709db972184e35`.
- **Depois (migrado, mesmo ambiente):** **6/6 PASS, ALL OK**, exit 0, **checks
  e textos do modal idênticos** (`handCards=0 label="7 cartas"` durante o
  modal; reclaim `handCards=7 label="7 cartas"`), modal aos 21 s (variância
  normal: 3 strikes × 4 s + jogadas dos bots), cleanup com
  `modal de confirmação=true`, 0 ocorrências do handle, SHA-256
  `ac89969af779afc2d77d2452e44e5f91030fd750642f284d17ffeed8f57ad029`.
  Logs: `fase9-afk-{before,after}.log`.
- **Estado: migrado e verde.** (17/20 «Migrar».)

### Lote 9 — `fase0-baseline-shots.cjs` (linha 10; setup + drive por socket → Sonda + UI)

- **Script:** `fase0-baseline-shots.cjs` (matriz #10, «Migrar»; alias `s` ×2 —
  `create_room`/`add_bot`/`start_game` e `action` via socket da página, mais
  listener `game_state` → `window.__lastState`). 5 viewports + regressão D12
  «Ver jogo».
- **Decisão de ambiente (registada):** backend com `FLIP_GATE_ENABLED=0`
  (a Sonda é cliente raw e nunca faz ack de `opening_flip_done`, logo com o
  gate ativo o arranque ficaria bloqueado), `BOT_DELAY_MS=100`,
  `RATE_LIMIT_*=200` e **`TURN_TIMEOUT_MS` sem override (default 90 s)** — o
  gap entre o disconnect da Sonda e o reconnect da página (~2–4 s) não pode
  comer strikes AFK. Gate ativo fica coberto pelo `flip-gate-test` (Lote 6) e
  pelas regressões (T10).
- **Migração:** setup (`create_room` + 3× `add_bot` + `start_game`) → cliente
  Socket.IO próprio («Sonda», ack com `code`/`seatId`/`seatToken`, disconnect
  antes do reload — padrão provable do Lote 7); página só semeia Web Storage
  (`continental_roomCode`/`continental_name` localStorage;
  `continental_seatId`/`continental_seatToken` sessionStorage) e recarrega,
  reconectando pela própria app; espera de ligação → indicador DOM
  (`.lobby-status.ok` / `.net-dot.ok`); drive do turno 100 % por UI/tap:
  comprar = clique em `.pile.draw-pile.clickable`; descartar = selecionar 1
  `.hand-card` (tap alterna seleção, estado local) + botão «Descartar»
  (enabled só com `canDiscard && selected.size===1`); contra = «Passo»
  (`.contra-pass-btn`) ou tap no monte quando decidor
  (`.game-root[data-contra-decider="true"]`). Critério de saída do loop:
  `discardCount >= 3` **não tem equivalente DOM** (o cliente não renderiza
  contador de descarte — verificado por grep) → substituído por
  `actions >= 3` (ações próprias bem-sucedidas), que garante mesa neutra e
  visível a meio do jogo; os campos informativos `statePhase`/`discardCount`
  por viewport (vinham do listener removido) foram retirados — `phase` já vem
  de `.game-root[data-phase]`. Diferença de comportamento registada: no
  contra, o original só passava quando `queue[0]===me`; o migrado passa
  sempre que é decidor (ação neutra equivalente na prática). Cleanup UI
  padrão adicionado no fim (`Sair` → modal D13 → `Sair da sala`).
- **Antes (original, preview :4173):** ALL OK, exit 0 — 5 viewports em
  `phase="discard"` com `handCards=8`, `discardCount=3`; D12 completo
  (`badgeText="Modo espectador"`, `handCardsAsSpectator=0`,
  `phaseAsSpectator="discard"`); `humanActions=4`, `errors=[]`, SHA-256
  `0ec97d07e7bd1a88f4d91b753fa489591798f8c667d6e7d8a674fefa1783d10f`.
- **Depois (migrado, mesmo ambiente):** **ALL OK**, exit 0 — **estado final
  idêntico** (5 viewports em `discard` com 8 cartas; D12 idêntico incl.
  `badgeText`; `errors=[]`), `humanActions=6` (novo mecanismo de drive),
  cleanup `modal de confirmação=true`, 0 ocorrências do handle, SHA-256
  `86a8e41d24111a313857eb089ee9975e059332d6ccad5ab52b117b57ccee62b8`.
  Logs: `fase9-fase0-{before,after}.log`.
- **Estado: migrado e verde.** (18/20 «Migrar».)

### Lote 10 — os 2 scripts só-locais (linhas 6 e 37; Q13 A)

- **Scripts:** `check-prod-lobby-pt.cjs` (matriz #6) e `prod-hover-check.cjs`
  (matriz #37) — classificar como **só-locais** (Q13 A): ambos **criam
  salas/jogos**, o que é proibido em produção. O `check-prod-lobby-pt`
  tinha o URL de produção **hardcoded**; o `prod-hover-check` aceitava
  `[baseUrl]` mas com default de produção.
- **Migração (ambos):** URL passa a argumento com **default local**
  (`http://127.0.0.1:4173/`, preview = build de produção local) e **guarda
  que recusa URLs de produção** (`vercel.app`/`onrender.com` → exit 2,
  verificado nos dois); cleanup `leave_room` por socket da página →
  cleanup UI padrão (`Sair`; no lobby sai direto — `modal=false`; a meio do
  jogo abre o modal D13 — `modal=true` — e confirma «Sair da sala»). No
  `prod-hover-check` os nomes dos checks mantêm o prefixo histórico
  «produção:» para o diff antes/depois ficar comparável (documentado no
  header). Mais nada mudou.
- **Antes:** `check-prod-lobby-pt` corrido contra o preview local através de
  **cópia temporária com apenas o URL hardcoded substituído** (diff de 1
  linha verificado; original intocado, hash
  `b3ae7af15e67258bbaaa9ebee2f2d2bfbbce001e785da01ac01f357e978a9129`) —
  exit 0, labels `buttons=["Link","","Adicionar bot","Começar jogo (0/1)","Sair"]`,
  `seats=["Tua preparar...","Livreà espera"×3]`. `prod-hover-check` corrido
  com argv local (original intocado, hash
  `391b16f08c2543bec976b0b78f35b5c12d7f010a2055d4a13e9380ee9191be21`) —
  2/2 PASS ALL OK (hover 62→68 px, top 706→681; 0 chevrons).
  **Nenhuma execução tocou em produção.**
- **Depois (migrados, mesmo ambiente, default local):** `check-prod-lobby-pt`
  exit 0 com **labels byte-idênticos** ao antes, cleanup `modal=false`, SHA-256
  `b2f97aacc8a50a1a58c2924a87c3fd831e7f5a890f5100abb239ca78228e05bc`;
  `prod-hover-check` **2/2 PASS ALL OK com números idênticos** (62→68 px,
  706→681; 0 chevrons), cleanup `modal=true`, SHA-256
  `4a1a17f08583a408df5ce8c0dc196093a82a2f492ea9e5db73f5a8e76ba52c32`.
  Logs: `fase9-checkprodlobby-{before,after}.log`,
  `fase9-prodhover-{before,after}.log`.
- **Estado: migrados e verdes.** (20/20 «Migrar» — lote de migrações
  concluído.)

### Lote 11 — limpezas popup §5 (flows-test, drag-unified-test, drag-anim-test, ux-fixes-test)

- **Prova de código morto no cliente atual:** `.contra-panel` / `ContraModal` /
  `CONTRA_MODE` ausentes de `client/src` (grep vazio); «Passar» só em
  comentários históricos (`useDrag.js:210`, `game.css:282` — botões popup
  «Comprar/Passar»); «Pegar» só como texto explicativo no modal de regras
  (`GameModals.jsx:61`, `h3`; o único botão desse modal é «Fechar»). Nenhum
  botão atual contém «Passar» ou «Pegar» → as branches modais eram mortas.
- **Env comum ANTES/DEPOIS:** backend :3001 com `FLIP_GATE_ENABLED=0`,
  `BOT_DELAY_MS=100`, `RATE_LIMIT_*=200`, `TURN_TIMEOUT_MS` default (90 s),
  `CONTRA_DECISION_MS` default (10 s); alvos `vite dev` :5173 (URL hardcoded
  nos 4 scripts, inalterada).
- **`flows-test.cjs`** (SHA-256 `a0b3287e…` → `cd5d66d4…`): removidas as
  branches modais «Passar»/`«Pegar»` de `passContraWindow`/`buyContraWindow`
  + comentário. ANTES: FLOWS TEST: OK (todas as secções `ok:true`,
  `ERRORS: none`). DEPOIS: FLOWS TEST: OK, `ERRORS: none`.
  Logs `fase9-flows-{before,after}.log`.
- **`drag-unified-test.cjs`** (`e3f5e757…` → `86a219ce…`): removidas as
  branches modais «Pegar»/`«Passar»` do evaluate de contra em
  `untilMyDiscard` + comentário. ANTES: desktop ALL OK (6/6), mobile ALL OK
  (6/6), `all` ALL OK (12/12). DEPOIS: **desktop, mobile e `all` ALL OK** —
  mesmos checks (prova da matriz satisfeita).
  Logs `fase9-dragunified-{desktop,mobile,all}-{before,after}.log`.
- **`drag-anim-test.cjs`** (`405a615c…` → `51e3bee1…`): removida a branch
  modal «Passar» do evaluate de contra + comentário (diff contra o backup
  confirma que só essas 2 linhas de código saíram). **Flake do TEST 2 —
  pré-existência provada:** a assinatura «0 of 0 samples, mão N→N» ocorre
  exatamente quando o loop «reach discard phase» quebra na **fase global**
  de descarte durante o passo de um **bot** (mão=7, o humano ainda não
  comprou → drop rejeitado por não ser a vez). Estatística no mesmo env:
  ORIGINAL 16 runs → 14 OK (mão=8) + 2 FAILED (mão=7); MIGRADO 7 runs →
  5 OK (mão=8) + 2 FAILED (mão=7). Raiz no código (`break` em
  `s.phase === "discard"` sem exigir a vez própria; o `flows-test`
  documenta o mesmo problema no comentário da secção 3). Registada
  separadamente conforme a matriz; **asserção intacta**; decisão pendente
  (ex.: exigir a vez própria no predicado de espera) — não alterada sem
  autorização. Logs `fase9-draganim-{before1,before2,after1,after2}.log`.
- **`ux-fixes-test.cjs`** (`a69f562e…` → `1343f15a…`): removidos (i) a branch
  modal «Passar»/`«Pegar»`/`«Fechar»` de `dismissModal`, (ii) o
  `hasModal`/`.contra-panel` + `break` do loop principal e a branch modal
  «Passar», (iii) o bloco «contra modal rotation» (morto em modo tap) —
  **substituído pelo equivalente contra tap**: rotação 844×390 → hit-test
  real no alvo (botão «Passo» ou monte, conforme o papel) → tap real →
  passa se a janela fecha OU a decisão muda (tolerância idêntica à do teste
  popup original). O loop de resume (só popup) foi removido — em modo tap o
  original também não o executava.
  - **ANTES** (6 runs do original no total): FAIL «landscape: strip das
    minhas abertas full-width» em **6/6 runs**, com valores idênticos
    (overlay `{l:245,w:354,h:2}` vs actions `w=844`) — a asserção espera
    full-width, mas o CSS deliberado em
    `@media (orientation: landscape) and (max-height: 500px)` define
    `.melds-zone-me-overlay { left:50%; transform:translateX(-50%);
    width:min(42%,460px) }` (`game.css:1031`; 42 % de 844 = 354 px).
    **Asserção desatualizada face ao CSS atual — decisão pendente do
    utilizador; mantida intacta.** Flake RNG adicional no ANTES:
    «double-click nao descarta» falhou 1× por um descarte de bot entre as
    duas leituras (mão 7→7 — o duplo clique não descartou). Check de contra
    no ANTES: lógica invertida em modo tap — só registava «skip» quando
    havia janela de contra aberta naquele momento (1 de 3 runs); nos outros
    não registava nenhum check de contra.
  - **DEPOIS** (3 runs): checks «contra tap» **verdes nos 3 runs**
    (hit-test no monte após rotação, `which:"deck"`, `hittable:true`; tap
    real registado com a janela a fechar) — agora determinísticos (teste
    real ou skip explícito). FAIL do strip **idêntico ao ANTES** nos 3 runs
    (asserção intacta). Run 3 (mão de 11 cartas, rondas avançadas):
    overlaps «hand-card x hand-timer (29x8)» em landscape e «(24x13)» em SE
    landscape — detetor (`checkLayout`) e app intocados pelo cleanup;
    estado de mão grande em landscape que os 6 runs do original não
    atingiram (mãos 7–9). Registado como questão de geometria da app em
    estados de mão grande em landscape, dependente do estado — **a
    investigar pelo utilizador** (candidato a bug real da app).
  - Logs `fase9-uxfixes-{before,before2,before3,after1,after2,after3}.log`.
- **Guardas negativas preservadas:** `pwa-test.cjs` (referência a
  `offline.html`) intacto — não foi tocado; `hover-test.cjs`
  (ausência de `preview-hover.html`) já migrada no Lote 3 com a guarda
  preservada.
- Hashes ANTES/DEPOIS dos 4 scripts:
  `Temp/fase9-popup-hashes-{before,after}.txt`.

### Lote 12 — decisões Q4/Q5/Q6 aplicadas (aprovadas pelo utilizador: Q4 A, Q5 A, Q6 A)

- **Q4 A — asserção do strip do `ux-fixes-test.cjs` alinhada com o CSS da
  Fase 7** (commit `30fc858` «melds legíveis com janelas 5/3 e scroll
  individual», `game.css:1031`): o check «full-width» passa a
  «landscape: strip das minhas abertas centrado (42%) acima das acoes» —
  centrado horizontalmente (±10 px), largura `min(42% da vw, 460px)` (±10 px),
  `bottom <= actions.top + 2`. Só mexe no teste; CSS intocado. SHA-256
  `1343f15a…` → `622a8369d075bd9c30441fe62a049e906c1e34c1ad2fad9ed86499986cd1c9a8`.
  **Prova: 3/3 runs «UX TESTS: ALL OK»** (strip PASS com `w=354` =
  `expectedStripW=354`, centrado em 422 = vw/2; o run 3 exercitou ainda o
  teste «contra tap» real no botão «Passo»). Logs
  `fase9-uxfixes-q4-run{1,2,3}.log`.
- **Q5 A — predicado de espera do `drag-anim-test.cjs` passa a exigir a vez
  própria.** Hook final: `.hand-timer` (HandTimer.jsx:11-13 — só renderiza
  quando `isMyTurn && seconds>0`). Registo honesto da iteração: a primeira
  tentativa usou `.seat.active` vs `.hand-panel[data-player-seat]` e falhou
  6/6 («never reached discard phase») porque **o lugar local não é
  renderizado como `.seat`** (os seats são só os adversários seat2/3/4 —
  visível nos logs do ux-fixes); corrigido para `.hand-timer` na mesma
  mudança. SHA-256 `51e3bee1…` → `6e2d98f559a0c2435c1275f1fca114a24eac34436dc64dacb780246b3cd62e47`.
  **Prova: 8/8 runs verde, todas com mão=8** no drag (antes da correção as
  falhas ocorriam exatamente com mão=7 — a espera caía no passo de um bot).
  Logs `fase9-draganim-q5-run{7,8}.log` + saída das 6 corridas iniciais.
- **Q6 A — sonda read-only do overlap «hand-card x hand-timer»**
  (`Temp/fase9-timer-probe{,2,3}.cjs` + logs `fase9-timer-probe{,2,3}.log`):
  mão inflada por compras de contra até **14 cartas**; 13 estados medidos em
  844×390 e 667×375 (sem seleção; seleção no extremo esquerdo, meio e extremo
  direito), com o timer visível e `pointer-events: auto` — **zero overlaps
  hand-card × hand-timer em todos os estados** e nenhum tap bloqueado (não
  houve overlap para testar). Detalhe observado: o timer desloca-se para a
  esquerda quando o badge de seleção aparece. O overlap visto 1× no run 3 do
  Lote 11 (11 cartas, após rotações + reorder + double-click) **não foi
  reproduzível a pedido**; sem evidência de impacto funcional. Classificação:
  **known issue visual candidato, dependente de estado transitório**
  (hipótese: medição a meio de transição de `transform` após rotação/reorder)
  — **adiada para pós-release**; a guarda `checkLayout` mantém-se intacta.
  Se reaparecer em T07/T10: capturar screenshot + estado DOM nesse momento.

### Lote 13 — T07: revalidação dos 19 scripts Dev em `vite dev` (18 restantes + probe-scroll do piloto 3)

- **Método (padrão do piloto 3):** cada script correu em primeiro plano com
  `timeout`, apenas contra `vite dev` (`http://localhost:5173/`, default de
  todos), backend :3001 comum (env do Lote 11/12), sem edição de código —
  exceto a edição prescrita pela própria matriz no #22 (abaixo). Logs em
  `Temp/fase9-dev-*.log`. Resultado por script (prova de aceite da secção 3):

| # | Script | Resultado | Evidência |
|---:|---|---|---|
| 3 | `capture-melds-stress.cjs` | **OK** | 28/28 estados (7 rondas × 4 layouts): `clipped=0 scrollZones=0 scrollGroups=0 symbolOverlaps=0 overlaps=0` em todos; MATRIX DONE, 0 erros |
| 4 | `capture-rounds-matrix.cjs` | **OK** | 28/28 estados: `clipped=0 scrollZones=0 overlaps=0` em todos; MATRIX DONE, 0 erros |
| 11 | `fase6-landscape-repro.cjs` | **OK** | 3 problemas cobertos nos mesmos estados: melds dentro do feltro (`dentro do felt=true` em todas as zonas); lift da selecionada ~12 px em landscape; descarte **não** escurece fora da vez (`opacity: 1` — o fix de `ui.css:139`) |
| 12 | `fase6-shots.cjs` | **OK** | revalA vs revalB: **24/24 PNGs byte-idênticos** (FREEZE_CSS) — determinismo provado em dev |
| 13 | `fase6-touch-lift.cjs` | **OK** | `selected:true, liftPx:8` em 844×390 e 932×430 — seleção por toque preservada em landscape |
| 14 | `fase7-axe-audit.cjs` | **OK** | **0 violações WCAG A/AA em 12 estados** (6 vistas × 2 viewports); color-contrast «incomplete» informativo; alvos <44 px listados (informativo, app inalterada) |
| 16 | `fase7-contra-shots.cjs` | **OK** | 3 viewports com `phase="contra"`, nota «+ multa», botão «Passo» (rect `pass`) e pilha — estados do contra tap capturados |
| 18 | `fase7-d14-check.cjs` | **OK** | 16/16 PASS, ALL OK (badge só no desligado, zero shift de layout) |
| 19 | `fase7-d14-orient.cjs` | **OK** | 12/12 PASS, ALL OK (3 badges simultâneos sem sobreposição nos 2 viewports) |
| 20 | `fase7-d15-check.cjs` | **OK** | 12/12 PASS, ALL OK (métricas dos badges, sem quebra de linha indevida) |
| 21 | `fase7-d2d3-shots.cjs` | **OK com nota** | before/after: home e lobby **byte-idênticos**; mesa difere em **≤5 pixels (0,0004 %)** entre corridas do mesmo modo — nonce de renderização localizado com sonda de diff de PNG (`Temp/fase9-pngdiff.cjs`), bbox minúsculo na zona do topo; métricas idênticas |
| 22 | `fase7-d5-check.cjs` | **OK com edição prescrita** | Matriz prescreve «espera do segundo cliente por DOM»: substituída a espera `window.__socket.connected` do p2 por indicador DOM (`.lobby-status.ok` / `.net-dot.ok`); SHA-256 `…` → `2c215f97a66d91718c9a4dc14d95aaa6cbf7898b80985506910d605f607f2a5d`; re-run com **resultados idênticos** (trap 8/8, Escape devolve foco, popup de password com foco no input) |
| 23 | `fase7-d6-check.cjs` | **OK** | 10/10 PASS, ALL OK (movimento reduzido e animações normais preservados) |
| 24 | `fase7-flip-rotate.cjs` | **OK** | rotação a meio do flip: `depoisRotacao` = `maisTarde` (animação assenta, sem deformação), todas as cartas `inViewport` |
| 25 | `fase7-landscape-probe.cjs` | **OK** | geometria landscape sane no pior caso: zoneTop abaixo do seatTop, strip centrado (354 px = 42 %), pilhas centradas |
| 26 | `fase7-repro-melds.cjs` | **OK** | corre limpo (exit 0), geometria do estado do reporte impressa em todos os viewports (2312 linhas, sem erros); avaliação de sobreposição feita pelo #40 |
| 30 | `gate-pixshots.cjs` | **OK + baseline** | capture **«preB7»** gravado em dev: 10 PNGs (5 vistas × 2 viewports) + `gate-preB7-rects.json` — baseline para o diff pixel pós-B7 (T08) |
| 36 | `probe-scroll.cjs` | **OK** (piloto 3) | já revalidado: dev com todos os valores idênticos ao preview exceto `swControlled` (esperado) |
| 40 | `repro-melds-overlap.cjs` | **Limitação conhecida (Q7 A)** | corre limpo, mas o estado de stress default (4 jogadores × 3 grupos, roundIndex 5) mostra **overlaps residuais em 3/7 viewports extremos** (667×375: `actionsVsHandCards`; 734×283: vários; 1540×668: `topVsPiles` + seats); os 4 viewports mainstream (844×390, 932×430, 852×393, 1280×720) estão **limpos**. App intocada — não é regressão da Fase 9. **Classificado como limitação conhecida por decisão Q7 A (2027-01-01): investigação adiada para pós-release; guards intactas; não bloqueia B7/regressões** |

- **Notas:** (1) a edição do #22 é a única alteração de código em scripts Dev e
  vem prescrita na própria matriz (linha 22); (2) a sonda `fase9-pngdiff.cjs`
  (diff de PNG via canvas) fica em Temp e será reutilizada no diff
  `gate-preB7` vs `gate-posB7` da etapa B7; (3) nenhum script Dev foi executado
  contra preview ou produção.
- **Classificação Q7 A (2027-01-01):** os overlaps residuais do #40 ficam
  registados como **limitação conhecida** do estado de stress extremo em
  viewports extremos (667×375, 734×283, 1540×668); os viewports mainstream
  estão limpos. Investigação **adiada para pós-release**; guards intactas;
  não bloqueia B7 nem as regressões (que usam estados mainstream). Família
  relacionada com a observação Q6 (hand-cards vs controlos das ações em
  landscape curto, possivelmente com `has-my-melds`).

### Lote 14 — B7 (T08): `window.__socket` só em development (2027-01-01)

- **Edição (única mudança de app da Fase 9 até aqui):** `client/src/socket.js`
  — o handle passa de exposição incondicional para
  `if (typeof window !== "undefined" && import.meta.env.DEV) window.__socket = socket;`
  com comentário atualizado («DEV ONLY… never in production builds: no opt-in
  query param, no substitute global»). Exports `socket` (linha 20) e
  `SOCKET_URL` (linha 33) preservados. `client/package.json` não tem script
  `test` — os controlos são build/bundle/runtime, registados abaixo.
- **Build:** `npm.cmd run build` OK — 78 módulos; CSS com o **mesmo hash** do
  baseline (`index-PNEeg89d.css`, inalterado); JS novo `index-CVTXtH6G.js`.
- **Bundle (produção):** `grep -r __socket dist/assets/` → **exit 1, zero
  ocorrências** (o minificador eliminou o ramo morto com `import.meta.env.DEV`
  = false).
- **Runtime preview (build de produção):** sonda `Temp/fase9-b7-probe.cjs` →
  `typeof window.__socket === "undefined"` **e** app ligada
  (`appConnected: true`, indicador `lobby-status ok`) — a app funciona sem o
  handle.
- **Runtime dev (controlo positivo):** `typeof window.__socket === "object"`,
  `socketConnected: true`, app ligada.
- **App funcional em preview sem handle:** `b5-rotate-v2-test.cjs` (URL default
  preview) → **ALL OK** (15/15: criar sala, reconnect por seatToken, rotação de
  convite, join por novo link); `check-prod-lobby-pt.cjs` (default preview) →
  exit 0, labels capturados, cleanup UI ok.
- **Controlo positivo em dev:** `fase7-d14-check.cjs` em dev → **ALL OK**
  (16/16) — scripts Dev com handle continuam a funcionar em `vite dev`.
- **Controlo negativo:** `fase7-d14-check.cjs` contra preview → **exit 1**
  (timeout no `waitForFunction` do handle, linha 51) — scripts dependentes do
  handle **falham** no build de produção, como esperado pós-B7.
- **Sem alteração visual:** `gate-pixshots posB7` em dev vs baseline `preB7`
  (Lote 13) → `gate-preB7-rects.json` vs `gate-posB7-rects.json`
  **byte-idênticos**; diffs de PNG com `Temp/fase9-pngdiff.cjs`:
  6–14 pixels (≤0,0011 %) em bboxes minúsculos — nonces de renderização
  (mesma família do d2d3), dentro de qualquer allowlist razoável.
- **Logs:** `Temp/fase9-b7-{probe,b5-preview,lobby-preview,d14-dev,d14-preview,gate-posB7}.log`.
- **Estado nessa altura:** edição **ainda não commitada**; B7 foi depois
  commitado em `6079883`. Servidores reiniciados para as provas (backend
  `…340d07a7ed51243870c5262a`, dev `…8936fb317d8e4298fcace4cf`, preview
  `…e971605a61ca2ade8f81f042`).

> **Nota temporal:** o pré-voo do Lote 15 regista o estado antes da confirmação
> posterior do utilizador. Os valores atuais de `NODE_ENV` e `VITE_SERVER_URL`
> estão na nota de correção Q15 A no topo; não repetir esse pré-voo.

### Lote 15 — B9 (T09): CORS fail-closed incl. WebSocket (2027-01-01)

- **Pré-voo (Q8/Q9/Q10, respostas do utilizador):** Render `CLIENT_ORIGIN` =
  `https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`
  (lista de 3 origins separadas por vírgula — o código já a parseava assim);
  **Naquele pré-voo, `NODE_ENV` NÃO estava definido no Render** (estado antes da
  confirmação posterior; docs do Render: não é automático) → o modo estrito é chaveado pela presença
  de `CLIENT_ORIGIN` (Q9 B); Vercel `VITE_SERVER_URL` definida como **Secret**
  (Production+Preview, valor write-only — presumido nessa altura como
  `https://continental-game-mp.onrender.com`; posteriormente confirmado pelo
  utilizador). **Q10 A:** fail-closed estrito em produção sem `CLIENT_ORIGIN`
  (403 + log alto), **revertendo a decisão de 12/2026** «degrade-and-allow».
- **Mudanças:** novo módulo puro `server/src/cors.js` (`parseConfiguredOrigins`,
  `DEV_ORIGIN_RE`, `createOriginChecker` — sem listen/efeitos); `server/src/server.js`
  passa a usar o checker em três pontos: (1) middleware Express **antes** do
  pacote `cors` que devolve **403 JSON limpo** para origins negadas (antes 500
  via error callback); (2) callback `origin` do pacote `cors` com o checker;
  (3) `allowRequest` no `new Server(...)` — o engine.io chama-o no handshake de
  **polling E WebSocket upgrade**, logo a allowlist guarda os dois transportes;
  aviso de startup alto quando `isProduction && !configuredOrigins`.
- **Comportamento (verificado old-vs-new com a mesma sonda, `Temp/fase9-b9-debug.cjs`):**
  HTTP negado **500 → 403 JSON limpo**; polling negado **400 "Bad request" →
  403 "Forbidden"**; WS upgrade negado **400 "Bad request" → 400 "Forbidden"**
  (a lib `ws` aborta o upgrade com 400 — a propriedade de segurança é que o
  handshake é **recusado**, nenhum socket é estabelecido); paths permitidos
  inalterados (200/101 + ACAO echo); pedidos sem Origin inalterados (200).
- **Testes:** novo `server/tests/cors.test.js` — **25 testes** (7 unitários do
  módulo puro + 18 de integração com servidores reais spawnados em 4 cenários
  de env: prod com a allowlist real, prod sem CLIENT_ORIGIN (fail-closed +
  warning de startup), dev sem CLIENT_ORIGIN, allowlist sem NODE_ENV — a
  config real do Render hoje). Cobrem HTTP, preflight OPTIONS, handshake
  polling e **WebSocket upgrade real** (101 permitido / recusado negado), com
  e sem Origin. **Suite completa: 327/327 pass, 0 fail** (302 baseline + 25),
  84 suites.
- **Verificação ao vivo (backend local reiniciado com o código novo):** curl
  origin localhost → 200 + ACAO; origin evil → **403 JSON limpo**; health sem
  Origin → 200; polling com origin evil → 403.
- **Re-runs E2E contra o servidor novo:** `b5-rotate-v2` em preview **ALL OK**;
  `fase7-d14-check` em dev **ALL OK**; `afk-seat-test` em dev **ALL OK**
  (fluxo de jogo completo com timers AFK, modal e reclaim).
- **Notas:** (1) o status 400 no WS negado vem da lib `ws` (abort do upgrade) —
  documentado nos testes; o polling negado devolve 403 do engine.io;
  (2) observação pré-existente (verificada também no HEAD): um **reset TCP
  abrupto (RST)** de uma ligação WS estabelecida crasha o processo com
  `ECONNRESET` não tratado — **não introduzido pelo B9**; fechos graciosos
  estão bem; fica sinalizado para revisão de robustez pós-release (fora do
  scope B9); (3) **recomendação nessa altura:** definir `NODE_ENV=production`
  no Render (mudança de env — autorização necessária nessa etapa) para que o
  ramo fail-closed «prod sem CLIENT_ORIGIN» fique alcançável no deployment
  real, e documentar no DEPLOYMENT.md; (4) edições **ainda não commitadas nessa
  altura**; B9 foi depois commitado em `535582b`.
- **Logs:** `Temp/fase9-b9-{debug,debug-old,b5-preview,d14-dev,afk-dev}.log`;
  saída da suite em `npm.cmd test`.

### Lote 16 — T10: regressões completas pós-B7/B9 (2027-01-01)

- **Estado nessa altura:** bateria local executada e decisões residuais registadas
  (**Q11 A** e **Q12 A**). O gate local estava pronto para a decisão de release
  T11; **ainda não havia commits nem push/deploy**. A Fase 9 não estava publicada
  nem fechada. O estado atual e o intervalo de seis commits estão na nota Q15 A
  no topo.
- **Ambiente comum:** backend local :3001 com o código B9, `BOT_DELAY_MS=100`,
  `FLIP_GATE_ENABLED=0`, `RATE_LIMIT_*=200` e timers por omissão; Vite dev em
  `http://localhost:5173/`; preview do build pós-B7 em
  `http://127.0.0.1:4173/`. Exceções de env apenas no backend local: AFK com
  `TURN_TIMEOUT_MS=4000`; contra com `BOT_DELAY_MS=650`; flip gate sem
  `FLIP_GATE_ENABLED=0`; sonda de quatro clientes com timeouts curtos
  documentados abaixo. Todos os E2E correram em primeiro plano com `timeout`;
  logs em `C:\\Users\\pcco0\\AppData\\Local\\Temp\\fase9-t10-*.log`.
- **Inventário final recontado:** **146 `.cjs` + 4 `.mjs`**; **22** ficheiros com
  `window.__socket` = **19 Dev + 3 arquivados A0** (`debug-socket`,
  `fase8-profiler`, `pwa-rotation-reconnect-test`); **19** com `.onevent`.
  Os 20 migrados e os 4 limpos de popup têm zero ocorrências do handle.
  `node --check` passou nos **146/146** `.cjs`.

#### Controlos de código, build, soak e PWA

| Controlo | Resultado real | Evidência |
|---|---|---|
| `cd server && npm.cmd test` | **327/327 pass, 0 fail**, 84 suites, 29 855 ms | `fase9-t10-suite.log` |
| `cd client && npm.cmd run build` | **78 módulos**; `index-CVTXtH6G.js`, `index-PNEeg89d.css` | `fase9-t10-build.log` |
| `grep -R __socket client/dist/assets` | **zero ocorrências** (exit 1 esperado) | `fase9-t10-bundle-socket.log` |
| `F6_SOAK_GAMES=100 node --test tests/simulation.test.js` | **7/7**, 100 jogos, 700 rondas, **110 046 passos**, 12 cycle-guard, **0 stalls**, 115 105 ms | `fase9-t10-soak.log` |
| `pwa-test.cjs http://127.0.0.1:4173/` | **20/20 ALL OK** | `fase9-t10-pwa.log` |
| `git diff --check` | exit 0 | estado final do repo |

- **Repetição final de fecho:** suite **327/327, 0 fail** (37 583 ms,
  `fase9-t10-final-suite.log`); build **78 módulos** com os mesmos hashes e grep
  `__socket` zero (`fase9-t10-final-build.log`,
  `fase9-t10-final-bundle-socket.log`); `git diff --check` exit 0; produção
  `/api/rooms` 200 com `{"rooms":[]}` (`fase9-t10-final-prod-rooms.json`).
  Servidores locais parados no fim: portas **3001/5173/4173 = 000** (sem listener).

#### Os 20 scripts migrados — execução T10

| Script | Ambiente/resultado T10 | Log |
|---|---|---|
| `afk-seat-test.cjs` | dev, timeout 4 s: **6/6 ALL OK**; modal aos 28 s e reclaim com 8 cartas | `fase9-t10-afk-seat-test.log` |
| `b5-rotate-v2-test.cjs` | preview: **ALL OK**, 15 checks | `fase9-t10-b5-rotate-v2-test.log` |
| `check-lobby-pt.cjs` | dev: exit 0, labels e cleanup UI OK | `fase9-t10-check-lobby-pt.log` |
| `check-prod-lobby-pt.cjs` | preview local apenas: exit 0; guarda de produção respeitada | `fase9-t10-check-prod-lobby-pt.log` |
| `desktop-big-test.cjs` | dev: **ALL OK**, tiers atuais | `fase9-t10-desktop-big-test.log` |
| `difficulty-select-test.cjs` | dev: **16/16 ALL OK** | `fase9-t10-difficulty-select-test.log` |
| `fase0-baseline-shots.cjs` | preview: **ALL OK**, 5 viewports + D12/spectate, `errors=[]` | `fase9-t10-fase0-baseline-shots.log` |
| `fase7-bugfix-repro.cjs` | dev: exit 0 com URL/tag corretos | `fase9-t10-fase7-bugfix-repro.log` |
| `fase7-d13-check.cjs` | dev: **ALL OK** | `fase9-t10-fase7-d13-check.log` |
| `fase7-scroll-test.cjs` | dev: exit 0 com URL/tag corretos | `fase9-t10-fase7-scroll-test.log` |
| `flip-gate-test.cjs` | dev, **gate ATIVO**: **ALL OK**, 29 checks; `FLIP_PENDING`, privacidade, ack 3045 ms e F5 | `fase9-t10-flip-gate-test.log` |
| `ghost-test.cjs` | dev: **ALL OK** | `fase9-t10-ghost-test.log` |
| `home-test.cjs` | dev: **ALL OK** | `fase9-t10-home-test.log` |
| `hover-test.cjs` | dev: **ALL OK**; guarda `preview-hover.html` preservada | `fase9-t10-hover-test.log` |
| `measure-joker.cjs` | dev: exit 0, medidas e cleanup OK | `fase9-t10-measure-joker.log` |
| `measure-portrait.cjs` | dev: exit 0, medidas e cleanup OK | `fase9-t10-measure-portrait.log` |
| `prod-hover-check.cjs` | preview local apenas: **2/2 ALL OK** | `fase9-t10-prod-hover-check.log` |
| `pwa-rotation-no-reload-test.cjs` | dev: **12/12 ALL OK** | `fase9-t10-pwa-rotation-no-reload-test.log` |
| `verify-portrait.cjs` | dev: 6 PASS + **1 FAIL Q3 A** já aceite (`lobby 390px`); asserção intacta | `fase9-t10-verify-portrait.log` |
| `verify-selbadge.cjs` | dev: **ALL OK** | `fase9-t10-verify-selbadge.log` |

#### Limpezas popup e regressões nomeadas

- `flows-test.cjs`: **FLOWS TEST: OK**, `ERRORS: none` (repetição a partir de
  `D:\\Pessoal\\tools\\browser` depois de um ENOENT de capturas causado pelo
  diretório de trabalho inicial).
- `drag-unified-test.cjs all`: **DRAG TESTS: ALL OK** em desktop e mobile;
  `drag-anim-test.cjs`: **TEST 1/2 OK**, `ERRORS: none`, mão=8; `ghost-test`:
  **ALL OK**.
- `room-list-test.cjs`: **ROOM LIST TEST: ALL OK**, incluindo D12.
- `contra-tap-test.cjs` com **650 ms**: **CONTRA TAP TEST: ALL OK**, 5 janelas,
  caminhos B/C/D, timer de 10 s e nenhum popup antigo.
- `ux-fixes-test.cjs`: o run T10 mantém **2 FAIL Q6** (`hand-card x hand-timer`
  21×8 em 844×390 e 16×13 em 667×375), com screenshots `shots/ux-landscape.png`
  e `shots/ux-landscape-se.png`. Três sondas instrumentadas posteriores
  (`Temp/fase9-ux-probe.cjs`, original intocado) não reproduziram o overlap:
  `overlaps=[]` nos dois viewports, mãos de 8–10 cartas; rects em
  `Temp/fase9-t10-ux-probe-rects.log`. **Q12 A** aceita a limitação visual
  documentada, sem alterar guards ou app; investigação fica pós-release.
- Nas sondas 2/3, o double-click teve mão **7→7** e o topo mudou por ação de um
  bot (`8♦→A♣` e `J♦→K♥`). **Q11 A** aceita este flake de teste pré-existente;
  a asserção não foi enfraquecida.

#### Os 19 scripts Dev — execução T10 em `vite dev`

| Script | Resultado/evidência |
|---|---|
| `capture-melds-stress.cjs` | exit 0; 28 capturas; `clipped=0`, `scrollZones=0`, `scrollGroups=0`, `symbolOverlaps=0`, `overlaps=0` |
| `capture-rounds-matrix.cjs` | exit 0; 28 capturas; `clipped=0`, `scrollZones=0`, `overlaps=0` |
| `fase6-landscape-repro.cjs` | exit 0; lift ~12 px e descarte com `opacity=1` |
| `fase6-shots.cjs` | 24 PNGs por corrida; ver decisão Q12 abaixo — **não** alegar 24/24 hashes idênticos |
| `fase6-touch-lift.cjs` | exit 0; `liftPx=8` em 768×433, 844×390 e 932×430 |
| `fase7-axe-audit.cjs` | exit 0; **0 violações WCAG A/AA em 12 estados**; contrast incomplete informativo |
| `fase7-contra-shots.cjs` | exit 0; estados/capturas do contra OK |
| `fase7-d14-check.cjs` | **16/16 ALL OK** |
| `fase7-d14-orient.cjs` | **12/12 ALL OK** |
| `fase7-d15-check.cjs` | **12/12 ALL OK** |
| `fase7-d2d3-shots.cjs` | exit 0; 6 vistas OK |
| `fase7-d5-check.cjs` | exit 0; foco, Escape e popup de password OK |
| `fase7-d6-check.cjs` | **10/10 ALL OK** |
| `fase7-flip-rotate.cjs` | exit 0; rotação e capturas OK |
| `fase7-landscape-probe.cjs` | exit 0; geometria landscape registada |
| `fase7-repro-melds.cjs` | exit 0; capturas OK |
| `gate-pixshots.cjs` | exit 0; label `t10`, 10 PNGs + rects |
| `probe-scroll.cjs` | exit 0; `swControlled=false` esperado em dev; scroll/drag OK |
| `repro-melds-overlap.cjs` | exit 0; **limitação Q7 A** mantida: overlaps residuais em viewports extremos (667×375, 734×283, 1540×668), mainstream limpos; guards intactas |

- `fase6-shots`: as corridas A/B e C/D fizeram 24 capturas cada. Cada par teve
  **23/24 hashes idênticos** e um PNG diferente: A/B `mesa-844x390` = **203
  píxeis (0,0617 %)**; C/D `mesa-390x844` = **191 píxeis (0,058 %)**, ambos na
  linha de ações e sem diferença visual detetável. Uma corrida B teve um timeout
  transitório de `Page.captureScreenshot` e foi repetida com exit 0. Logs:
  `fase9-t10-pngdiff-mesa390.log`, `fase9-t10-pngdiff-mesa844.log` e hashes
  `fase9-t10-fase6-*.sha256`. **Q12 A** classifica estes diffs como nonce
  documentado não bloqueante; não se altera o teste nem se esconde o resultado.

#### Jogo local completo de quatro clientes

Sonda temporária fora do repo: `Temp/fase9-four-clients.cjs`, com quatro
ligações Socket.IO reais e persistentes (Ana/Bruno/Carla/Daniel), ações de
draw/pass contra pelos clientes, auto-play do servidor no descarte/abertura e
voto unânime de todos em cada `nextRound`.

- **Run4 (YMJUAS): exit 0, 46 103 ms**; **run5 (KW5KBZ): exit 0, 54 525 ms**.
  Em ambas: `allFourSeats=true`, `humanSeatsPreserved=true`,
  `allClientsGameEnd=true`, `allSevenRounds=true`, `finalRankingPresent=true`,
  `errors=[]`, `disconnects=[]`, `invalidOrderErrors=[]`, `ok=true`.
  As sete rondas terminam com `GAME_END` e ranking final; o backend não registou
  linhas `INVALID_ORDER`/erro nas corridas finais.
- Corridas de calibração preservadas, não contadas como prova verde: run1 com
  timeout sem ações convertia os lugares em bots; run2 avançava mas excedia o
  tempo; run3 chegava a `GAME_END`, mas a asserção da sonda esperava
  incorretamente sete `round_end` (a ronda 7 termina em `game_end`). A asserção da
  sonda foi corrigida e as corridas finais repetidas. Logs
  `fase9-t10-four-clients-run{1..5}.log`.

#### Produção — apenas leitura, baseline pré-release

- Vercel `/` 200 com o asset **antigo** `index-CkKVWsjA.js` e
  `index-PNEeg89d.css`; o JS público tem uma ocorrência de `__socket` e o
  runtime mostra `handleType="object"`, `connected=true`. Isto confirma que
  **B7 ainda não está publicado**, não é uma falha do build local
  `index-CVTXtH6G.js`.
- Render `/health` 200 `{"ok":true}`; `/api/rooms` 200 `{"rooms":[]}`.
  Origin Vercel aceite com 200/ACAO; `https://example.invalid` devolve **500**
  no código antigo, à espera do release B9.
- PWA de produção **20/20 ALL OK** e ligação Socket.IO WebSocket real OK.
  **Nenhuma sala, bot ou jogo foi criado em produção.** Logs
  `fase9-t10-prod-*` e `Temp/fase9-prod-readonly-probe.cjs`.

#### Decisões e gate local

- **Q3 A:** falha `verify-portrait` pré-existente aceite; **Q6/Q7 A:**
  limitações visuais mantêm-se registadas; **Q11 A:** flake double-click
  pré-existente não bloqueante; **Q12 A:** diffs PNG/Q6 documentados como
  nonce/limitação não bloqueante. Nenhuma asserção ou guarda foi removida.
- **Gate local T10 satisfeito para apresentar T11:** suite/build/soak/PWA e
  regressões executadas; B7/B9 com provas locais; quatro clientes 2/2; decisões
  residuais registadas. **Release ainda não autorizado**: B7 `6079883` e B9
  `535582b` já têm commits locais autorizados, e o utilizador confirmou
  `NODE_ENV=production` e o URL da Vercel. T11 aguarda autorização explícita
  para push/deploy, validação pós-deploy, rollback e checklist manual.
- Exclusões respeitadas: não se passou para além da Fase 9; chat/flip A/A2,
  D4/D8/SW, room-sweep/timers, expansão D12, privacidade, CSS, zoom/tipografia/
  `pendingAction` e CI ficaram intocados; não se reintroduziu popup/HTML5 drag;
  não houve push/deploy nem alteração de ambiente externa feita pelo agente.
  O intervalo de seis commits está registado na nota de correção Q15 A no topo.

### Lote 17 — T11: push autorizado, pós-deploy e aceite manual (2027-01-01)

- **Autorização e preflight:** Q16 A autorizou explicitamente o push dos seis
  commits. Imediatamente antes, o preflight confirmou HEAD `edad235`, intervalo
  de seis commits, estado tracked limpo, apenas os três PDFs esperados untracked,
  nenhum PDF/`Zone.Identifier` no intervalo, remote `29a9177` e `/api/rooms`
  HTTP 200 com `{"rooms":[]}`.
- **Push executado:** `git push origin main` terminou com exit 0 e
  `29a9177..edad235 main -> main`. Ficaram publicados `f08dff5`, `6079883` (B7),
  `535582b` (B9), `fc62fa9` (matriz), `940252e` (documentação) e `edad235`
  (correção Q15 A). O remote ficou em
  `edad235e981999ee42c0a5ae4857f7cadd9b2b3a`; HEAD e `origin/main` ficaram
  iguais, com `origin/main..HEAD` = 0 nesse momento.
- **Vercel pós-deploy:** após uma espera esparsa de 60 segundos, a app passou a
  servir `assets/index-CjwTsvy-.js` e `assets/index-PNEeg89d.css`. O JS tem
  **305 024 bytes**, **0** ocorrências de `__socket` e **1** ocorrência de
  `https://continental-game-mp.onrender.com`. O hash difere do build local
  `index-CVTXtH6G.js` porque `VITE_SERVER_URL` é aplicado em build time.
- **Runtime B7:** a sonda read-only registou `handleType="undefined"`,
  `handleConnected=null`, `lobbyStatus="● online"` e `errors=[]`; uma ligação
  Socket.IO WebSocket real devolvou `ok=true`. Log:
  `C:\\Users\\pcco0\\AppData\\Local\\Temp\\fase9-post-push-runtime.log`.
- **PWA pós-deploy:** `pwa-test.cjs` passou **20/20**, `PWA TEST: ALL OK`. Log:
  `C:\\Users\\pcco0\\AppData\\Local\\Temp\\fase9-post-push-pwa.log`.
- **CORS HTTP pós-deploy:** a origem Vercel permitida devolveu 200 com ACAO
  correspondente; `https://example.invalid` devolveu **403** com
  `{"ok":false,"error":"CORS blocked origin","origin":"https://example.invalid"}`;
  um pedido sem `Origin` devolveu 200 com `{"rooms":[]}`.
- **CORS Socket.IO pós-deploy:** a sonda segura
  `C:\\Users\\pcco0\\AppData\\Local\\Temp\\fase9-post-push-cors.cjs` provou
  polling negado **403** com `{"code":4,"message":"Forbidden"}`, WebSocket negado
  **400** com `Forbidden`, e ligações reais permitidas em polling e WebSocket com
  `ok=true` e os transportes esperados. Os sete checks passaram:
  **`POST_PUSH_CORS: ALL OK`**. Log:
  `C:\\Users\\pcco0\\AppData\\Local\\Temp\\fase9-post-push-cors.log`.
- **Leitura final após todas as sondas:** às **2027-01-01T21:35:28Z**, `/health`
  devolveu 200 `{"ok":true}` e `/api/rooms` devolveu 200 `{"rooms":[]}`. O agente
  **não criou salas, bots ou jogos em produção**. Este é um resultado com
  timestamp, não uma garantia atual; repetir `/api/rooms` antes de qualquer novo
  push, porque os testes manuais posteriores do utilizador podem ter criado salas.
- **Checklist manual 1–4 concluído pelo utilizador:** os pontos 1, 2 e 3 foram
  reportados como testados e «tudo ok» (desktop/PWA mobile com três bots;
  reload/reconnect e rotação; quatro humanos com sincronização e fim de ronda).
  No ponto 4, a primeira tentativa com `window.socket` foi corretamente rejeitada
  por usar o identificador errado. O utilizador executou depois
  `typeof window.__socket`, que devolveu `"undefined"`, e
  `window.__socket === undefined`, que devolveu `true`, confirmando em seguida:
  **«Sim, continua a funcionar, testei isso.»** Os quatro pontos estão, portanto,
  aceites; não repetir o checklist.
- **Limites neste Lote 17 (snapshot Q17 A):** Q17 A autorizou apenas um commit
  local separado, sem push, deploy ou alteração de ambiente. Nenhum rollback foi
  executado. As limitações aceites Q3/Q6/Q7/Q11/Q12 e a robustez WS
  RST/`ECONNRESET` pré-existente continuam diferidas; os avisos separados
  `Permissions-Policy` `private-state-token-*` não foram investigados nem tornam-
  se scope por omissão. Neste snapshot, o fecho formal de T11/Paseo aguardava
  decisão; Q18 B e Q19 A estão registados no Lote 18.

### Lote 18 — decisões documentais Q18 B/Q19 A (2027-01-01)

- **Q17 A:** foi criado o commit local `53233ac88dc0789aa8f3d20916fedd7530924831`,
  apenas com sete Markdown, 442 inserções e 223 deleções, sem código, PDFs ou
  `Zone.Identifier`. O staged, o diff revisto e o diff commitado foram comparados
  e são idênticos; os controlos de whitespace e os scans passaram.
- **Q18 B:** T11 foi marcada como concluída e o run Paseo fechou com 11/11
  tickets, sem push. Nesse fecho, HEAD era `53233ac`, `origin/main` era
  `edad235e981999ee42c0a5ae4857f7cadd9b2b3a` e ahead = 1; não houve deploy,
  alteração de env ou rollback. Apenas os três PDFs esperados ficaram untracked.
- **Q19 A:** uma instrução posterior do utilizador pediu a publicação e autorizou
  um commit corretor mais o push de `53233ac` com esse commit. Esta decisão supera
  Q18 B apenas quanto à publicação documental; não reabre a Fase 9 nem autoriza
  novas alterações de código, testes destrutivos ou ambiente.
- **Estado imediatamente antes do commit corretor:** HEAD
  `53233ac88dc0789aa8f3d20916fedd7530924831`, `origin/main`
  `edad235e981999ee42c0a5ae4857f7cadd9b2b3a`, ahead = 1, tracked clean e apenas
  os três PDFs untracked. As notas atualizadas registam esta sequência e não
  presumem o hash final ou o resultado do push dentro do próprio commit.
- **Intervalo autorizado:** dois commits, `53233ac` e o commit corretor; antes do
  push, ahead = 2; depois, ahead = 0 esperado e a confirmar com Git.
- **Gate de publicação Q19 A:** repetir Git/remote e `/api/rooms` imediatamente
  antes do push; parar se houver salas ativas ou se o remote tiver mudado. Usar
  paths explícitos, inspecionar o staged e excluir PDFs/`Zone.Identifier`. Depois,
  fazer apenas validações read-only de assets, runtime, health, CORS, PWA e
  Socket.IO, registando HEAD/`origin/main` e as provas na sessão/Paseo. Qualquer
  push posterior exige nova autorização expressa.

## 8. Registo de arquivamentos A0 (Fase 9 — 2027-01-01; SÓ registo)

- **Natureza:** registo de inventário e justificação, conforme a prova A0 da
  secção 2. **Nenhum ficheiro foi apagado ou movido** — os 41 ficheiros
  abaixo foram verificados **presentes** em `D:\Pessoal\tools\browser`
  (inventário de 2027-01-01). Ficam **fora do gate ativo** (não correm nas
  regressões T10) e é **proibido executá-los contra URLs removidas**
  (`preview*.html`, `offline.html`). Reativação exige nova matriz,
  `node --check` e execução antes/depois.
- **A. Secção 3 (matriz dos 42) — 3 Arquivar:**
  - `debug-socket.cjs` (#7; também #3 da secção 4) — alias `s`, invólucro de
    `.emit`/`.on` e HTTP para `preview.html`; as provas B7 passam a ser
    bundle/runtime.
  - `fase8-profiler.cjs` (#28) — E11 concluído; novo profiler exige âmbito
    próprio.
  - `pwa-rotation-reconnect-test.cjs` (#39) — marcado obsoleto, esperas
    `connected`; substituto: `pwa-rotation-no-reload-test.cjs` (migrado, Lote 5)
    + regressões atuais de reconexão.
- **B. Secção 4 (núcleo dos 27) — 25 Arquivar/A0** (justificação por ficheiro
  na tabela da secção 4; `ux-fixes-test.cjs` #26 **não** é A0 — foi migrado
  local no Lote 11): `check-preview-idioma.cjs`, `debug-contra.cjs`,
  `debug-socket.cjs` (dup de A), `desktopshot.cjs`, `drag-test.cjs`,
  `drop-test.cjs`, `e2e.cjs`, `e2e2.cjs`, `fase7-d1-final-shots.cjs`,
  `fase7-d1-force-check.cjs`, `fase7-d1-isolated-check.cjs`,
  `fase7-d1-landscape-check.cjs`, `fase7-d1-preview-shots.cjs`,
  `fase7-d1-probe.cjs`, `fase7-preview-ann-check.cjs`, `fase7-shotpage.cjs`,
  `flash-test.cjs`, `hishot.cjs`, `measure.cjs`, `portraithishot.cjs`,
  `prod-smoke.cjs`, `prod-smoke2.cjs`, `shoot.cjs`, `fase7-d8-check.cjs`,
  `fase7-d8-debug.cjs`, `ux-fixes-prod.cjs` (A0 **e excluído de produção**,
  Q13 A — cobertura local por `ux-fixes-test.cjs`).
- **C. Secção 5 (annexes) — 13 Arquivar/A0:**
  - Geradores de previews: `build-rounds-preview.cjs`,
    `build-fixed-rounds-preview.cjs`, `build-melds-scroll-preview.cjs`,
    `fase7-build-preview.cjs`, `fase7-build-preview-fix.cjs`,
    `fase7-build-preview-compact.cjs` (escreviam em `client/public`; arquivar
    evita recriar páginas removidas).
  - Leitores de artefactos: `debug-melds-scroll.cjs`,
    `review-fixed-preview.cjs`, `review-melds-scroll-preview.cjs`,
    `fase7-check-preview-page.cjs`.
  - Demonstração local D3: `fase7-popup-check.cjs` (usa
    `preview-popup-d3.html`; não testa o contra removido).
  - Verificação pontual: `difficulty-visual-check.cjs` — a página
    `preview-dificuldade.html` não consta da lista 404 verificada; **confirmar
    o estado antes de qualquer remoção** (a proposta é apenas arquivar).
  - Variante antiga: `fase1-flows-4173.cjs` (`flows-test.cjs` é a referência).
- **Exclusões de produção (Q13 A), sem arquivamento:** `ux-fixes-prod.cjs`
  (acima) e os scripts só-locais `check-prod-lobby-pt.cjs` /
  `prod-hover-check.cjs` (Lote 10 — com guarda que recusa URLs de produção).
- **Guardas que permanecem ativas (não arquivar):** `pwa-test.cjs`
  (guarda negativa `offline.html`), `hover-test.cjs` (guarda
  `preview-hover.html`), e os scripts da lista de «falsos positivos» da
  secção 5 cujo nome contém «popup» sem código morto.
