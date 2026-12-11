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

## Segunda rodada: validação, limpeza e ciclo de vida

- CI 48771900337: 30/30 testes portal e 223/223 núcleo; compilação concluída, bloqueio correto pela lista histórica de arquivos permitidos. Autorizados explicitamente os três novos arquivos da auditoria, sem relaxar a proteção.
- CI 48772791941: compilação, integração, scanner de 252 textos e 19 cenários de Chromium aprovados. Última asserção do cenário Scratch recusado falhou por acesso a localStorage em iframe bloqueado no código de preparação do teste. As asserções sobre a recusa da cena haviam passado. Preparação agora limitada à janela principal, com fallback para armazenamento indisponível.
- Ciclo de vida comum para Jack, Arquivista, Fernando Inline, Fernando Tribute e Scratch: cancelamento por eventos, limpeza ao ocultar/sair, retomada de bfcache, estado ocupado inicial para mascote montado posteriormente, observação de saída do campo visível nos controladores especiais.
- TimerGroup usa um token distinto por callback, mesmo se o navegador reutilizar um ID. Destino observado durante a visita. Scratch continua a coreografia somente ao receber a fase real de término da fala da Minuto, mantendo a espera original de 380 ms; não mistura ação autônoma com fala/callback manual.
- O inventário de código-fonte e referências confirmou que os PNGs scratch-portal.png e scratch-wand.png não são utilizados pelo site: os efeitos atuais são CSS e DOM. Removidos apenas esses dois recursos públicos obsoletos (sem alteração dos sprites dos personagens). Mantidos registros históricos, textos reservados e compatibilidade de eventos antigos sem confirmação. Histórico Git preserva os recursos removidos; não é possível comprovar se algum site externo apontava diretamente para esses dois URLs.
- Acrescentados três testes unitários (ID reciclado, ciclo de vida, visibilidade CSS) e cenário real positivo de Scratch. Revalidar toda a suíte antes de promoção. Não presumir que CI de uma revisão anterior valida esta revisão.
