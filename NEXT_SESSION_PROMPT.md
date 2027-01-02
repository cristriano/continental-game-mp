# Prompt autónomo — Fase 10

> **Estado: proposta preparada localmente em 2027-01-01.** Este ficheiro substitui o prompt histórico da Fase 9. A Fase 9 está encerrada e publicada; não repetir migrações, B7/B9, release ou checklist manual.
>
> A Fase 10 ainda não foi validada nem iniciada. Este prompt autoriza apenas a preparação e a execução de **F10.0 — triagem e baseline**. Os lotes F10.1–F10.11 exigem aprovação explícita do utilizador, por lote, depois do relatório de triagem. Nenhum commit, push, deploy ou alteração de ambiente está autorizado por este ficheiro.
>
> Se existirem alterações locais desta proposta por commitar, preserva-as e pergunta antes de as misturar com outros commits.

## Missão

Trabalha no projeto **Continental Multiplayer**, em `D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp` em Git Bash).

Executa a **Fase 10 — Robustez, segurança e dívida técnica** conforme `FASE10_PLAN.md`, começando exclusivamente por **F10.0**. Faz a triagem, reproduz os achados em ambiente local seguro e apresenta um relatório com alcance, impacto, correção mínima e testes necessários.

Depois de F10.0, para no gate de scope e pede aprovação expressa para cada lote. Só implementas F10.1–F10.11 se o utilizador os aprovar nessa sessão; não implementas a fase inteira por omissão. Flip A/A2 e expansão de D12 ficam fora desta missão; o chat G4 é o lote condicional F10.11.

No fim de cada lote aprovado, apresenta o gate, os resultados reais, as decisões pendentes, o estado exato de commits/deploy e uma lista curta de testes manuais específicos para eu fazer na app.

## 1. Lê primeiro e preserva o estado

1. Lê integralmente:
   - `AGENTS.md`;
   - `FASE10_PLAN.md`;
   - `IMPLEMENTATION_PLAN.md`;
   - `TODO.md`;
   - `NEXT_SESSION_PROMPT.md`;
   - `README.md`;
   - `DEPLOYMENT.md`.
2. Consulta `FASE9_E2E_MATRIX.md` apenas como registo histórico da Fase 9 e das suas limitações (`verify-portrait` nos Lotes 1 e 16, `hand-card × hand-timer` nos Lotes 12 e 16, `repro-melds-overlap` nos Lotes 13 e 16, double-click e diffs PNG no Lote 16); não reabres essa matriz nem repites as migrações. O inventário de baseline serve apenas para detetar desvios atuais. **Os IDs Q têm séries colidentes: usar descritor + Lote + data/commit, nunca um Qn isolado como autorização.**
3. Antes de editar cada alvo, lê o ficheiro inteiro, os testes que o exercitam, os consumidores e os scripts E2E aplicáveis.
4. Executa e regista:

   ```bash
   export PATH="$PATH:/c/Program Files/nodejs"
   git -C /d/Pessoal/projects/continental-game-mp status --short
   git -C /d/Pessoal/projects/continental-game-mp log --oneline -8
   git -C /d/Pessoal/projects/continental-game-mp rev-list --count origin/main..HEAD
   ```

5. No início do planeamento, HEAD e `origin/main` estavam em `cb790e5d056f2664edc6269f9316e92be581f5b3`. Não presumas que esse hash continua a ser o HEAD nem que o worktree está limpo: confirma com Git.
6. Preserva sempre estes PDFs não rastreados e nunca os adiciones ao index: `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e `Plano-Acao-Pendente.pdf`. Não adiciones ficheiros `Zone.Identifier`.
7. Se encontrares alterações inesperadas, preserva-as e pergunta antes de as misturar com o trabalho. Não uses `git reset`, `git checkout --`, `git clean`, force push, stash nem reescrita de histórico.

## 2. F10.0 — baseline obrigatória antes de editar

Executa e regista os resultados reais:

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
cd /d/Pessoal/projects/continental-game-mp/server && F6_SOAK_GAMES=100 node --test tests/simulation.test.js
```

