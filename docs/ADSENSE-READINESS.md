# Monetização do Futebolando

## Verificação em 19/12/2026

Em Sites, o domínio `senhoritaminuto.com.br` passou a **Preparando** após a solicitação de revisão. A tela do domínio confirmou a conclusão das etapas iniciais. A entrada antiga de `github.io` tem estado independente. Se o painel abrir nela, selecionar o domínio próprio. Durante a análise, conservar o cadastro e aguardar a decisão. A Central de políticas e a aprovação do site têm funções diferentes.

Em 19/12 o painel mostrou **Autorizado** para ads.txt. Em 17/12 aparecia **Não encontrado**. O domínio segue **Preparando**, com análise solicitada em 17/12. A linha da raiz coincide com o identificador fornecido pelo AdSense. Os testes de produção consultam o arquivo em HTTPS, conferem a entrada HTTP, a regra de rastreamento em robots.txt e a metatag nas três páginas iniciais. Um redirecionamento HTTP só vale se apontar diretamente para a cópia HTTPS verificada. Cada seção mantém sua política de indexação. Os testes públicos não consultam a conta. A data em `account.checkedAt` indica a última leitura do painel. Atualizar esse registro só com evidência nova do AdSense.

As unidades responsivas de display existentes `left_slots` e `right_slots` foram identificadas para as laterais do Futebolando. O gerador do AdSense confirmou o mesmo publisher em ambas. Os IDs públicos ficam na configuração interna do projeto, fora das páginas. Anúncios automáticos desativados. O simulador geométrico continua sem requisições de publicidade. O relatório da compilação separa as pendências do Futebolando dos testes que só serão necessários se o portal também receber anúncios.

Para retomar, consultar Sites e selecionar o domínio próprio. Conservar o arquivo autorizado. Revisar os itens aplicáveis da lista abaixo antes de incorporar o código aos modelos. Evitar novas unidades duplicadas. Não enviar dados pessoais ou fiscais ao repositório.

