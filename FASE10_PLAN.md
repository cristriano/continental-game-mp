# Fase 10 — Robustez, segurança e dívida técnica

> **Estado: PROPOSTA de planeamento, preparada em 2027-01-01.** A Fase 9 está encerrada e publicada; esta proposta ainda não foi validada nem iniciada e não autoriza implementação, commit, push, deploy ou alterações de ambiente.
>
> No início do planeamento, HEAD e `origin/main` estavam em `cb790e5d056f2664edc6269f9316e92be581f5b3`, com ahead = 0 e apenas os três PDFs esperados não rastreados. Confirmar sempre o estado Git atual na sessão de execução.
>
> A execução começa noutra sessão, pelo lote F10.0. Cada lote seguinte só avança depois de aprovação explícita do utilizador nesse passo. As alterações documentais desta proposta ficam locais até autorização própria de commit.

## 1. Objetivo e limites

Tratar as pendências registadas depois da Fase 9 por ordem de risco e dependência, sem reabrir trabalho já concluído nem transformar recomendações em scope aprovado.

Princípios obrigatórios:

- preservar B7/B9, a allowlist CORS, o modo contra apenas tap, pointer events, melds 5/3, D11/D12 e todos os hooks E2E;
- não enfraquecer asserções nem remover guards para fazer testes passar;
- não reintroduzir HTML5 drag/drop, `ContraModal`, `CONTRA_MODE`, `PHASE.BOT`, D4/D8 ou um global público/opt-in que contorne B7;
- produção apenas read-only para o agente: não criar salas, bots ou jogos; repetir `/api/rooms` imediatamente antes de qualquer push autorizado;
- scripts E2E externos ficam fora do Git e têm cópia datada com hashes antes de qualquer edição;
- preservar os PDFs `Auditoria-Continental-MP.pdf`, `Avaliacao-Pendente-Completa.pdf` e `Plano-Acao-Pendente.pdf`, bem como ficheiros `Zone.Identifier`, fora do index;
- qualquer achado novo é apresentado separadamente; não entra silenciosamente no scope.

## 2. Baseline de referência, não resultado presumido

Última execução registada na Fase 9: **327/327 testes**, build de **78 módulos**, soak **7/7** com 100 jogos/700 rondas/110 046 passos/0 stalls, PWA **20/20**, bundle e runtime sem `window.__socket`, CORS HTTP/polling/WebSocket verde e dois jogos locais de quatro clientes até `GAME_END`.

Estes números são registos históricos. A nova sessão deve repetir suite, build, soak, PWA e inventário E2E antes da primeira edição e registar os resultados reais.

**Nota de IDs de decisão:** neste plano, as referências Q são apenas remissões históricas: Q3 nos Lotes 1 e 16, Q6 nos Lotes 12 e 16, Q7 nos Lotes 13 e 16, e Q11/Q12 no Lote 16. A tabela histórica de `TODO.md` usa outra série Q7–Q24, e as notas de execução/publicação reutilizam Q16–Q19 com significados diferentes. Usar sempre descritor + Lote + data/commit; um Qn isolado não é autorização.

## 3. Lotes propostos e respetivos gates

### F10.0 — Triagem, reprodução e baseline

**Estado:** obrigatório e primeiro; investigação read-only e testes locais, sem correção de código.

- Confirmar Git, documentos locais por commitar, baseline e inventário dos scripts externos.
- **Achado novo desta planificação, ainda não confirmado nem aprovado — `inviteToken`:** existe uma nota histórica relacionada, mas sem prova de alcançabilidade. Pontos de partida: comentário em `server/src/engine/gameEngine.js:140`, condição em `server/src/engine/gameEngine.js:188` e emissão em `server/src/socket/shared.js:57-63`. Ler `publicGameStateFor` e os caminhos de membership/leave/reconnect/takeover; determinar se um socket sem lugar mas não espetador pode receber o token e se isso é explorável.
- WebSocket RST/`ECONNRESET`: reproduzir apenas localmente com reset abrupto real; identificar o caminho do erro e o impacto no processo.
- `Permissions-Policy` `private-state-token-issuance` e `private-state-token-redemption`: identificar a origem dos headers e separar aviso da plataforma de problema da app; não associar estes avisos a `__socket`.
- `preview-dificuldade.html`: na preparação, a pesquisa em `client/` não encontrou o ficheiro e `client/vite.config.js` só tem o input `index`. Confirmar referências e conteúdo de `dist`; fazer GET read-only só em produção para 200/404, porque o fallback SPA do `vite preview` pode devolver 200 para URLs inexistentes.
- Reproduzir antes de promover a bug: `verify-portrait` a 390 px (Lotes 1 e 16); `hand-card × hand-timer` (falhas T10 em 844×390 e 667×375, sem reprodução nas sondas); `repro-melds-overlap` nos três viewports extremos; double-click; `drag-anim-test.cjs` TEST 2; e scripts stale. Registar `ficheiro:linha`, comando, ambiente, evidência e Lote de origem.

