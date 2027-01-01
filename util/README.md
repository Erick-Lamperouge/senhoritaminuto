# Minuto Útil

O portal é a publicação oficial. As entradas /util/ e /util/en/ usam o layout Astro do portal com a Trena e a Senhorita Minuto. As ferramentas e as páginas de apoio são independentes, sem mascotes. O diretório /util/ tem páginas estáticas em português e inglês. O catálogo e as ferramentas podem ser indexados. O apoio usa noindex,follow e fica fora do sitemap.

## Construção e testes

A rotina npm run build:integrated chama python3 -B util/build.py depois de montar as edições fixadas do Futebolando. A página de apoio usa apenas os métodos públicos confirmados na configuração e os QR Codes dos dois HTML publicados na mesma compilação. Não há geração de carteiras, API de pagamento, cobrança, login ou registro de atividades.

Execute npm run test:portal e os testes do portal em scripts/test-blog-portal-browser.mjs. O monitor scripts/site-health.mjs acompanha o domínio e os dois mapas do site. Antes da publicação, examine as capturas util-* da integração. Ao adicionar arquivos, atualize individualmente a lista de caminhos autorizados.

## Conversor

O arquivo pdf.js contém pdf-lib 1.17.1, com dependências e licenças em LICENSES.txt. Os arquivos pdf.min.mjs e pdf.worker.min.mjs vêm do pacote pdfjs-dist 5.6.205, build legacy sob Apache 2.0. Carregamento local sob demanda. Não há CDN ou endpoint para arquivos. Para PDF, fotos, DOCX e XLSX, o limite por operação é 100 MB. É possível juntar até dez PDFs ou dez fotos. TXT admite 800 kB e CSV admite 2 MB. Acima de 25 MB a interface mostra um aviso sobre uso de memória. O limite de páginas e o consumo de memória podem restringir certos documentos. A política de conteúdo bloqueia submissão de formulários, avaliação de código e conexões do conversor a terceiros. Preserve o isolamento antes de incluir serviços externos. Use apenas documentos de procedência conhecida. A ferramenta não faz varredura antivírus.

A rota original /util/converter/ abre em Converter Arquivos. A mesa de origami usa uma imagem WebP local e o título fica fixo durante o uso. O caminho em inglês é /util/en/convert/. Os atalhos mudam as opções na página. Os dois endereços são canônicos nas suas línguas. Ao alterar o conteúdo de uma página, conferir a data correspondente no mapa de util/build.py. Não atualizar datas em compilações de rotina.

O leitor de DOCX e XLSX lê o diretório ZIP e abre apenas as partes solicitadas, com limites de expansão e verificação de tamanho e CRC. O módulo word.js repagina DOCX em A4 com uma fonte padrão, títulos, estilos diretos, alinhamento central ou à direita, quebras manuais e figuras locais JPG e PNG. Tabelas ficam em sequência, sem grade. Não inclui cabeçalhos, rodapés, objetos ou imagens externas. Símbolos fora do conjunto da fonte podem impedir a conversão. O limite para figuras é 40 imagens distintas, 80 inserções, 32 MB por arquivo e 100 MB somados antes da normalização. A prévia abre uma página por vez e é descartada ao alterar os arquivos ou opções. PDF para DOCX e DOCX para TXT extraem texto simples. TXT (UTF-8) vira Word ou PDF. Uma página de PDF pode virar JPG, PNG ou WebP, conforme o navegador.

O módulo sheets.js converte entre PDF, Excel XLSX e CSV em ambas as direções. Em PDFs com texto selecionável, estima linhas e colunas pela posição do texto. Aceita até 50 páginas, sem OCR. A prévia exibe até oito linhas. Um XLSX de entrada usa uma aba visível por vez, valores salvos e formatos básicos de data e percentual. Linhas e colunas ocultas e linhas vazias ficam de fora. Fórmulas sem valor em cache interrompem a conversão. Não recalcula fórmulas nem copia gráficos, vínculos, estilos ou macros. O XLSX de saída armazena texto, inclusive números e códigos. O CSV usa UTF-8 com BOM e o separador local. Expressões parecidas com fórmulas recebem um apóstrofo.

