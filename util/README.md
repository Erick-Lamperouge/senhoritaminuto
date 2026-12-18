# Minuto Útil

O portal é a publicação oficial. As entradas /util/ e /util/en/ usam o layout Astro do portal com a Trena e a Senhorita Minuto. As ferramentas e as páginas de apoio são independentes, sem mascotes. O diretório /util/ tem páginas estáticas em português e inglês. O catálogo e as ferramentas podem ser indexados. O apoio usa noindex,follow e fica fora do sitemap.

## Construção e testes

A rotina npm run build:integrated chama python3 -B util/build.py depois de montar as edições fixadas do Futebolando. A página de apoio usa apenas os métodos públicos confirmados na configuração e os QR Codes dos dois HTML publicados na mesma compilação. Não há geração de carteiras, API de pagamento, cobrança, login ou registro de atividades.

Execute npm run test:portal e os testes do portal em scripts/test-blog-portal-browser.mjs. O monitor scripts/site-health.mjs acompanha o domínio e os dois mapas do site. Antes da publicação, examine as capturas util-* da integração. Ao adicionar arquivos, atualize individualmente a lista de caminhos autorizados.

## Conversor

O arquivo pdf.js contém pdf-lib 1.17.1, com dependências e licenças em LICENSES.txt. Os arquivos pdf.min.mjs e pdf.worker.min.mjs vêm do pacote pdfjs-dist 5.6.205, build legacy sob Apache 2.0. Carregamento local sob demanda. Não há CDN ou endpoint para arquivos. O limite por operação é 25 MB e dez arquivos. O limite de páginas e o consumo de memória podem restringir certos documentos. A política de conteúdo bloqueia submissão de formulários, avaliação de código e conexões do conversor a terceiros. Preserve o isolamento antes de incluir serviços externos. Use apenas documentos de procedência conhecida. A ferramenta não faz varredura antivírus.

DOCX e PDF trocam texto simples. A redução renderiza uma cópia visual sem assinaturas ou formulários. A extração e a montagem de páginas simples removem anotações e links. Nunca apresentar resultados como validação de segurança, identidade ou autenticidade.

## Dados de viagem

- Brasil, nomes, UFs e códigos. Base de Kelvin S. do Prado, MIT, recorte de csv/municipios.csv em https://github.com/kelvins/municipios-brasileiros/tree/503e2f70bbf1b4b7ec0b1f68b09086ccc38fe861 . Licença em assets/municipios-license.txt.
- Outras cidades com nomes de região e país. Dados GeoNames por DataHub, https://github.com/datasets/world-cities/tree/0cd5d68d725cfa71e28a4eca4408e2fabd4a5b0e . CC BY 4.0, https://creativecommons.org/licenses/by/4.0/ . Remoção do Brasil, seleção de campos, deduplicação de rótulos e nomes localizados. Não pretende incluir todo povoado.
- Quando a licença de redistribuição e a soma publicada são verificadas, a compilação pode incluir estimativas do estudo de Raphael Saldanha, maio de 2024, https://doi.org/10.5281/zenodo.11400243 . O autor disponibiliza um registro por par de municípios e assume a mesma distância nos dois sentidos, conforme https://rfsaldanha.github.io/data-projects/brazil_road_distances.html . A matriz v1 verificada contém 15.437.346 pares com distância válida. Não há tráfego ao vivo. Trate os blocos e o índice de municípios como uma única versão. O navegador solicita um grupo de origens sem enviar o destino. Quando a base não estiver disponível, permanecem sugestões, consulta voluntária no Maps e entrada manual. O Maps abre no serviço externo, sem chave de API ou faturamento do projeto.

## Apoio e anúncios

O botão de apoio é opcional e não condiciona o acesso. O convite ao baixar é textual, só aparece uma vez por resultado e não dispara janelas. As páginas de apoio não têm área de publicidade. O espaço responsivo data-util-ad existe apenas depois do conteúdo explicativo, invisível, sem requisições. Para ativá-lo em outra entrega, verificar aprovação do domínio, autorização do ads.txt, hospedagem, privacidade, consentimento, separação do apoio e dos botões, adequação do conteúdo e unidades do Minuto Útil. Validar a política de conteúdo e as proteções de rede. Não reutilizar a configuração lateral do Futebolando nem inserir publicidade no contexto que lê arquivos.