**Gate:** relatório de triagem com alcançabilidade, impacto, correção mínima proposta e testes para cada achado. O utilizador aprova ou rejeita cada lote seguinte; não há edição de código antes deste gate.

### F10.1 — Segurança do DTO e robustez Socket.IO

**Estado:** condicional a F10.0 e aprovação explícita; subitens independentes.

1. **`inviteToken`:** só corrigir se a análise demonstrar fuga ou comportamento contrário ao contrato. Cobertura para jogador sentado, espetador, socket sem lugar, leave, reconnect, takeover e rotação de convite. O token só pode ser exposto ao jogador sentado que legitamente o precise; espetadores e sockets sem lugar não o podem receber.
2. **WebSocket RST:** tratar o erro no caminho reproduzido, sem crash nem `unhandledError`; preservar fecho gracioso, reconnect e B9. Teste local com reset abrupto e ligação real; proibido teste destrutivo em produção.
3. **`Permissions-Policy`:** só alterar headers/config se a origem for do projeto e a mudança for aprovada; caso seja apenas aviso da plataforma, registar a conclusão com prova.

**Gate:** testes que reproduzem o problema e que falham no comportamento antigo, quando aplicável, passando depois da correção; suite completa, build se houver cliente, testes CORS e Socket.IO reais, regressões de reconnect/AFK/contra e jogo local de quatro clientes quando o socket for tocado.

### F10.2 — Ciclo de vida de salas, timers e imports

**Estado:** anteriormente excluído das Fases 8–9; proposto aqui, sujeito a decisão própria.

- Inventariar `turnTimers`, `flipFallbackTimers`, `disconnectTimers` e `registerCleanupTask("room-sweep")`; distinguir o registo no import de `server/src/rooms/roomManager.js:67` do registo dentro de `initGameSocketModules()` em `server/src/socket/gameSocket.js`, além de outros side effects.
- Definir o responsável e o cleanup por leave/reap/takeover/fim aplicável, sem duplicar intervals nem apagar timers de outra sala.
- Provar com testes que não ficam timers após reap, que não disparam ações em salas removidas/substituídas e que reconnect/takeover continuam corretos.

**Gate:** inventário aprovado antes da edição; suite, soak, flip gate ativo, AFK, contra a 650 ms, reconnect e quatro clientes verdes. Qualquer mudança de semântica não prevista volta ao utilizador.

### F10.3 — Sair, reload e reconexão

**Estado:** condicional a reprodução local e decisão de produto.

- Reproduzir a race de `multiroom-test.cjs`: após «Sair» + reload, `voluntaryLeaveRef` perde-se e `tryReconnect` pode voltar à sala antiga com `seatToken`.
- Decidir a semântica antes do código: saída explícita não pode causar auto-rejoin; reload acidental e reconexão legítima devem continuar a funcionar, preservando o hotfix de credenciais.
- Avaliar flag em storage versus limpeza de credenciais; a flag é apenas uma proposta até aprovação.

**Gate:** matriz local para saída explícita + reload, reload acidental, reconnect, takeover e várias salas; a atualização de `multiroom-test.cjs` fica para F10.4, depois de o comportamento estar aprovado.

### F10.4 — Fiabilidade dos testes E2E externos

**Estado:** condicional a backup e aprovação dos alvos; ficheiros fora do repo.

- Criar cópia datada de todos os `.cjs`/`.mjs` do topo, com inventário, SHA-256 e manifesto antes de editar.
- Atualizar `layout-test.cjs` e `melds-e2e.cjs` de classes stale para os hooks atuais, provando que as expectativas antigas estavam desatualizadas.
- Depois de F10.3, atualizar o ramo stale de `multiroom-test.cjs` que depende do hint «Descarte» removido e cobrir a race de Sair + reload.
- Reproduzir e tratar o flake de timing de `drag-anim-test.cjs` TEST 2, preservando o predicado de vez própria fixado no Lote 12 e sem enfraquecer asserções.
- Tratar o flake de double-click (registo Q11 no Lote 16) com sincronização por estados/hooks estáveis e fronteiras de ação dos bots, sem remover a asserção.
- Os diffs PNG/nonce (registo Q12 no Lote 16) continuam aceites; não há correção de app por omissão. Alterar a política de comparação visual exige decisão própria, prova antes/depois e nunca uma redução silenciosa de asserções.
- Executar `node --check` e corridas antes/depois no mesmo ambiente; registar hashes e resultados fora do Git.