A tabela admite 5.000 linhas, 64 colunas, 30 mil células e 400 mil caracteres, com até 32.767 por célula. Para gerar PDF em A4, o limite é 12 colunas e 150 páginas, com repetição do primeiro registro como cabeçalho. As partes XML do arquivo XLSX têm limites próprios de expansão. A exportação em lote de PDF para JPG e PNG gera um ZIP com até 50 imagens, lado maior limitado a 2.000 pixels e limite somado de 45 MB.

A redução renderiza uma cópia visual sem assinaturas ou formulários. A extração e a montagem de páginas simples removem anotações e links. Nunca apresentar resultados como validação de segurança, identidade ou autenticidade.

## Dados de viagem

- Brasil, nomes, UFs e códigos. Base de Kelvin S. do Prado, MIT, recorte de csv/municipios.csv em https://github.com/kelvins/municipios-brasileiros/tree/503e2f70bbf1b4b7ec0b1f68b09086ccc38fe861 . Licença em assets/municipios-license.txt.
- Outras cidades com nomes de região e país. Dados GeoNames por DataHub, https://github.com/datasets/world-cities/tree/0cd5d68d725cfa71e28a4eca4408e2fabd4a5b0e . CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ . Remoção do Brasil, seleção de campos, deduplicação de rótulos e nomes localizados. Não pretende incluir todo povoado.
- Quando a licença de redistribuição e a soma publicada são verificadas, a compilação pode incluir estimativas do estudo de Raphael Saldanha, maio de 2024, https://doi.org/10.5281/zenodo.11400243 . O autor disponibiliza um registro por par de municípios e assume a mesma distância nos dois sentidos, conforme https://rfsaldanha.github.io/data-projects/brazil_road_distances.html . A matriz v1 verificada contém 15.437.346 pares com distância válida. Não há tráfego ao vivo. Trate os blocos e o índice de municípios como uma única versão. O navegador solicita um grupo de origens sem enviar o destino. Quando a base não estiver disponível, permanecem sugestões, consulta voluntária no Maps e entrada manual. O Maps abre no serviço externo, sem chave de API ou faturamento do projeto.

## Apoio e anúncios

O botão de apoio é opcional e não condiciona o acesso. O convite ao baixar é textual, só aparece uma vez por resultado e não dispara janelas. As páginas de apoio não têm área de publicidade. O espaço responsivo data-util-ad existe apenas depois do conteúdo explicativo, invisível, sem requisições. Para ativá-lo em outra entrega, verificar aprovação do domínio, autorização do ads.txt, hospedagem, privacidade, consentimento, separação do apoio e dos botões, adequação do conteúdo e unidades do Minuto Útil. Validar a política de conteúdo e as proteções de rede. Não reutilizar a configuração lateral do Futebolando nem inserir publicidade no contexto que lê arquivos.

## Manutenção das telas

- O arquivo `util/catalog.json` define os nomes, endereços, botões e textos de cada ferramenta nos dois idiomas. A vitrine, as páginas, os dados estruturados, o mapa do site e o monitor de publicação usam esse catálogo. Os testes de navegador mantêm uma lista independente dos endereços já publicados para detectar quebras de links.
- Edite a navegação, o título e os formulários comuns em `util/build.py`. O cartão de resultado é compartilhado. Os estilos da apresentação ficam em `util/assets/portal.css`.
- As orientações em `util/instructions.py` são selecionadas na construção. Cada página recebe somente a ajuda e a privacidade da sua ferramenta e do seu idioma. `site.js` só exibe o conteúdo. As calculadoras usam `calc.js` mais o módulo de cada cálculo.
- Cada operação de `choices` em `util/assets/convert.js` define o texto do menu, o botão de ação e a extensão do arquivo. Mantenha essa definição alinhada com as operações de `documents.js` e `formats.js`.
- Para incluir o compartilhamento, use um único elemento `data-share-page` e os recursos locais `/compartilhar.js` e `/compartilhar.css`. O botão compartilha o título e o endereço público sem consulta ou fragmento. No Orif, a opção separada de compartilhar uma pergunta inclui o texto e o índice predefinidos.
- Execute os testes de navegador com um PDF fictício. Verifique as alternativas de cópia, o cancelamento e a ausência de dados digitados ou arquivos no compartilhamento. Não use arquivos reais de visitantes em capturas ou registros.

