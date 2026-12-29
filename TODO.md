# To-do / ideias futuras

## Modo Spectate (observador de jogos) — ASSESSMENT (fev/2026)

Pedido do utilizador: botão para ver um jogo a decorrer sem entrar como jogador.

### Abordagem recomendada: socket separado, sem lugar

Novo evento socket `spectate_room` que faz join ao room do socket.io apenas
para receber updates, SEM atribuir lugar. O servidor envia o estado público
(messa informação que os jogadores veem dos adversários: melds, descarte,
contagem de cartas) — NÃO as cartas na mão de cada jogador.

### O que é preciso

1. **Servidor** (~2h):
   - Evento `spectate_room` em gameSocket.js: socket.join(room) sem addHuman
   - `publicGameStateFor` com flag `spectator: true` — omite viewerSeatId,
     não expõe cartas de nenhum jogador
   - Bloquear ações de sockets sem lugar (validação extra no handler `action`)
   - Opcional: contar spectators por sala e expor na lista

2. **Cliente** (~3h):
   - Botão "Ver jogo" nos cards da lista (salas em jogo)
   - Modo read-only da mesa: mesma UI do jogo mas sem mão, sem botões de ação,
     sem drag & drop. Banner "Modo espectador" no topo.
   - Botão "Sair do spectate" para voltar ao lobby

3. **Decisões pendentes**:
   - Spectators veem as cartas na mão dos jogadores? Recomendação: NÃO —
     apenas informação pública (melds, descarte, contagens).
   - Limite de spectators por sala? Recomendação: sem limite por agora.
   - Spectate de salas com password? Recomendação: exigir password.

### Alternativas rejeitadas
- **Lugar de spectator no engine**: complica turn order, contra queue, scoring.
- **Reutilizar ligação existente**: um socket só pode estar numa sala; forçaria
  sair do jogo actual para espectar outro.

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

## Apps móveis (iOS / Android) — DECIDIDO (dez/2026)

Fica só a **web app em todas as plataformas** (Windows, Android e iOS via
browser + PWA instalável). A PWA está no ar e validada em produção
(`node /d/Pessoal/tools/browser/pwa-test.cjs [baseUrl]`, 18 checks):
manifest, service worker (só cacheia `/assets/`), ícones e meta tags iOS.

A app Android nativa (APK/Capacitor) foi **removida** por decisão do
utilizador. Todo o trabalho (scaffolding Capacitor, botão back, fixes de
reconexão mobile, nota de como refazer o APK) fica no histórico git:
commits `60d3a55` a `495ee20` e a remoção em `319453a`.