**Gate:** cada script tocado tem causa, diff mínimo, validação de sintaxe e execuções antes/depois documentadas. Os 41 ficheiros A0 continuam arquivados.

### F10.5 — Correções visuais e acessibilidade

**Estado:** condicional a reprodução, proposta visual e aprovação; mudanças visuais exigem preview temporária.

- `verify-portrait` (Q3; Lotes 1 e 16): botões do lobby a 390 px em linhas diferentes. No Lote 1, a expectativa foi considerada possivelmente desatualizada e a asserção manteve-se; reproduzir e decidir com prova se o problema é da app ou do teste, sem enfraquecer a asserção.
- `hand-card × hand-timer` (observação Q6; Lotes 12 e 16): o run T10 registou 21×8 em 844×390 e 16×13 em 667×375; as sondas posteriores não reproduciram o overlap. Se reaparecer, capturar screenshot e estado DOM antes de propor correção.
- `repro-melds-overlap` (registo Q7; Lotes 13 e 16): overlaps em 667×375, 734×283 e 1540×668; nesse registo, 844×390, 932×430, 852×393 e 1280×720 estão limpos.
- Rank «10» em tiras de 17 px e banner do flip sobre a topbar em ecrãs baixos.
- «Passo» a 24 px: avaliar 28 px apenas se houver falha de toque reproduzida no dispositivo.
- Zoom 200%, tipografia e `pendingAction` no lobby: auditoria e proposta específica antes de qualquer mudança.

**Gate:** preview temporária com URL completo para aprovação, screenshots e pixel diffs só com diferenças intencionais, testes de toque/rato, axe onde aplicável, regressões de drag/melds/contra e PWA 20/20. Remover a preview depois de aprovada, com autorização.

### F10.6 — Versionamento e atualização do service worker

**Estado:** módulo separado, só com decisão explícita.

- Propor versionamento do cache e ciclo de atualização sem reintroduzir D8/offline nem intercetar navegações.
- Testar a atualização de um cliente com cache antiga, assets antigos/novos, limpeza da cache e comportamento offline inalterado.

**Gate:** aprovação do desenho, PWA 20/20 mais testes novos de atualização e regressões de app/Socket.IO. Rejeição deste módulo não bloqueia os lotes de segurança.

### F10.7 — Privacidade da room list

**Estado:** módulo separado, só com decisão de produto.

- Inventariar `listRooms()`, host/metadata exposto e consumidores de D12/password.
- Propor o DTO mínimo e decidir quais campos públicos são necessários, sem partir `Ver jogo`, password ou rate limiting.

**Gate:** aprovação dos campos, testes de ausência de dados excessivos e regressões de lobby/D12/CORS. A visibilidade de salas em jogo já aprovada não é removida por omissão.

### F10.8 — Performance CSS e E11

**Estado:** medição primeiro; implementação só com evidência e alvos aprovados.

- Medir CSS/render e identificar gargalos reais antes de otimizar.
- E11 só com props estáveis e profiler antes/depois; a decisão anterior de não memoizar não é reaberta sem nova evidência.

**Gate:** números antes/depois, alvos aprovados, zero regressões visuais/funcionais e build/E2E verdes. Não há memoização global por omissão.

### F10.9 — CI

**Estado:** opcional e por decidir.

- Definir triggers, checks obrigatórios, segredos e limites dos scripts E2E externos/Windows/Chrome.
- Proposta inicial a avaliar: suite do servidor + build do cliente; não alterar deploy automático nem adicionar E2E frágil sem decisão.

**Gate:** desenho aprovado e validação segura do workflow, sem push para `main` ou deploy não autorizado.

### F10.10 — Cleanup de previews e E6

**Estado:** inventário e aprovação por alvo.

- Confirmar o estado real de `preview-dificuldade.html` antes de propor arquivamento ou remoção.
- Inventariar código morto e referências com `ficheiro:linha`; cada remoção tem decisão própria.
- Não tocar em `preview-chat.html` no scope de F10.10; qualquer alteração fica reservada a F10.11. Preservar a app e guards negativos ainda úteis.

