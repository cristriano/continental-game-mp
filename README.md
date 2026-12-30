# Continental Multiplayer

Jogo Continental multiplayer com cliente React/Vite, servidor Node/Socket.IO
autoritativo e regras partilhadas em `shared/`.

## Estado atual

- Frontend: https://continental-game-mp.vercel.app
- Backend: https://continental-game-mp.onrender.com
- Repositório: `cristriano/continental-game-mp`, branch `main`.
- Web app em Windows, Android e iOS, incluindo PWA; app Android nativa removida
  por decisão do utilizador.
- Modo espectador, drag unificado por pointer events, contra em modo tap, bots,
  reconexão/takeover e layout para mobile/tablet/desktop já implementados.
- Últimos commits: `88d1a2e` (Fase 2 — deck e fluxo de turno, pushed),
  `ad448e3` (docs da Fase 2), `3be43b1` (trigger B5 V2 na UI), `b75ccbf` (Fase 1).

## Documentação de implementação

- `IMPLEMENTATION_PLAN.md` — plano aprovado de 10 fases, backlog A1–G8,
  decisões, dependências, gates, riscos e estado do repositório.
- `TODO.md` — índice operacional das fases e histórico de decisões.
- `NEXT_SESSION_PROMPT.md` — prompt autónomo para a nova sessão.
- `AGENTS.md` — instruções obrigatórias de trabalho, ambiente, testes, commits,
  previews e convenções técnicas.
- `DEPLOYMENT.md` — configuração Vercel/Render.

O plano está aprovado. As **Fases 0, 1 e 2 foram executadas e commitadas em
2026-12-29** (Fase 2: A3/C6/C7/C8 — estado real em `IMPLEMENTATION_PLAN.md`
secção 2.9; commit `88d1a2e` pushed, deploys verificados). A **Fase 3 foi
executada em 2026-12-29** (A1/A2/A4/A5/A6/C2, A7 verificação e deadlock
phase=BOT — estado real em `IMPLEMENTATION_PLAN.md` secção 2.10; suite 240/240),
com o gate apresentado e **sem commit/deploy** à espera de autorização. As fases
4–9 aguardam instrução explícita do utilizador. Chat está adiado; D1 mobile precisa de
nova preview; A8 precisa de spike; B7/B9 ficam para a segurança final.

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
```

Baseline mais recente (2026-12-30): **304 testes do servidor passaram
(304/304)** — 168 após a Fase 0, 188 após a Fase 1 (B1–B6/B8, C1/C4, E2/E3/E8/E9),
209 após a Fase 2 (A3/C6/C7/C8 — deck e fluxo de turno), 240 após a Fase 3
(A1/A2/A4/A5/A6/C2, A7 e deadlock phase=BOT — regras centrais), 266 após os
fixes do flip/AFK (gate A5 + follow-ups), 304 após a Fase 5 (A9–A14, G3,
F1 expandido, F6-L1 — Bot AI e dificuldade; gate apresentado, sem commit)
— e o build do cliente foi concluído; **18/18 checks PWA** contra
`vite preview` local (corrido na Fase 3 porque o cliente foi alterado), sem deploy. Scripts E2E e Puppeteer estão em
`D:\Pessoal\tools\browser`; correr em foreground com timeout. Nota: os rate
limits por IP (B1/B2) partilham o bucket 127.0.0.1 em workflows E2E locais —
as envs `RATE_LIMIT_*_PER_MIN` voltam a ter efeito no commit final da Fase 3
(fix dos handlers que usavam literais fixos — decisão 4.1 do utilizador);
até esse commit, reiniciar o servidor entre scripts E2E locais evita buckets cheios.

## Controlos atuais

- Tocar/clicar no deck ou descarte quando for a vez de pegar.
- Tocar/clicar nas cartas para as selecionar.
- Selecionar uma carta e `Descartar`; double-click também descarta na fase
  adequada.
- Selecionar cartas do contrato e `Abater` para abrir.
- Drag de rato e toque usa o mesmo pipeline por pointer events.
- Sem controlos de teclado: interação por toque e rato apenas.

## Previews temporárias

- D1, apenas referência; mobile atual rejeitado:
  https://continental-game-mp.vercel.app/preview-d1.html
- Chat, apenas proposta visual e adiado:
  https://continental-game-mp.vercel.app/preview-chat.html

Não implementar estas previews como se fossem uma funcionalidade aprovada. Consultar
`IMPLEMENTATION_PLAN.md` para os gates e o cleanup aplicável.
