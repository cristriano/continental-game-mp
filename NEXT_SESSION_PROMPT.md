# Prompt autónomo — Fase 9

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

> **Execução concluída em 2027-01-01:** a matriz foi validada (Q1 A) e a missão
> foi executada por instruções explícitas: migrações, B7 `6079883`, B9 `535582b`
> e regressões, com Q1–Q12 respondidas. Q16 A autorizou o push dos seis commits
> até `edad235`; as validações read-only pós-deploy e o checklist manual 1–4
> também estão concluídos. Este ficheiro preserva a missão, o scope e os gates
> como registo histórico. **Não repetir migrações, edições B7/B9, push ou
> checklist por omissão.** Q18 B encerrou T11; Q19 A autorizou depois a
> publicação documental em tarefa separada. A evidência do código está no Lote 17
> e as decisões documentais no Lote 18 de `FASE9_E2E_MATRIX.md`.

## Missão

Trabalha no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

Executa apenas a **Fase 9 — Segurança final e release**: migração dos testes
E2E aprovados, B7 com o socket de debug apenas em desenvolvimento, B9 com CORS
fail-closed incluindo WebSocket e preparação do release com rollback.

A ordem é obrigatória: **validação da matriz → baseline → pilotos e migrações
→ B7 → pré-voo de ambiente e B9 → regressões → decisão de release**. Não
comeces por alterar `client/src/socket.js` ou `server/src/server.js`.

Não passes para além da Fase 9, a última das 10 fases do plano, nem para
qualquer tema excluído. No fim apresenta o gate, os resultados reais, as
decisões pendentes, a reestimativa e uma lista curta de testes manuais.

> **Nota de execução atual:** a ordem obrigatória, o release T11, as validações
> pós-deploy e o checklist manual já foram cumpridos. As instruções de baseline,
> migração e release abaixo são o registo histórico do trabalho já feito; não
> executar este prompt como uma nova implementação.

## 1. Lê primeiro e preserva o estado

1. Lê integralmente:
   - `AGENTS.md`;
   - `IMPLEMENTATION_PLAN.md`;
   - `TODO.md`;
   - `NEXT_SESSION_PROMPT.md`;
   - `FASE9_E2E_MATRIX.md`;
   - `README.md`;
   - `DEPLOYMENT.md`.
2. Antes de editar cada alvo, lê igualmente o ficheiro inteiro, os testes que
   o exercitam e os scripts E2E mencionados na matriz. Em particular, lê
   `client/src/socket.js`, `client/package.json`, `client/vite.config.js`,
   `server/src/server.js`, `server/package.json`, `server/.env.example` e os
   testes de servidor relevantes.
3. Executa e regista:

   ```bash
   export PATH="$PATH:/c/Program Files/nodejs"
   git -C /d/Pessoal/projects/continental-game-mp status --short
   git -C /d/Pessoal/projects/continental-game-mp log --oneline -8
   ```

4. No estado de referência deste prompt, o último commit de código da app
   publicado é `29a9177`; `f08dff5` é um commit documental anterior, e B7/B9
   estão nos commits locais `6079883`/`535582b`. A matriz e este prompt estão
   commitados localmente. Não presumas que o repositório está limpo nem que
   estes hashes continuam a ser o HEAD: confirma `git status` e
   `git log origin/main..HEAD` antes de qualquer ação.