Executa também o PWA local contra o build, nos dois processos separados seguintes.

**Processo A — preview em segundo plano:**

```bash
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run preview -- --host 127.0.0.1
```

**Processo B — teste em primeiro plano, noutro processo depois de o preview estar pronto:**

```bash
timeout 120 node /d/Pessoal/tools/browser/pwa-test.cjs http://127.0.0.1:4173/
```

Lê a saída do processo A e para-o no fim.

Reconta o inventário E2E em `D:\Pessoal\tools\browser`, comparando nomes e não apenas totais. Não edites scripts durante a baseline. Os valores **327/327**, **78 módulos**, soak **7/7** e PWA **20/20** são apenas a referência histórica da Fase 9.

Produção pode ser usada apenas para sondas read-only necessárias à triagem. Não cries salas, bots ou jogos em produção.

## 3. F10.0 — triagem obrigatória

Investiga e documenta cada um dos itens seguintes, sem corrigir código:

1. **Achado novo por confirmar — `inviteToken`:** não é um bug confirmado. Parte do comentário em `server/src/engine/gameEngine.js:140`, da condição em `server/src/engine/gameEngine.js:188` e da emissão em `server/src/socket/shared.js:57-63`; lê `publicGameStateFor` e os caminhos de membership/leave/reconnect/takeover. Determina se um socket sem lugar mas não espetador pode receber `inviteToken` e se a fuga é alcançável/explorável. Usa apenas clientes e salas locais para provar comportamento; não uses produção.
2. **WebSocket RST/`ECONNRESET`:** reproduz localmente com reset TCP abrupto real e compara com fecho gracioso. Identifica o handler em falta, a propagação do erro e o impacto no processo. Não faças testes destrutivos em produção.
3. **`Permissions-Policy`:** identifica a origem dos avisos `private-state-token-issuance` e `private-state-token-redemption`; distingue header da plataforma de configuração da app. Não os associes a `window.__socket`.
4. **`preview-dificuldade.html`:** na preparação, a pesquisa em `client/` não encontrou o ficheiro e `client/vite.config.js` só tem o input `index`. Confirma referências e conteúdo de `dist`; faz GET read-only só em produção para 200/404 antes de propor arquivamento ou remoção. Não uses o fallback SPA do `vite preview` como prova de existência.
5. **Problemas registados:** confirma quais falhas ainda se reproduzem em `verify-portrait` a 390 px (Lotes 1 e 16); `hand-card × hand-timer` (Lotes 12 e 16); `repro-melds-overlap` nos viewports extremos (Lotes 13 e 16); double-click; `drag-anim-test.cjs` TEST 2; classes/ramos stale de `layout-test.cjs`, `melds-e2e.cjs` e `multiroom-test.cjs`; e os problemas de rank/banner. Regista comando, ambiente, viewport, evidência e Lote de origem; não alteres asserções.

No relatório final de F10.0 usa uma tabela por achado com: evidência `ficheiro:linha`, alcançabilidade, impacto, lote proposto, correção mínima, testes de aceitação e decisão necessária. Se um item não se reproduzir, diz isso explicitamente e não o promovas a bug confirmado.

## 4. Gate de scope depois de F10.0

Apresenta o relatório e pede uma decisão concreta por lote:

- F10.1 — `inviteToken`, WebSocket RST e `Permissions-Policy`, com subitens independentes;
- F10.2 — timers, room-sweep e side effects de import;
- F10.3 — semântica de Sair + reload versus reload acidental/reconnect;
- F10.4 — scripts E2E externos e flakes;
- F10.5 — correções visuais, zoom, tipografia e `pendingAction`;
- F10.6 — service worker;
- F10.7 — privacidade da room list;
- F10.8 — performance CSS/E11;
- F10.9 — CI;
- F10.10 — cleanup de previews/E6;
- F10.11 — chat G4, com desenho, preview e gates próprios.

A ordem recomendada é `F10.0 → F10.1/F10.2/F10.3 → F10.4 → F10.5 → F10.6–F10.11 independentes`. Não consideres este prompt, o plano ou um «avança» genérico como aprovação de todos os lotes; pede os IDs exatos autorizados. As aprovações devem citar o lote F10 e o descritor; IDs Q históricos não são autorização.

