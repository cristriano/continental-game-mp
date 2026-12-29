# Prompt autónomo para a nova sessão

> **Estado (2026-12-29):** este prompt já foi executado — a Fase 0 está
> implementada e verificada, à espera do gate e de aprovação do utilizador.
> Não voltar a executar a Fase 0. O prompt da sessão seguinte (Fase 1) será
> escrito depois de o gate ser aprovado; ver `IMPLEMENTATION_PLAN.md` secção 2.6
> para o estado real e os achados pendentes (nomeadamente F6-L1).

Copiar todo o conteúdo abaixo da linha `---` para a nova sessão.

---

## Missão desta sessão

Vais trabalhar no projeto **Continental Multiplayer**, em
`D:\Pessoal\projects\continental-game-mp` (`/d/Pessoal/projects/continental-game-mp`
em Git Bash).

O utilizador aprovou um plano de 10 fases. **Nesta sessão, executa apenas a Fase
0 — Fundação de testes e medições.** No fim, apresenta o gate, os resultados, as
decisões pendentes e uma reestimativa. Não avances para a Fase 1 sem nova
instrução explícita do utilizador.

Esta é uma sessão de implementação da Fase 0, não outra auditoria do backlog.
Não repitas as auditorias, os quatro agentes de planeamento, a matriz da preview
D1 ou a matriz da preview de chat que já foram concluídos.

## Lê primeiro e preserva o estado

1. Lê integralmente `AGENTS.md`, `IMPLEMENTATION_PLAN.md`, `TODO.md`,
   `NEXT_SESSION_PROMPT.md`, `README.md` e `DEPLOYMENT.md`.
2. Executa:

   ```bash
   cd /d/Pessoal/projects/continental-game-mp && git status --short
   cd /d/Pessoal/projects/continental-game-mp && git log --oneline -5
   ```

3. O handoff foi deixado sem commit nem deploy. Se encontrares alterações de
   documentação por commitar, preserva-as e revê-as, mas não as mistures com
   commits da Fase 0. Antes do primeiro commit, pergunta ao utilizador se quer
   um commit de documentação separado ou se as deixa por commitar; sem autorização,
   apresenta o diff e não faças commit. Não uses `git reset`, `git checkout --`,
   `git clean` ou qualquer ação destrutiva.
