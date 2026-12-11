# Auditoria de interação — 11/12/2026

Base imutável: 781bdb75435b133f9d2cd9cf86df9d20c347dc07. A implantação dessa base (48563768654) e monitoramento (48564043464) passaram. Isso não valida a nova alteração.

## Primeira rodada, sem publicação

- Registro declarativo por `data-sm-project-mascot` nos cinco pontos existentes (Jack, Arquivista, Scratch, Fernando Inline e Fernando Tribute). Novos personagens não precisam ser incluídos na lista de IDs do controlador principal.
- Contrato comum em `src/scripts/mascot/interaction.js`: visibilidade, confirmação síncrona, rejeição de cenas concorrentes, limites de leitura/espera. Eventos antigos sem confirmação mantêm a fila limitada de compatibilidade.
- Scratch só inicia a continuação mágica após uma aceitação; uma interrupção alheia cancela temporizadores e visuais. O evento de término inclui destino e motivo. O alvo é conferido antes da chegada e da fala; retirada da tela cancela a visita.
- Fernando mantém textos, imagens, poses, props e interface. Jack e Arquivista mantêm cenas e intervalos. Nenhuma mudança em jogo, blog, monetização ou marcos da Minuto.
- Cinco testes unitários novos; dois cenários de navegador novos: registro de personagem desconhecido, rejeição concorrente/remoção do destino e recusa de resposta do Scratch. CI integral obrigatória antes de promoção.

## Inclusão de um novo personagem

1. Marcar o elemento visível com `data-sm-project-mascot="identificador-unico"` e um ID HTML válido e único.
2. Reusar `createProjectDialogue` para diálogos usuais ou `requestMinuteInteraction` para coreografias próprias. Não agendar a continuação de uma cena quando a função retornar false.
3. Reusar TimerGroup e speech.js; cancelar os timers em mudança de idioma, ocultação, interrupção ou saída de página.
4. Testar idioma PT/EN, cliques rápidos, movimento reduzido, saída da tela, duas solicitações concorrentes, presença e ausência da Minuto. Não alterar as regras narrativas existentes sem autorização.

## Pendências da auditoria

Ainda não é auditoria integral: separar a lógica de diálogo/estado dos controladores especiais sem alterar coreografias, testar interrupções durante toda a vida útil da visita, verificar CSS/ativos/código morto por referências e build, revisão visual humana e validação de produção somente após testes verdes. Não excluir código apenas por ser antigo. Nenhuma aprovação de CI nova presumida.