## Texto, datas, porcentagens e QR Codes

O catálogo bilíngue reúne 23 ferramentas. Cada entrada define uma chamada, uma explicação de privacidade e termos de busca. As capas usam ilustrações locais de papel dobrado. Cada WebP novo contém duas cenas, posicionadas por paper.css. As duas versões do catálogo e as vinte páginas das ferramentas entram no sitemap de /util/.

O navegador executa as cinco ferramentas de everyday.js sem enviar o conteúdo digitado. As datas usam dias inteiros em UTC, com referência inicial no dia local. A contagem de segunda a sexta inclui feriados. Aniversários de 29 de fevereiro são contados em 28 de fevereiro em anos comuns. O contador usa Intl.Segmenter quando disponível. O gerador usa qrcode-generator 2.0.4, com licença MIT reproduzida em lib/LICENSES.txt, e cria arquivos PNG e SVG sem um link intermediário. O gerador aceita até 1.200 bytes em UTF-8 por código. Quem escanear o código poderá ler o conteúdo escolhido.

A gratuidade vale para usos repetidos. Os limites de tamanho, formato e memória são por operação. Ao modificar as ferramentas, confira se a chamada de cada uma continua fiel ao funcionamento, inclusive quanto ao Google Maps na calculadora de viagem.

## Relógio, arquivos e cálculos

As seis ferramentas de suite.py têm uma página por idioma e um script local por ferramenta. A busca sempre volta a pesquisar no catálogo inteiro. O filtro por assunto limpa a consulta anterior.

O relógio da Senhorita Minuto usa a hora local, 18 toques sintetizados com Web Audio, controle de volume ao vivo e um arquivo opcional do visitante e, a pedido do visitante, a API de bloqueio de suspensão da tela quando disponível. A contagem usa o horário de término. Não depende da quantidade de atualizações da tela. O navegador pode suspender o áudio e os temporizadores. Fechar ou recarregar a página interrompe a sessão.

O editor usa o Canvas para salvar uma imagem estática. Os limites são 100 MB, 32 megapixels e 16 mil pixels por lado. O sorteador usa números aleatórios do navegador sem repetir resultados dentro da rodada quando solicitado. A calculadora interpreta apenas operações conhecidas. O conversor de unidades não consulta serviços externos.

O conversor de mídia usa apenas arquivos locais. Os links do Studio e do Takeout abrem o Google a pedido da pessoa. Nenhum link de vídeo é processado. Durante a compilação, o projeto copia as versões fixadas de Mediabunny e da extensão MP3. A página carrega os módulos do próprio domínio sob demanda. A política de conteúdo permite compilar WebAssembly somente nessa página para o codificador LAME. O aviso, as licenças e os caminhos para o código-fonte acompanham a publicação em /util/lib/media-licenses.txt.

O suporte a formatos depende dos codecs do navegador. A ferramenta tenta MP4 com H.264 e áudio AAC, depois WebM com VP9 ou VP8 e áudio Opus. Só grava a faixa principal e rejeita qualquer conversão que descarte o som sem autorização. O limite de entrada é 500 MB e o de saída é 250 MB. Resolução, duração e memória disponível também afetam o resultado.


## PDF e imagens

As seis páginas de studio.py reutilizam o seletor, a prévia e a geração do link local de studio.js. O navegador carrega cada motor só quando necessário. O limite de entrada é 100 MB por arquivo. A memória disponível também limita os resultados.

- O editor de PDF mantém a página original e aplica a anotação transparente por cima. Não serve para ocultar dados nem para assinar digitalmente. Aceita até 100 páginas. O organizador mostra miniaturas sob demanda e copia até 300 páginas.
- O recorte usa ONNX Runtime Web em um worker. A compilação do site baixa o U²-Net pequeno publicado pelo rembg, confere o SHA-256 fixado em studio.py e guarda uma cópia em node_modules/.cache. Nenhum modelo vem de terceiros durante o uso. O pincel também funciona sem o modelo.
- O leitor usa Tesseract.js com português e inglês hospedados no site. Lê fotos ou grupos de até dez páginas de um PDF. Confira o conteúdo extraído.
- A conversão de HEIC usa o módulo CSP de heic-to. O editor de fotos permite posicionar o recorte por toque, mouse ou controles de posição. Créditos em /util/lib/studio-licenses.txt.
- O relógio usa melodias próprias e trechos de composições clássicas. O áudio escolhido pelo visitante permanece na memória da aba e toca por até 15 segundos por repetição. O volume inicial é 70%. Não há persistência de faixas ou volume.