## 5. Execução apenas dos lotes aprovados

Segue a secção correspondente de `FASE10_PLAN.md` e o respetivo gate. Em particular:

- **F10.1:** não corrijas `inviteToken` sem prova de alcançabilidade; cobre sentado, espetador, socket sem lugar, leave/reconnect/takeover e rotação. RST é testado apenas localmente. A alteração de headers só avança se a origem for do projeto e tiver aprovação explícita.
- **F10.2:** o inventário e a semântica de cleanup têm de ser aprovados antes de editar. Distingue o registo no import de `server/src/rooms/roomManager.js` do registo dentro de `initGameSocketModules()` em `server/src/socket/gameSocket.js`; prova ausência de timers após reap e ausência de ações em salas removidas/substituídas.
- **F10.3:** saída explícita não pode causar auto-rejoin; reload acidental e reconnect legítimo devem continuar a funcionar. A flag em storage é apenas uma opção até decisão.
- **F10.4:** antes de editar scripts externos, cria cópia datada de todos os `.cjs`/`.mjs` do topo, com SHA-256 e manifesto. Mantém asserções e executa antes/depois no mesmo ambiente. Inclui `drag-anim-test.cjs` TEST 2 e double-click; `multiroom-test.cjs` só depois de F10.3 fixar a semântica.
- **F10.5:** mudanças visuais só depois de reprodução e preview aprovada; «Passo» a 28 px só se houver falha de toque reproduzida. A limitação de diffs PNG/nonce (Lote 16) não implica correção da app por omissão.
- **F10.6–F10.10 (módulos base):** cada módulo só avança com desenho, evidência e autorização próprios; a rejeição de um não bloqueia os outros.
- **F10.11:** lê integralmente `client/public/preview-chat.html` e confirma que `client/dist/preview-chat.html` é artefacto ignorado. Primeiro apresenta decisões de participantes, variante A/B/C, mensagens, retenção/reconnect, abuso e segurança, teclado/acessibilidade e limites G1/G2/G5–G8; obtém aprovação do desenho e da preview antes de qualquer código. Se a implementação for autorizada, segue os testes de membership, texto simples, rate limiting, isolamento, reconnect/reap, B7/B9, PWA e quatro clientes definidos no plano.

Qualquer achado novo ou mudança de semântica não prevista volta ao utilizador antes de entrar no scope.

## 6. Regras que não podes violar

- Comunica em PT-PT, de forma concisa, sem emojis, e segue `AGENTS.md`.
- Cria um run `paseo-progress` novo para a Fase 10; mantém tickets, stages, atividades e ticker atualizados e fecha-o só quando não houver trabalho nem perguntas abertas.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"`; usa `npm.cmd`, nunca `npm`.
- Testes E2E em primeiro plano com `timeout`; servidores/previews em processos em segundo plano, com saída lida e paragem no fim.
- Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
- Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
- Scripts E2E: `D:\Pessoal\tools\browser`, fora do repositório.
- Não reintroduzas HTML5 drag/drop, `ContraModal`, `CONTRA_MODE`, `PHASE.BOT`, o popup do contra, D4/D8 ou offline por omissão.
- Não cries outro global público, opt-in de produção ou hook de teste para contornar B7.
- Não enfraqueças asserções nem removas guards válidas para fazer um teste passar.
- Não faças commit, push, deploy, alterações de ambiente, remoções ou testes destrutivos sem autorização explícita nesse passo.

## 7. Regressões comuns dos lotes aprovados

Regista comandos e resultados reais, sem presumir números:

- suite completa do servidor e build do cliente;
- soak `F6_SOAK_GAMES=100` quando motor, bots ou timers forem tocados;
- E2E afetados em foreground com timeout;
- PWA local quando cliente ou SW forem tocados;
- flip gate ativo, AFK, contra a 650 ms, reconnect e quatro clientes quando socket/timers forem tocados;
- controlos B7/B9 e ligações Socket.IO reais quando essas áreas forem tocadas;
- testes novos que reproduzam o problema e, quando aplicável, que falhem no comportamento antigo e passem depois da correção.