- [Como o Google rastreia o arquivo ads.txt](https://support.google.com/adsense/answer/7679060?hl=pt-BR)
- [Como verificar atualizações do ads.txt](https://support.google.com/adsense/answer/12171612?hl=pt-BR)
- [Dimensionamento de unidades responsivas](https://support.google.com/adsense/answer/9183363?hl=pt-BR)

## Revisão de publicação

- O aviso de privacidade atual descreve o site sem anúncios. Antes de ativar um fornecedor, atualizar o aviso e a transparência nas duas línguas. Explicar o uso de cookies, identificadores e endereço IP, os destinatários e como revisar uma escolha.
- Definir como coletar e respeitar as escolhas em cada região atendida, incluindo o requisito de CMP certificada pelo Google onde aplicável. Até concluir a revisão, manter o carregador ausente. Em testes, inspecionar também a navegação antes de uma escolha, após recusa e após revogação.
- Conferir os termos do GitHub Pages quanto à finalidade da hospedagem antes de habilitar monetização. O estado do painel de anúncios não resolve essa análise.
- O ensaio cobre as duas línguas, a capa, artigos, páginas de apoio e o conversor. Manter downloads, contribuições e telas pequenas livres de anúncios. Os testes usam caixas inertes e verificam se houve tentativa de requisição a redes de publicidade.

## Histórico da preparação em 11/12/2026

Escopo: Senhorita Minuto + Futebolando. Base pública 21c4298ef217187cb335d54d98f705c3fed148cc. Preservar todas as interações e animações, a vitrine, os jogos e os pins editoriais. Investimento inicial zero. O identificador confirmado é `pub-8963434395358915`; não confundir verificação técnica com autorização do AdSense. Não há aprovação da conta ou do domínio confirmada nesta rodada.

## Resultado implementado

- Aviso público e bilíngue em /privacidade/, linkado no rodapé do portal; descreve armazenamento de idioma, saudação, contador, hospedagem e serviços externos atuais. A transparência do Futebolando permanece nas rotas já existentes. Não inventar identificação, e-mail, aprovação jurídica ou consentimento.
- `config/advertising-readiness.json` registra estado desconhecido da conta (null), confirmações pendentes e IDs de unidades ainda não criados. Modo estritamente `layout-review-only`.
- `scripts/advertising-readiness.mjs` é uma barreira de build em CI e deploy. Confere ads.txt, meta do publisher, páginas e arquivos JS/CSS/HTML, ausência de scripts e de marcadores de prévia, e consistência do núcleo e do aviso. Gera relatório interno, nunca em dist.
- `scripts/test-advertising-layout.mjs` monta retângulos inertes no Chromium local sobre as páginas reais da compilação integrada. Não existe HTML de anúncio nem solicitação ao Google. Capturas e JSON ficam em review-shots, não na publicação. A geometria de desktop mede o conteúdo, não reduz sua largura nem muda o layout do site. Nenhum retângulo em celular, tablet ou rotas excluídas. No portal, a reserva conservadora das laterais exige tela ultralarga; ainda NÃO comprova ausência de colisão com skate, balões, portal, futuro, escalada, rolagem e todas as animações. A integração de anúncios no portal permanece bloqueada até validar esses comportamentos com geometria definitiva.
- CI exige os testes anteriores dos mascotes, editoriais, SEO, integrações, novo contrato de prontidão e estudo de layout. Produção exige verificação HTTP adicional de /privacidade/.

## Política de posicionamento e lançamento

Começar pelo Futebolando, páginas iniciais e artigos revisados e publicados, PT/EN. Duas posições laterais candidatas de 160 px, com 48 px de separação do conteúdo, somente se couberem nas dimensões medidas. O estudo não é um tamanho final de bloco comercial. Usar unidades manuais e medidas compatíveis com o código oficial de cada unidade, sem modificar criativos, sobrepor, simular cliques ou atualizar automaticamente anúncios. Páginas de apoio, transparência, erro e navegação de séries ficam sem anúncios nesta etapa. No portal, estudar apenas a home; não renderizar anúncios nas páginas de Scratch, Jack-UP, Fernando ou vitrine de blogs. O teste usa retângulos não clicáveis e nunca dispara impressões.

Requisitos para uma mudança de ativação separada:
1. Em AdSense > Sites, confirmar o domínio "Pronto" e ads.txt "Autorizado". "Não aplicável" só corresponde a um arquivo gerenciado pela plataforma quando o painel indicar isso. A palavra DIRECT no arquivo descreve a relação com o vendedor. Concluir as tarefas de cadastro, pagamentos e identidade que o Google pedir. Manter todos os dados sensíveis, credenciais e documentos fora do Git.
2. Revisar restrições de hospedagem. O GitHub Pages veda seu uso como hospedagem gratuita de negócio online ou sites primariamente comerciais. Não inferir que todo blog com anúncios é proibido, mas não escalar monetização comercial sem verificar adequação. O wrangler.jsonc existente permite planejar migração estática para Cloudflare Workers, sem criar conta, alterar DNS ou incorrer custos nesta entrega; revisar termos e limites atuais antes de migrar.
3. Responsável confirma nome público e canal privado de contato editorial/privacidade; aprova divulgação do tratamento de dados e controles aplicáveis. Google exige divulgação de cookies/beacons/IP/identificadores e uso por terceiros; para anúncios personalizados na EEA/Reino Unido/Suíça exige CMP certificada integrada ao TCF. Configurar Privacy & messaging, revisar também LGPD e demais obrigações pertinentes. O aviso atual não é aprovação final para ads.
4. Revisão humana editorial e linguística dos oito artigos, publicação e autorização de indexação registradas nos ledgers reais. Não forjar autoria ou revisão. Usar /futebolando/ e /futebolando/en/ e o processo descrito em docs/FECHAMENTO-20261210.md.
5. Em Anúncios > Por bloco de anúncios, conferir as unidades de display identificadas e suas dimensões. Confirmar que os anúncios automáticos continuam desligados. Evitar âncoras, vinhetas e qualquer anúncio em rotas não elegíveis. Implementar os componentes nos modelos de origem.
6. Nova revisão separada: implementar loader consent-aware e posição real nos templates, validar ausência de requisições quando bloqueado, espaços e estabilidade em diferentes tamanhos, contraste/rotulagem, acessibilidade e todas as cenas do portal. Nenhuma verificação deve clicar em anúncio real. Só publicar após CI verde, evidência de todos os requisitos e confirmação de versão no domínio.

## Fontes oficiais consultadas

- Status de sites: https://support.google.com/adsense/answer/12170222?hl=pt-BR
- Unidades manuais: https://support.google.com/adsense/answer/9274025
- Auto ads: https://support.google.com/adsense/answer/9305577
- Interferência de anúncios: https://support.google.com/publisherpolicies/answer/11035030
- Conteúdo cobrindo anúncios: https://support.google.com/publisherpolicies/answer/11191353
- Jogos: https://support.google.com/adsense/answer/2768340?hl=pt-BR
- Privacidade: https://support.google.com/publisherpolicies/answer/10437794
- CMP: https://support.google.com/adsense/answer/13554116
- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits
- Cloudflare: https://developers.cloudflare.com/pages/get-started/

Não há aprovação de monetização implícita. Mantidos `policy.monetization=false`, política de prévia editorial e indexação desativada. A revisão de desenho é independente da aprovação do Google.
