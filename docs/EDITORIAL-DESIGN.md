# Design editorial por proximidade

## Direção aprovada — 29 de novembro de 2026

Informações relacionadas formam grupos por proximidade, alinhamento, hierarquia tipográfica e espaço em branco. Superfícies e caixas distinguem funções quando isso ajuda a leitura. Título, explicação e ação principal pertencem ao mesmo grupo visual.

## Aplicação

- **Portal:** apresentação e ações à esquerda, diretório compacto à direita; coleção numerada de projetos com divisórias discretas; busca junto ao título da coleção; apresentação pessoal e navegação final próprias.
- **Projetos:** categoria, título, resumo e ações no mesmo eixo; mascote com espaço próprio; faixa de informações secundárias e conteúdo detalhado abaixo. Incorporações dos jogos continuam em superfícies próprias.
- **Catálogo:** introdução com acessos diretos à seleção de universos e às publicações; seletor preservado; Futebolando em composição com arte e texto associados.
- **Futebolando:** chamada principal e imagem lado a lado no computador; chamada primeiro no celular; destaques, pautas, séries e arquivo em sequência editorial. Artigos, navegação de série e transparência usam a mesma hierarquia. Espaços de anúncios inativos deixam de interromper o conteúdo.

O CSS do portal é delimitado por `.editorial-portal`. O núcleo usa `.blog[data-layout=editorial]`. Paleta e tipografia próprias do Futebolando, temas, idiomas, ícones, dados, conteúdos editoriais e política de prévia são preservados. Os componentes e scripts dos mascotes, os jogos incorporados e o simulador externo não são modificados por esta entrega.

## Manutenção

Usar a mesma escala de títulos, medidas de leitura e ritmo de espaçamento em páginas novas. Evitar transformar cada parágrafo em cartão. Reservar superfícies para diretórios, controles, avisos, tabelas ou experiências incorporadas que precisem de separação. Manter a relação entre título, descrição e ação ao reordenar para celular.

Ícones de ligação externa usam SVG decorativo para evitar dependência da disponibilidade de glifos no dispositivo. Links e controles mantêm foco visível; navegação por teclado tem atalho para o conteúdo; reduzir movimento continua respeitado.

## Verificação

Os testes existentes cobrem registro e pesquisa de projetos, seletor, comportamento dos mascotes e integridade da integração. A revisão visual abrange computador, larguras de 390 e 320 pixels, temas claro/escuro, PT/EN, busca, páginas de projeto, catálogo, artigos, séries e transparência. O build integrado confere pins, bytes editoriais, rotas e isolamento do CSS/JS. A publicação depende dos workflows do núcleo e do portal aprovados.

Referências de composição: [proximidade](https://www.nngroup.com/articles/gestalt-proximity/) e [região comum](https://www.nngroup.com/articles/common-region/).