Termina todos os processos que iniciaste. Não apresentes como executado qualquer teste que não tenhas corrido.

## 8. Mudanças visuais e previews

Mudanças visuais sujeitas a aprovação exigem preview temporária e autorização própria para a publicar. A resposta ao utilizador deve incluir o URL completo clicável da preview em produção. Só faz o commit final depois da aprovação; remove a preview depois, quando a remoção for autorizada.

Não alteres `preview-chat.html` fora de F10.11 aprovado; qualquer variante do chat exige preview e URL completo para aprovação. Preserva drag por pointer events, melds 5/3, hooks E2E, viewports mainstream já limpos e as guards negativas de PWA/previews.

## 9. Commits, documentação e release

- Commits somente com autorização explícita e separados por lote/documentação. Pergunta antes de misturar as alterações locais desta proposta com trabalho novo.
- Usa `git add` com caminhos explícitos e inspeciona:

  ```bash
  git diff --cached --name-only
  git diff --cached --name-only | grep -i zone
  ```

  O grep sem correspondências é o esperado. Verifica também que nenhum PDF entrou no staged.
- Formato obrigatório:

  ```bash
  git commit -m "$(cat <<'EOF'
  Fase 10: descrição concreta do lote

  Generated by Mistral Vibe.
  Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
  EOF
  )"
  ```

- Cada push para `main` dispara deploy automático na Vercel e na Render. Antes de qualquer push autorizado, verifica o intervalo exato, HEAD/remote, ficheiros staged e `/api/rooms` imediatamente antes; para se o remote mudou ou existirem salas ativas.
- Depois de deploy autorizado, faz apenas validações read-only de assets, runtime, health, CORS, PWA e ligações Socket.IO reais. Não cries salas, bots ou jogos sem nova autorização.
- Rollback é uma operação separada: deployment Vercel anterior; deployment Render anterior **e env anterior**; validação read-only e ligação Socket.IO real. Reverter só B9 não reabre origins com a allowlist mantida.

## 10. Exclusões expressas

Ficam fora desta missão, salvo nova decisão expressa e prompt/scope próprio:

- Abordagem A/A2 do flip;
- expansão de D12 a salas em lobby;
- reativação dos 41 scripts A0;
- toggle PT-PT/EN-US;
- D16–D18, D1 proposta B, D4 e D8;
- qualquer refactor, remoção ou achado novo não aprovado explicitamente.

A15 e G1/G2/G5–G8 continuam fora do scope genérico. No chat, qualquer exceção a estes IDs — incluindo teclado de escrita ou participantes/espetadores — só pode ser proposta e aprovada no gate de desenho de F10.11, com decisão expressa e scope próprio; este prompt não a concede.

F10.11 inclui o chat no planeamento, mas só avança com desenho e implementação autorizados separadamente; não alterar `preview-chat.html` por omissão.

F10.6 pode propor versionamento do SW apenas se aprovado; isso não reabre D8/offline nem permite intercetar navegações.

## 11. Entrega e fecho

No fim de F10.0, apresenta:

1. baseline e inventário reais;
2. tabela de triagem com evidência e alcançabilidade;
3. lotes propostos, dependências e decisões necessárias;
4. estado exato de Git/commit/push/deploy;
5. pedido concreto de aprovação por IDs de lote.

Se apenas F10.0 for executado, declara que a triagem terminou mas que **a implementação da Fase 10 não começou e a fase não está fechada**.

No fim de cada lote aprovado, apresenta ainda:

- ficheiros alterados e comportamento corrigido;
- testes antes/depois e regressões com números reais;
- limitações e decisões pendentes;
- commits e deploy efetivamente autorizados/executados;
- checklist manual curto e específico: o que abrir, o que verificar e em que viewport/dispositivo.

Não passes para a Abordagem A/A2 do flip, para a expansão D12 ou para qualquer fase seguinte sem instrução explícita minha e um prompt próprio. O chat fica apenas em F10.11 aprovado.