5. Preserva sempre estes PDFs por rastrear e nunca os adiciones ao index do Git:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`. Não adiciones ficheiros `Zone.Identifier` ao index.
6. Se encontrares alterações inesperadas, preserva-as e pergunta antes de as
   misturar com o trabalho. Não uses `git reset`, `git checkout --`, `git clean`,
   force push nem reescrita de histórico.
7. Não dependas de notas ou da área de trabalho de outra sessão. A matriz e os
   documentos do repositório são a referência; confirma sempre o código e os
   scripts atuais.

## 2. Estado de referência e baseline obrigatória

Referências históricas, **não resultados desta sessão**:

- código da app em `29a9177`;
- última suite registada: **302/302 testes**;
- último build registado: **78 módulos**;
- PWA: **20/20** local e em produção;
- soak da Fase 8: `F6_SOAK_GAMES=100`, **7/7**, 100 jogos, 700 rondas,
  110 046 passos, 12 terminações pela cycle guard e 0 stalls;
- inventário estático da preparação: **146 `.cjs`**, **42** com
  `window.__socket`, 19 com `.onevent`, 16 com `.emit` e 15 com `.on(`;
- produção: frontend `https://continental-game-mp.vercel.app` e backend
  `https://continental-game-mp.onrender.com`.

### 2.1 Validação antes da baseline

Confirma nas mensagens e no registo do utilizador que a versão atual de
`FASE9_E2E_MATRIX.md` foi validada. A preparação ou o envio deste prompt, por si
sós, não provam essa validação. Se a matriz não estiver validada ou se faltarem
alterações pedidas, apresenta-a e para; não executes a baseline, não migres
scripts e não edites ficheiros.

### 2.2 Baseline real

Depois da validação, e antes da primeira edição, executa e regista a baseline:

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
cd /d/Pessoal/projects/continental-game-mp/server && F6_SOAK_GAMES=100 node --test tests/simulation.test.js
```

Executa também o PWA local contra o build, com o preview em segundo plano e o
teste em primeiro plano com timeout; para o preview no fim:

```bash
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run preview -- --host 127.0.0.1
timeout 120 node /d/Pessoal/tools/browser/pwa-test.cjs http://127.0.0.1:4173/
```

Reconta o inventário E2E e compara **os conjuntos de nomes**, não apenas os
totais, com `FASE9_E2E_MATRIX.md`. Se houver scripts novos, removidos ou com
usos diferentes, atualiza a matriz e obtém nova validação antes de migrar.

Existe um backup do repositório em
`D:\Pessoal\projects\continental-game-mp-backups\2027-01-01T130551Z-pre-fase9-final`.
Ele não preserva ambiente da Render/Vercel, salas em memória ou processos e não
substitui a cópia dos scripts externos exigida abaixo.

## 3. Regras que não podes violar

- Comunica em PT-PT, de forma concisa, sem emojis, e segue `AGENTS.md`.
- Cria um run `paseo-progress` próprio para a Fase 9 e mantém tickets, stages,
  atividades e ticker atualizados. Fecha-o apenas quando não houver trabalho
  pendente nem perguntas abertas.
- Usa `npm.cmd`, nunca `npm`, e exporta o PATH do Node em cada comando Git Bash.
- Testes E2E correm em primeiro plano com `timeout`. Servidores e previews de
  longa duração correm em processos em segundo plano, com saída lida e paragem
  no fim.
- Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
- Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
- Scripts E2E: `D:\Pessoal\tools\browser\*.cjs`, fora do repositório.
- Não reintroduzas HTML5 drag/drop, `ContraModal`, `CONTRA_MODE`, `PHASE.BOT`
  ou o popup do contra removido. Mantém pointer events e o modo tap.
- Não cries outro global público, opt-in de produção ou hook de teste na app
  para contornar B7. Produção usa UI/DOM, eventos de rede/CDP ou cliente
  Socket.IO próprio.
- Não enfraqueças asserções, nem removas guardas válidas, para fazer um teste
  passar. Uma expectativa desatualizada exige prova e decisão registada.
- Não faças commit, push, deploy, alterações de ambiente ou testes destrutivos
  sem autorização explícita nesse passo.

## 4. Matriz, cópia externa e pilotos

### 4.1 Registar o âmbito validado

Regista na matriz e no Paseo a resposta exata e a data da validação exigida na
secção 2.1. Não a presumas. A proposta de preparação contém:

- **20** scripts do handle para **Migrar**, dois deles também excluídos de
  produção;
- **19** scripts de injeção para manter apenas em **Dev**;
- **3** scripts para **Arquivar**;
- núcleo histórico reconciliado de **27**: 23 navegações HTTP, 2 de
  `offline.html` e 2 popup-only;
- **4** testes ativos com ramos popup para limpar: `flows-test.cjs`,
  `drag-unified-test.cjs`, `drag-anim-test.cjs` e `ux-fixes-test.cjs`.

Se a validação pelo utilizador alterar estes destinos, segue a versão validada
e não a contagem acima.

### 4.2 Cópia dos scripts externos antes da primeira edição

Os scripts estão fora do Git do projeto. Antes de os alterar, cria uma cópia
datada fora do repositório e fora da pasta ativa com **todos** os `.cjs` e
`.mjs` do topo, incluindo os históricos (146 `.cjs` e 4 `.mjs` na referência),
mais inventário, hashes SHA-256 e `MANIFEST.md` com o caminho e instruções de
recuperação. Verifica os hashes e compara uma extração de amostras com os
originais. Não copies `node_modules`, capturas, segredos ou ficheiros de
ambiente. Não apagues nem movas os originais como parte do backup.

### 4.3 Três pilotos e reestimativa

Escolhe e regista três pilotos representativos:

1. uma limpeza simples de `leave_room`;
2. uma migração que precise de cliente Socket.IO próprio ou asserções DTO;
3. um teste **Dev** com injeção `.onevent`.

Executa cada um antes e depois no mesmo ambiente, com `node --check` e evidência.
Compara o esforço real com o intervalo inicial de **8–16 dias úteis** da matriz.
Se for necessário mudar o intervalo ou o âmbito, apresenta o novo cálculo e
aguarda uma decisão antes do lote restante.

### 4.4 Executar apenas a disposição validada

- **Migrar:** lê o script inteiro e um padrão de cliente próprio existente,
  faz a menor alteração possível e prova o mesmo comportamento sem o handle da
  página. Regista comando, ambiente, resultado e limitações.
- **Dev:** usa `vite dev`, nunca `vite preview` ou produção, para os testes que
  mantêm `.onevent`. Compara os mesmos estados, geometria e capturas.
- **Arquivar:** retira do gate ativo e regista a justificação. Não apagues nem
  movas ficheiros sem autorização própria.
- **Excluir de produção:** corre apenas a versão local autorizada. Em particular,
  `check-prod-lobby-pt.cjs` e `prod-hover-check.cjs` criam salas/jogos e não
  podem ser executados em produção ao abrigo de Q13 A.
- Nos históricos e anexos, preserva as guardas negativas de `pwa-test.cjs` e
  `hover-test.cjs`. Não confundas o popup de password atual com o popup do
  contra removido.
- Na limpeza popup dos quatro testes ativos, remove apenas ramos mortos e
  auxiliares dos dois modos; mantém as asserções úteis e o modo tap.

Atualiza `FASE9_E2E_MATRIX.md` com o estado e a evidência de cada script e
resume os resultados em `TODO.md`. Não marques como executado o que não correu.

## 5. B7 — `window.__socket` apenas em desenvolvimento

Só depois de as migrações exigidas pela matriz estarem concluídas e verdes:

1. Altera `client/src/socket.js` para expor `window.__socket` somente quando
   `import.meta.env.DEV` é verdadeiro. Não adiciones opt-in nem global
   substituto. Preserva os exports `socket` e `SOCKET_URL` e atualiza o
   comentário que atualmente diz que o handle é inofensivo em produção.
2. Lembra-te de que `import.meta.env.DEV` é falso em `vite preview` e nos builds
   de produção. Testes que ainda precisarem do handle usam `vite dev`.
3. Executa build e verifica que `client/dist/assets` não contém `__socket`.
   Num grep sem correspondências, o código de saída 1 é o resultado esperado;
   não o confundas com falha do gate.
4. Prova em runtime:
   - em `vite dev`, o controlo positivo confirma que o handle existe e que o
     socket liga;
   - em `vite preview` e na produção, `typeof window.__socket === "undefined"`;
   - a app continua a criar uma sala, ligar-se a ela e jogar normalmente nos
     testes locais.
5. Corre os E2E migrados e os testes **Dev** antes e depois. Qualquer dependência
   restante do handle no ambiente previsto bloqueia B7.

Não existe script `test` em `client/package.json`; regista explicitamente os
controlos de build, bundle e runtime em vez de inventar um comando de suite.

## 6. B9 — CORS fail-closed, HTTP, polling e WebSocket

### 6.1 Pré-voo de ambiente — já executado (registo do gate original)

Antes de alterar B9, pede ao utilizador a confirmação dos valores reais na
Render:

- `NODE_ENV=production`;
- `CLIENT_ORIGIN`, incluindo qualquer domínio personalizado;
- variáveis relevantes na Vercel, sem expor segredos nos logs.

O pré-voo já foi executado: o utilizador confirmou `NODE_ENV=production`,
`CLIENT_ORIGIN=https://continental-game-mp.vercel.app,https://localhost,capacitor://localhost`
e `VITE_SERVER_URL=https://continental-game-mp.onrender.com`. Q18 B é apenas o
registo histórico da origem presumida e não deve ser usado para repetir o
pré-voo. `npm start` não define `NODE_ENV`; a env já foi definida pelo
utilizador. Não alteres ambiente sem autorização própria.

### 6.2 Implementação e testes locais

Depois do pré-voo e da autorização para editar:

1. Extrai `corsOrigin` de `server/src/server.js` para um módulo testável, sem
   executar `listen` no import do módulo extraído.
2. Mantém health checks e pedidos sem `Origin` permitidos. Em produção com
   `CLIENT_ORIGIN` em falta, fecha o fallback atual que permite a origem.
3. Devolve uma resposta **403 limpa** para origem errada; o 500 observado em
   2026-12-31 é o comportamento antigo, não o objetivo.
4. Cria `server/tests/cors.test.js` com origem permitida, origem errada, sem
   `Origin`, env em falta em produção e localhost/LAN em desenvolvimento.
5. Cobre Express/HTTP e Socket.IO em **polling e WebSocket**. Avalia
   `allowRequest` e, se necessário, `io.use` com a mesma allowlist. Prova o
   handshake real: um cabeçalho CORS correto não chega para demonstrar que
   WebSocket foi validado.
6. Executa a suite completa e os controlos positivos/negativos antes de
   considerar B9 pronto para release.

## 7. Regressões obrigatórias

Regista comandos e resultados reais de:

- suite do servidor, **302 + novos**, incluindo `cors.test.js`;
- build do cliente;
- soak `F6_SOAK_GAMES=100`;
- todos os scripts migrados e **Dev** aplicáveis, com evidência por script;
- flows, home, room-list, flip gate **ativo**, AFK, dificuldade, contra a
  **650 ms**, drag unificado/anim/ghost, D12/spectate e PWA **20/20**;
- um jogo local completo de quatro clientes, com as **sete rondas** e
  `GAME_END`, repetido depois de B7/B9.

No ambiente de teste de quatro clientes, distingue erros reais de rejeições por
auto-play ou ligações persistentes. Qualquer `INVALID_ORDER` deve ser analisado
com o histórico de transições e os logs do servidor; não o esconda nem o
classifiques como esperado sem prova. No fim, termina os processos que iniciaste.

Em produção, antes e depois de qualquer deploy autorizado, faz apenas verificações
de leitura: assets e hashes, ausência de `__socket`, health, CORS, PWA e ligação
Socket.IO. **Não cries salas, bots ou jogos em produção** sem nova autorização
explícita nesse passo.

## 8. Release e rollback — gate histórico executado por Q16 A

> **Registo atual:** o push de código e as validações pós-deploy estão no Lote 17.
> Q18 B encerrou T11 sem push; Q19 A autorizou depois a publicação de `53233ac`
> com um commit corretor, condicionada a preflight fresco de Git/remote e
> `/api/rooms` imediato. Nenhum rollback foi executado. Qualquer push posterior
> exige nova autorização expressa.

Antes de qualquer push, deploy ou alteração de ambiente, para e apresenta:

1. commits e ficheiros exatos a publicar;
2. valores de ambiente confirmados e quem os vai alterar;
3. resultados do gate local;
4. confirmação de que não existe um jogo ativo que possa perder salas;
5. plano de rollback e verificações posteriores;
6. pedido explícito de autorização para esse passo.

A direção aprovada é env-primeiro, com código e ambiente ativos na mesma janela
de release. As variáveis de ambiente da Render não estão no Git. O reinício ou
a suspensão por inatividade da Render perde as salas em memória; agenda a
janela fora de um jogo ativo.

Documenta rollback de:

- frontend: versão anterior publicada na Vercel;
- backend: versão anterior publicada na Render **e variáveis de ambiente
  anteriores**;
- validação pós-rollback com uma ligação Socket.IO real e sondas de leitura.

Reverter só o código B9 com a allowlist mantida nas variáveis de ambiente
**não reabre origens**. Se uma origem legítima for bloqueada, corrige as
variáveis de ambiente na Render; não presumas que uma reversão de código
resolve.

## 9. Commits e documentação

- Commits somente com autorização explícita e separados por alvo: migrações/B7,
  B9 e documentação não se misturam por omissão.
- Os scripts externos não pertencem ao repositório; regista os hashes e a
  evidência na matriz em vez de os adicionares ao Git do projeto.
- Usa `git add` com caminhos explícitos e verifica:

  ```bash
  git diff --cached --name-only
  git diff --cached --name-only | grep -i zone
  ```

  O grep sem correspondências é o resultado esperado. Nunca adiciones os três
  PDFs ao index do Git.
- Formato obrigatório:

  ```bash
  git commit -m "$(cat <<'EOF'
  Fase 9: descrição concreta da mudança

  Generated by Mistral Vibe.
  Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
  EOF
  )"
  ```

- Não faças push/deploy sem autorização explícita nesse momento; cada push
  dispara deploy automático na Vercel e na Render.

## 10. Exclusões expressas

Ficam fora da Fase 9, salvo exceção expressa e documentada do utilizador:

- chat G4 e qualquer alteração a `preview-chat.html`;
- Abordagem A/A2 do flip;
- D4/D8, offline e versionamento do service worker;
- room-sweep e cleanup dos mapas de timers;
- expansão de D12, privacidade da room list e performance CSS;
- zoom/tipografia/`pendingAction` e CI;
- qualquer outra remoção ou refatorização não referida na matriz validada.

## 11. Gate final e entrega — cumprido; evidência nos Lotes 17–18

> **Fecho registado:** o gate local, o release, as sondas pós-deploy e o checklist
> manual 1–4 estão concluídos. A lista abaixo preserva o checklist executado; não
> o repetir. Q18 B encerrou T11; Q19 A autorizou depois a publicação documental
> em tarefa separada, sem reabrir o scope de código.

Só considera o trabalho local pronto quando:

- a baseline real e o inventário foram registados antes das edições;
- a matriz foi validada e cada script tem disposição, prova e evidência;
- o bundle e o runtime públicos não expõem `window.__socket`, com controlo
  positivo em `vite dev`;
- B9 tem `NODE_ENV` e `CLIENT_ORIGIN` confirmados e testes HTTP, polling e
  WebSocket verdes;
- suite, build, soak, E2E, PWA e o jogo local de quatro clientes passaram;
- release e rollback estão documentados, sem push/deploy não autorizado;
- a documentação reflete o estado real e não marca trabalho pendente como feito.

Qualquer falha por resolver bloqueia o gate. Não a classifica como não
bloqueante sem prova de pré-existência e uma decisão registada.

Se o release ainda não tiver sido autorizado, diz que a implementação local
terminou, mas que a Fase 9 **não está fechada nem publicada**.

No fim apresenta:

1. baseline e inventário reais;
2. resultado por grupo da matriz e eventuais desvios aprovados;
3. provas B7 de bundle/runtime e controlos de desenvolvimento e produção;
4. matriz B9 de origens e ambientes, incluindo WebSocket;
5. regressões, soak, PWA e quatro clientes com números e limitações;
6. decisões pendentes, reestimativa e estado exato de commits/deploy;
7. esta lista de verificação manual para o utilizador:
   - em desktop e na PWA do telemóvel, abrir a app, criar uma sala com três bots
     e testar compra de carta, descarte, toque e drag;
   - recarregar e reconectar à mesma sala/lugar e rodar o telemóvel, sem lugar
     duplicado nem erros;
   - com quatro humanos, entrar na mesma sala e jogar pelo menos uma ronda
     completa, verificando sincronização e fim da ronda;
   - na consola de produção, confirmar que `typeof window.__socket` devolve
     `"undefined"` enquanto a app continua a funcionar.

Declara explicitamente que não passaste para além da Fase 9, não implementaste chat
nem flip A/A2, não alteraste D4/D8/SW, room-sweep/timers ou D12, não reintroduziste
o popup, não fizeste limpeza não aprovada e não fizeste commit/push/deploy sem
autorização.
