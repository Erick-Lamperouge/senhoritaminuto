# Orif

Blog independente de cinema da Rede de Blogs. A capa em /orif/ e /orif/en/ funciona antes da estreia. A capa, as páginas de apoio e a apresentação usam a assinatura pública Erick Lamperouge. O Arquivista recebe o leitor no catálogo.

## Acrescentar uma resenha

1. Trabalhe fora do repositório público até a aprovação do texto. Publique exclusivamente material final. Não inclua anotações, dados de colaboradores ou metadados pessoais nos arquivos ou no histórico.
2. Em orif/resenhas.json acrescente à lista resenhas um objeto com aprovada igual a true, ano de lançamento do filme, data de publicação no formato AAAA-MM-DD e edicoes com a chave pt-BR. Acrescente en apenas quando a tradução estiver pronta e autorizada.
3. Cada edição precisa de slug em minúsculas com hífens, filme, titulo, chamada e texto. Use uma lista de parágrafos em texto simples para texto. A chamada e o texto inicial devem poder ser lidos sem revelar o final. Os campos opcionais spoilers e eSe são listas de parágrafos. Ambos ficam recolhidos inicialmente.
4. Revise as páginas geradas em /orif/resenhas/ e /orif/en/reviews/. A capa mostra primeiro os textos mais recentes e oferece busca a partir de duas resenhas no idioma. Não aparecem links para traduções ausentes.
5. A opção indexar fica falsa até a liberação da primeira edição para busca. Quando autorizada, confirme as referências canônicas, os links entre idiomas e o mapa de páginas antes de divulgar a edição. Apoio e apresentação continuam fora da indexação.

## Verificação

Rode npm run test:portal e a integração normal do portal. O comando node orif/build.mjs usa o núcleo fixado em .blog-core-source e requer uma saída limpa. O portal fornece as fontes locais e suas licenças. A integração testa a busca na rede, o visual em quatro larguras, a navegação nos dois idiomas e o isolamento da página de apoio.

Apoio usa o perfil confirmado do núcleo e valida cada matriz de QR Code. Não há checkout nem custódia. O contato é uma sugestão por e-mail iniciada pelo leitor. Os espaços data-orif-ad estão ocultos depois da leitura. Uma futura ativação precisa de verificação de aprovação, hospedagem, políticas, consentimento e isolamento do apoio. Não carregar propaganda na capa vazia, em Sobre ou em Apoie. A arte original da fachada fica em orif/assets/estreia.svg.