**Gate:** build e conteúdo de `dist` sem as entradas cuja remoção foi aprovada; 200/404 verificados em produção, não pelo fallback SPA do `vite preview`; app intacta e `preview-chat.html` intacta salvo alteração aprovada em F10.11, com regressões verdes.

### F10.11 — Chat G4

**Estado:** incluído no planeamento da Fase 10 por decisão expressa do utilizador em 2027-01-01; lote separado e condicional. Esta inclusão não autoriza implementação, commit, push, deploy ou alteração de `preview-chat.html`.

**Baseline verificada:** `client/public/preview-chat.html` (`41655c9`) é uma demonstração local, sem servidor, com variantes A (painel lateral), B (janela flutuante) e C (modal). A preview sugere jogadores apenas, mensagens efémeras, 200 caracteres e rate limiting; são propostas visuais, não decisões aprovadas. Não existe chat em `client/src`, `server/src` ou `shared/`. `client/dist/preview-chat.html` é artefacto ignorado e não se edita diretamente.

**Primeiro entregável:** decisões de produto, desenho técnico e preview para aprovação, não código de produção.

Decisões obrigatórias antes da implementação:

1. **Participantes:** jogadores sentados apenas ou espetadores com leitura/envio. A recomendação da preview é jogadores apenas, sem chat de espetadores; G8 continua rejeitado salvo decisão expressa em contrário.
2. **Variante UX:** escolher A, B, C ou nova variante depois de avaliar oclusão da mesa, drag, mão, timer, melds, contra, modais, landscape curto, zoom 200% e reduced motion.
3. **Mensagens:** texto simples, limite de tamanho (200 é apenas a baseline), tratamento de vazios/Unicode, sequência/timestamp/autor e eventuais mensagens de sistema apenas emitidas pelo servidor. Não permitir HTML, Markdown ou script.
4. **Retenção e reconnect:** capacidade em memória, comportamento após reload/reconnect e cleanup no reap. Sem histórico permanente nem replay (G1/G2); articular com F10.2 se houver estado ou timers partilhados.
5. **Abuso e segurança:** schemas, autorização de membership, isolamento entre salas, valores de rate limiting e limites a aprovar, conteúdo de logs e controlos de moderação. Não incluir denúncia, bloqueio ou moderação por omissão; nunca registar tokens ou credenciais.
6. **Entrada e acessibilidade:** decidir se é necessária uma exceção de teclado à A15 e com que âmbito; a proposta em avaliação é limitar essa exceção à escrita de mensagens, mantendo os controlos do jogo em toque/rato. Definir foco, Escape, devolução de foco, indicador de não lidas, reduced motion e semântica de leitura sem reintroduzir D4 globalmente.
7. **Limites de scope:** sem mensagens privadas, perfis (G6), quick reactions (G5), torneios (G7), histórico/replay (G1/G2) ou chat de espetadores (G8), salvo decisão expressa própria. Som/vibração (D16) permanece rejeitado e não é incluído neste lote.

**Dependências:** F10.0 para baseline; F10.2 se houver estado ou timers partilhados; F10.4 para novos scripts E2E em `D:\Pessoal\tools\browser`, com cópia datada, SHA-256 e manifesto; F10.5 para mudanças visuais na app real e preview aprovada. B7/B9 e produção read-only mantêm-se.

**Gate de desenho:** decisões escritas aprovadas, variante preview com URL completo aprovada, eventos/payloads/retenção/rate limits e matriz de testes definidos, e reestimativa do lote. Só depois pode ser autorizada a implementação.

**Gate de implementação, se autorizado:**

- servidor autoritativo com validação, membership, texto simples, rate limiting, sequência, capacidade e cleanup aprovados; zero fugas entre salas, tokens ou credenciais;
- cliente na variante aprovada, abrindo/fechando sem sair do jogo, com indicador de não lidas, foco e layouts responsivos preservando drag/melds/contra/flip;
- testes unitários e de integração com clientes Socket.IO reais para emissor, recetor, não membro e espetador conforme a decisão; vazios, tamanho excessivo, Unicode, texto tipo HTML, rate limit, reconnect, capacidade, reap e isolamento entre salas;
- prova de renderização como texto, sem execução de HTML/script; controlos B7/B9, suite, build, PWA, E2E em viewports responsivos e jogo de quatro clientes quando socket for tocado;
- checklist manual em dois browsers e telemóvel: enviar/receber, abrir/fechar, não lidas, reconnect, rotação e jogo utilizável com chat aberto e fechado;
- publicação, remoção ou retenção da preview, commits e push só com autorizações expressas próprias; produção read-only e sem criar salas salvo nova autorização.