### Bingo de festa

A página bilíngue usa o gerador de QR local e o sorteador do Minuto Útil. O organizador escolhe de 3 a 5 linhas, 5 colunas, centro livre opcional no 5 × 5, até 200 números e até 100 cartelas. A geração escolhe índices de combinações sem reposição com BigInt. O sorteio usa a aleatoriedade do aparelho separadamente.

Em **Configurar bingo**, a faixa padrão de 50 bolas é 1–50, inclusive ao organizar as colunas. O zero exige escolha explícita. O painel, o sorteio e a impressão usam a mesma faixa. Se faltarem combinações, é possível reduzir o número de cartelas ou aumentar o de bolas pelos atalhos do aviso. O organizador pode jogar sem imprimir ou abrir a prévia na mesma janela.

Os convites b1 preservam as cartelas misturadas com números a partir de 1. Em **Organizar por coluna**, os convites b2 incluem o primeiro número (0 ou 1). O campo `max` indica o total de números. As cinco faixas são consecutivas e os números que sobram na divisão vão para as primeiras letras. Com 24 números e centro livre, a faixa menor fica no N. A quantidade de cartelas é o produto das combinações por coluna. Os números crescem de cima para baixo. O centro livre usa `null` para que o zero possa ser sorteado e marcado.

O convite permite reproduzir o lote inteiro e selecionar uma cartela. O trecho final na impressão identifica o lote. Quem organiza distribui os números de cartela e anuncia as chamadas em voz alta. A conferência local considera todas as cartelas geradas. Não há reserva automática. O progresso e os nomes opcionais ficam em sessionStorage. A impressão e o PDF usam a mesma arte e a mesma geometria. O padrão é de quatro cartelas por folha A4 e pode ser trocado por presets ou medidas em cm.

Em **Imprimir ou PDF**, a quantidade pode passar do total inicial até o limite de cartelas distintas do jogo (no máximo 100). Ao mudar a primeira cartela, a quantidade se ajusta ao espaço restante. Em um jogo de 100 cartelas, a partir da nº 2 cabem até 99. **Todas** volta à nº 1 e seleciona o jogo inteiro. A prévia usa a mesma semente para manter os números anteriores. As extras entram na conferência do sorteio ao abrir a impressão do navegador ou concluir a geração do PDF. A janela da impressora não informa se o papel foi impresso ou se a operação foi cancelada. Imprimir uma parte mantém as demais. A primeira linha da lista de nomes corresponde à primeira cartela da seleção. Convites enviados antes de ampliar o jogo continuam com a seleção original, e os novos incluem as extras.

A transmissão é opcional. Com `bingo-room/config.json` em `null`, a página continua presencial e não usa o serviço. O conteúdo de `bingo-room` é exclusivo do projeto independente do bingo. Não usar o serviço ou o banco de avaliações para transmitir o sorteio. O convite ao vivo acrescenta um identificador de leitura ao fragmento. Só a aba do organizador mantém a chave independente de escrita. A função envia uma sequência de atualizações pelo fluxo de resposta HTTP e permite reconectar à rodada mais recente. O cache regional é temporário e pode expirar antes das duas horas previstas desde a última atualização. Não é um registro de auditoria. Não lançar nomes, marcações ou credenciais em logs.

Para habilitar após validação, conferir a conta, o plano e o domínio da implantação, verificar com dois navegadores e definir o endereço permitido tanto no arquivo de configuração quanto na política de conexão do Bingo. A única origem de jogo permitida no serviço é o portal. Reavaliar os termos de uso do plano antes de monetizar o projeto. O modo presencial e o PDF não dependem do servidor.