4. Não adiciones acidentalmente estes PDFs, que estavam untracked:
   `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e
   `Plano-Acao-Pendente.pdf`.
5. Não dependas de scratchpad de sessões anteriores. Toda a informação necessária
   está nos ficheiros do repositório acima.

## Contexto atual verificado

- Cliente React 19 + Vite; servidor Node + Express 5 + Socket.IO 4; `shared/`
  importado pelos dois lados. O servidor é autoritativo.
- Produção: frontend https://continental-game-mp.vercel.app e backend
  https://continental-game-mp.onrender.com.
- Deploy automático por `git push origin main`. Não faças push/deploy nesta Fase
  0 sem autorização explícita.
- Últimos commits no handoff: `aae3bcd` preview D1, `41655c9` preview chat,
  `57ee92c` performance, `547903a` segurança/integridade, `168bd33` timer/mobile.
- Última baseline registada: 56 testes do servidor passaram e o build do cliente
  foi concluído. Confirmar novamente antes de editar; não assumir que este prompt
  executou testes.
- Último inventário: 72 scripts E2E em `D:\Pessoal\tools\browser`, 12 dos quais
  usam `window.__socket`. Confirmar por `grep` na Fase 0.
- A Render free tier dorme; o primeiro pedido pode demorar 30–60 s e as salas em
  memória perdem-se.

## Instruções obrigatórias de trabalho

- Comunica em PT-PT, de forma concisa, sem emojis.
- Segue `AGENTS.md`, incluindo a hierarquia de instruções e a leitura dos
  ficheiros/testes antes de editar.
- Antes de começares, cria um run `paseo-progress` chamado
  `Fase 0 — Fundação e baseline`, com tickets para baseline, F1–F6,
  caracterização, E10/E12, inventário/medições e gate final. Mantém tickets e
  ticker atualizados e fecha o run no fim.
- Usa gen-ui para resumos de trabalho. Nos blocos `ui`: aspas duplas normais,
  zero backslashes, zero emojis, zero aspas simples dentro de strings e zero `+`
  no título de um `Card`. Evita `Choice`; usa blocos pequenos, abaixo de 20 000
  caracteres. Se um bloco falhar, envia texto simples e corrige o formato.
- Testes E2E em foreground com timeout. Servidores de longa duração só em
  background processes, lendo output e parando-os no fim.
- Em cada comando Git Bash: `export PATH="$PATH:/c/Program Files/nodejs"` e usar
  `npm.cmd`.
- Não reintroduzas HTML5 drag/drop. O drag atual usa pointer events unificados e
  `document.elementFromPoint`.
- Ordem CSS: `theme.css`, `ui.css`, `table.css`, `game.css` por último; novos
  tiers normalmente no fim de `game.css`.
- Preserva os hooks E2E: `data-phase`, `data-contra-decider`, `data-contra-role`,
  `data-card-id`, `data-meld-player-id`, `data-meld-group-index`,
  `data-table-drop`, `data-my-melds`, `data-player-seat`.
- Mudanças visuais que precisem aprovação exigem preview temporária em produção
  com URL completo clicável e aprovação antes do commit final. A Fase 0 é
  principalmente baseline/testes; não faças mudanças visuais de produto. Se
  surgirem, pede autorização explícita antes de qualquer push.

## Comandos base

```bash
export PATH="$PATH:/c/Program Files/nodejs"
cd /d/Pessoal/projects/continental-game-mp/server && npm.cmd test
cd /d/Pessoal/projects/continental-game-mp/client && npm.cmd run build
```

Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe`.
Puppeteer: `D:\Pessoal\tools\browser\node_modules\puppeteer-core`.
Screenshots: `D:\Pessoal\tools\browser\shots\`.

## Trabalho exato da Fase 0

### 1. Baseline antes de alterações

- Executa os testes do servidor e o build do cliente e regista os resultados
  reais.
- Lê os módulos do engine, socket, salas, cliente e testes que vais tocar.
- Executa simulações baseline e procura deadlocks ou jogadas ilegais.
- Captura baseline visual real em cinco views: 360, 390, 740 landscape, 1180 e
  1280+. Guarda screenshots fora do repo, por exemplo em
  `D:\Pessoal\tools\browser\shots\fase0-baseline\`.
- Não corrijas bugs descobertos fora do scope da Fase 0; regista-os para decisão.

### 2. Testes F1–F6

Acrescenta cobertura de caracterização e regressão sem alterar regras aprovadas
para fases posteriores:

- **F1 `botAI`:** jogadas legais, contratos, melds, jokers, erros e comportamento
  atual determinístico. Não implementes ainda A9–A14/G3.
- **F2 round end/scoring/`GAME_END`:** pontuação, fim de ronda, saída sem descarte
  nos caminhos que já a permitem e ranking atual. Não alteres ainda C2/A4/A5.
- **F3 `gameSocket`:** ações, turnos, contra, reconnect, timers e erros, com
  mocks/control de tempo quando adequado.
- **F4 `roomManager`:** criação, entrada, passwords, códigos, reconnect, bots e
  spectate. Não atives ainda B1–B6/B8.
- **F5 spectator:** estado público correto, ausência de cartas privadas, bloqueio
  de ações por sockets sem lugar e regressão da entrada `Ver jogo` já existente
  para salas em jogo. D12 não deve ser reimplementado.
- **F6 simulação completa:** jogos de ponta a ponta e soak com seeds, verificando
  invariantes e assegurando ausência de deadlocks e jogadas ilegais.

### 3. Caracterização adicional

Cobre `meldCards`, `reorderHand`, `addToMeld` e `addToMeldMany`, incluindo limites,
entradas inválidas, jokers e invariantes de mão e melds. Em ambiente de teste,
regista também o comportamento atual de `groupIndex` com strings, `-1`, floats e
chaves como `__proto__`/`constructor` para baseline de B6; não corrigas B6 na Fase 0.
Testa o comportamento atual antes de o alterar em fases posteriores.

### 4. E10 e E12

- **E10:** implementa `startCleanup` para centralizar cleanup/intervalos de
  startup, incluindo os intervalos module-level de `gameSocket` e `roomManager`,
  preservando comportamento e evitando timers duplicados. Acrescenta testes.
  Isto não inclui cleanup dos mapas `turnTimers`/`disconnectTimers` por sala,
  que é o achado separado não aprovado da lista abaixo.
- **E12:** adiciona o ErrorBoundary partilhado e integra-o em
  `client/src/main.jsx`, com fallback de produção adequado e verificação por
  build/teste. Depois do build, serve `client` com
  `npm.cmd run preview -- --host 127.0.0.1` num background process e corre em
  foreground `timeout 120 node /d/Pessoal/tools/browser/pwa-test.cjs http://127.0.0.1:4173/`.
  Para o preview no fim; não faças deploy para este check.

### 5. Inventário e medições, sem scope creep

- Inventaria os scripts `D:\Pessoal\tools\browser\*.cjs` e lista os que usam
  `window.__socket`; confirma se são 72/12 ou apresenta a contagem real.
- Mede CSS, service worker e mapas de timers. Não faças otimização nem cleanup
  por iniciativa própria.
- Mantém separada a lista de achados não aprovados: timer-map cleanup, SW cache
  versioning/update, privacidade da room list, performance CSS, zoom 200%,
  tipografia, `pendingAction` no lobby e CI.

### 6. Gate final da Fase 0

Só considera a fase pronta quando:

- Testes existentes e novos estão verdes.
- O build do cliente passa.
- Os 18 checks PWA passam contra `vite preview` local depois do build, sem deploy,
  porque E12 toca em `main.jsx` e no registo do service worker.
- As simulações baseline não têm deadlocks nem jogadas ilegais.
- Existem baseline visual, inventário E2E e medições registados.
- E10 e E12 estão implementados e verificados.
- `TODO.md` e `IMPLEMENTATION_PLAN.md` refletem o estado real; nada é marcado
  como feito sem execução.
- Apresentas uma reestimativa das fases seguintes e uma lista separada de
  decisões necessárias.

Pede a um agente read-only independente para rever o gate da Fase 0 antes de o
apresentares como concluído. Corrige problemas reais encontrados; não aceites uma
revisão como substituto de testes.

## Plano futuro — não implementes agora

| Fase | Scope |
|---|---|
| 1 | E2/E3/E9, B1–B6/B8, C1/C4, E8; contratos e segurança de base |
| 2 | A3, C6–C8; deck/reshuffle e fluxo de turno |
| 3 | A1/A2/A4/A5/A6, C2; A7 só verificação |
| 4 | A8; spike de validação sem cap de 18 |
| 5 | A9–A14, G3 e F1 expandido; bot AI/dificuldade |
| 6 | E1/E4/E5/E7, D9/D10; refactoring e CSS |
| 7 | Nova preview D1; depois D2–D8/D11/D13–D15; D12 só regressão |
| 8 | E11/E6 e cleanup aprovado |
| 9 | Migração dos E2E, B7/B9 e release final |

Restrições futuras que deves preservar desde já:

- **Chat G4:** não implementes. O utilizador disse `Não faças já o chat`.
- **D1 mobile:** não implementes a proposta B atual. Precisa de nova preview
  V1/V2/V3 com exatamente um indicador de naipe por faixa visível e aprovação.
  Desktop A mantém rank + naipe nos dois cantos e pip central.
- **A8:** não removas o cap de 18 antes do relatório técnico e gate da Fase 4.
- **B7/B9:** não atives agora. Na Fase 9, migrar primeiro os scripts
  `window.__socket`, depois limitar o socket a development; confirmar
  `CLIENT_ORIGIN` e só então ativar CORS fail-closed no mesmo deploy.
- **D11:** proteger lugares humanos ligados ou desligados; claim apenas de
  lugares genuinamente vazios.
- **D12:** a entrada `Ver jogo` para salas em jogo já existe; apenas regressão.
  Não alargar spectate a salas em fase de lobby sem nova decisão.
- **B6:** a rejeição de grupo inexistente já existe; na Fase 1 validar inteiro,
  gama e chaves inválidas de `groupIndex`, sem duplicar trabalho.
- **E6:** `ContraModal`/popup e `preview.jsx` só com confirmação explícita.
- **A15:** teclado fora de scope; toque e rato apenas.
- Não implementes funcionalidades rejeitadas nem achados sem aprovação.

## Previews temporárias a preservar

- D1: https://continental-game-mp.vercel.app/preview-d1.html
  — ficheiros `client/preview-d1.html`, `client/src/preview-d1.jsx`,
  `client/src/styles/preview-d1.css` e input `previewD1` em `client/vite.config.js`.
- Chat: https://continental-game-mp.vercel.app/preview-chat.html
  — `client/public/preview-chat.html`.

Não apagues nem recries estas previews na Fase 0.

## Commits — só depois do gate e com autorização explícita

Não faças commit durante a execução se não tiveres autorização. Não mistures os
ficheiros de documentação do handoff com trabalho da Fase 0. Sem autorização,
apresenta o diff e deixa tudo por commitar. Quando um commit for autorizado, usa
`git add` com caminhos explícitos e verifica:

```bash
git diff --cached --name-only | grep -i zone
```

Formato obrigatório:

```bash
git commit -m "$(cat <<'EOF'
Fase 0: descrição concreta da mudança

Generated by Mistral Vibe.
Co-Authored-By: Mistral Vibe <vibe@mistral.ai>
EOF
)"
```

Não faças push/deploy sem autorização explícita. Não faças ações destrutivas.

## Entrega esperada no fim

Apresenta em PT-PT:

1. O que foi realmente executado e os comandos/resultados.
2. Testes adicionados e cobertura F1–F6/caracterização.
3. Resultado de E10/E12.
4. Baseline visual, inventário E2E, medições e resultado dos 18 checks PWA locais.
5. Problemas encontrados fora de scope e decisões necessárias.
6. Reestimativa e confirmação de que o gate da Fase 0 passou, ou bloqueios reais.
7. Um pequeno resumo gen-ui válido.

Declara explicitamente: não avançaste para a Fase 1, não implementaste chat, não
alteraste D1/A8/B7/B9, não reimplementaste D12 e não fizeste deploy.