## 4. Itens com disposição separada, fora do núcleo da Fase 10

| Item | Disposição proposta |
|---|---|
| Abordagem A/A2 do flip | Sessão própria, com gate próprio. A2 é a recomendação histórica; decidir refresh/reconnect, spectators, fallback e DTO. Gate: zero cartas futuras e nenhum `starterSeatId` antes do Rei em qualquer broadcast. |
| Expansão D12 a salas em lobby | Não aprovada; decisão de produto separada. D12 atual em salas de jogo é apenas regressão. |
| 41 scripts A0 | Continuam arquivados fora do gate ativo; reativação exige nova matriz, `node --check` e execução antes/depois. |
| Toggle PT-PT/EN-US | Continua adiado por não haver jogadores EN; não entra sem nova decisão. |
| D16–D18, D1 proposta B, D4 e D8 | Rejeitados/cancelados/revertidos; não reabrir por omissão. |
| A15 e G1/G2/G5–G8 | Mantêm-se rejeitados fora do chat; qualquer exceção só pelo gate de desenho de F10.11, com decisão expressa e scope próprio. |
| PDFs não rastreados, Render free tier e rollback | Regras operacionais permanentes, não tarefas de implementação. Rollback só com autorização própria. |

## 5. Ordem recomendada

`F10.0 → F10.1/F10.2/F10.3 → F10.4 → F10.5 → F10.6–F10.11 independentes`

- F10.1–F10.3 só podem ser executados em paralelo se não partilharem ficheiros nem semântica; por omissão executam-se sequencialmente.
- F10.4 vem depois das mudanças de comportamento para não codificar expectativas antigas.
- F10.6–F10.11 têm gates próprios; a rejeição de um não bloqueia os outros.
- Flip A/A2 e expansão D12 não são arrastados para esta sequência; o chat segue F10.11 com gate próprio.

## 6. Gate comum de cada lote aprovado

1. Ler integralmente os ficheiros-alvo, testes e consumidores antes de editar.
2. Adicionar primeiro um teste que reproduza o problema; quando aplicável, provar que falha no comportamento antigo.
3. Executar suite do servidor e build do cliente; soak quando motor/timers forem tocados.
4. Executar E2E afetados em foreground com timeout; PWA quando cliente/SW forem tocados; quatro clientes quando socket/reconnect/timers forem tocados.
5. Não fazer testes destrutivos em produção. Após deploy autorizado, usar apenas sondas read-only e ligações Socket.IO reais.
6. Atualizar `FASE10_PLAN.md`, `TODO.md` e demais documentos com resultados reais, sem marcar como feito o que não foi executado.
7. Apresentar gate, decisões pendentes, reestimativa e checklist manual específico das mudanças.
8. Commit separado por lote apenas com autorização; push/deploy apenas com autorização expressa nesse passo, preflight Git/remote e `/api/rooms` imediato.

## 7. Decisões que a nova sessão deve apresentar

- Aprovar apenas F10.0 inicialmente ou já indicar lotes condicionais para execução depois da triagem.
- Aprovar a correção de `inviteToken` somente se a fuga for alcançável; aprovar separadamente WS RST e `Permissions-Policy`.
- Aprovar ou rejeitar o scope de timers/imports e a semântica de saída explícita versus reload acidental.
- Escolher os alvos E2E e visuais; aprovar cada preview antes do commit final.
- Decidir separadamente SW, privacidade da room list, performance/E11, CI, cleanup E6 e o desenho do chat F10.11.
- Confirmar que flip A/A2, expansão D12, A0 e rejeições continuam fora.
- Autorizar commits e push separadamente; este documento não concede nenhuma dessas autorizações.

## 8. Estimativa

Sem nova estimativa de calendário nesta proposta. Reestimar depois de F10.0, do desenho de F10.11 e de pilotos representativos por tipo de trabalho. A Fase 9 tem dois registos distintos: o intervalo de **6–12 dias úteis**, confirmado em Q2 A, e o de **8–16 dias úteis**, registado na reestimativa pós-matriz Q22 A e pendente de confirmação nos pilotos. Nenhum deles é uma estimativa da Fase 10 nem uma promessa de calendário.
