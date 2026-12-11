# Futebolando e Senhorita Minuto — entrega de 10/12/2026

## Resultado desta versão

O Futebolando continua integrado ao domínio Senhorita Minuto, com edições em português e inglês. Esta entrega conclui correções da mascote, revisão assistida dos oito guias, apoio por compartilhamento, preparação de Pix/link de contribuição, identificação do publisher confirmado e operação periódica sem contratar hospedagem.

As versões exatas de núcleo e conteúdo estão no `blog-engine.lock.json`. A compilação exige os arquivos dessas versões e gera `/site-build.json`; o teste após a implantação confere também o commit efetivamente publicado. Os repositórios de origem continuam separados: `futebolando/editorial` contém textos e mídias; `estrutura-dos-blogs/v2` contém o motor, configuração e registros editoriais; este repositório integra e publica o conjunto. Trabalhos futuros devem partir dos commits do lock, que são a referência de produção, e não das antigas branches Jekyll.

## Mudanças visíveis

- A bomba lança a Senhorita Minuto também em telas menores. A descida acompanha o balão com oscilações laterais contínuas. Interromper o voo preserva a posição visível; o portal fecha no lugar correto, sem saltar para uma posição intermediária.
- `/futebolando/apoie/` e `/futebolando/en/support/` oferecem compartilhamento e cópia do link. A seção financeira aparece somente depois de configurar um destino real confirmado pelo responsável.
- `/ads.txt` e a metatag de propriedade usam `pub-8963434395358915`, confirmado pelo responsável. Isso prepara a verificação do domínio, sem anunciar aprovação da conta ou inserir anúncios.
- Há página 404 em português e inglês. O blog permanece isolado dos personagens e dos scripts do portfólio.

## Editorial pronto para a decisão do responsável

Os oito artigos, em 16 versões de idioma, foram conferidos novamente em 10/12/2026. O relatório de fontes está em `futebolando/editorial/REVIEW-2026-12-10.md`; os cadernos completos e atuais estão em `estrutura-dos-blogs/docs/REVIEW-PT.md` e `REVIEW-EN.md`.

| Artigo | Leitura em português |
| --- | --- |
| Impedimento: posição e participação | [/futebolando/artigos/impedimento/](https://senhoritaminuto.com.br/futebolando/artigos/impedimento/) |
| Impedimento nos reinícios | [/futebolando/artigos/impedimento-reinicios/](https://senhoritaminuto.com.br/futebolando/artigos/impedimento-reinicios/) |
| Bola em jogo | [/futebolando/artigos/bola-em-jogo/](https://senhoritaminuto.com.br/futebolando/artigos/bola-em-jogo/) |
| Oito segundos do goleiro | [/futebolando/artigos/oito-segundos-goleiro/](https://senhoritaminuto.com.br/futebolando/artigos/oito-segundos-goleiro/) |
| História do Real Madrid | [/futebolando/artigos/real-madrid-historia/](https://senhoritaminuto.com.br/futebolando/artigos/real-madrid-historia/) |
| Libertadores 2026 | [/futebolando/artigos/libertadores-formato/](https://senhoritaminuto.com.br/futebolando/artigos/libertadores-formato/) |
| Barcelona e jogo posicional | [/futebolando/artigos/barcelona-jogo-posicional/](https://senhoritaminuto.com.br/futebolando/artigos/barcelona-jogo-posicional/) |
| Gols esperados: xG | [/futebolando/artigos/xg-gols-esperados/](https://senhoritaminuto.com.br/futebolando/artigos/xg-gols-esperados/) |

O seletor de idioma de cada matéria abre sua edição inglesa. A revisão assistida está concluída; a leitura humana e a confirmação linguística reais não foram registradas. O fluxo editorial existente exige esse registro para o lançamento. Por isso, esta entrega mantém o modo de prévia e `noindex`, com ledger real intacto. A decisão pode abranger o lote inteiro, identificando os idiomas efetivamente revisados.

O mecanismo de lançamento foi completado para aceitar um lote parcial ou completo, excluir rascunhos, preservar as datas reais e gerar sitemap/RSS apenas quando houver autorização de indexação. `npm run release:prepare`, no núcleo, produz o lote revisável sem fabricar aprovação. O responsável ainda precisa fornecer seu nome público e e-mail editorial para transparência e correções.

## Manutenção em funcionamento quando esta versão estiver em main

O workflow `site-maintenance.yml` verifica o site diariamente às 08:17 de Fortaleza, pode ser executado manualmente e roda após implantação bem-sucedida. O resultado fica no resumo do GitHub Actions e em relatórios guardados por 14 dias. O radar consulta fontes oficiais de IFAB, FIFA, UEFA, CONMEBOL e CBF, reunindo links e perguntas de apuração. Quando a fonte não oferece um feed válido, não atribui uma data de notícia por suposição.

Essa rotina detecta problemas e prepara pautas. A redação, a conferência e a publicação de matérias continuam sendo executadas durante um trabalho editorial autorizado. Não foi adicionada API paga nem uma redação autônoma permanente. A rotina prática sugerida é um guia novo e uma atualização por semana, com decisão em lote, e revisão técnica mensal. Consulte [OPERACAO-FUTEBOLANDO.md](OPERACAO-FUTEBOLANDO.md) para comandos e responsabilidades.

## Hospedagem e apoio

O GitHub Pages permite doações e financiamento coletivo, portanto a etapa atual pode continuar sem despesa inicial adicional de hospedagem. A renovação do domínio é uma despesa separada já existente. `wrangler.jsonc` prepara uma alternativa gratuita com Cloudflare Workers Static Assets; não migra o domínio nem cria recursos por si só.

Para habilitar contribuições financeiras, falta informar a chave Pix pública ou link de contribuição e o recebedor. Nenhum dado de exemplo foi utilizado. A confirmação de recebimento será feita no aplicativo financeiro do titular; não há conciliação automática.

O status do AdSense precisa ser conferido em uma sessão autenticada da conta. Publicar o arquivo de identificação não substitui adicionar/verificar o domínio e não comprova o estado **Pronto** do Google. O apoio voluntário pode funcionar independentemente dessa etapa.

## Como continuar sem reconstruir o projeto

1. Usar os commits atuais do lock como ponto de partida.
2. Corrigir/redigir na origem editorial e sincronizar conteúdo, mídias e hashes no núcleo.
3. Registrar as revisões e decisões efetivamente ocorridas; executar a validação do núcleo.
4. Atualizar os pins e a política correspondente no portal, passar a integração e implantar.
5. Conferir `/site-build.json` e o relatório HTTP do domínio. Uma falha de compilação preserva a versão pública anterior.

Testes de publicação usam dados sintéticos apenas em diretórios temporários; não atribuem autoria fictícia ao conteúdo real. Os relatórios de CI da versão correspondente e o monitor público são a evidência de cada implantação.

## Continuidade de 11/12/2026 — publicidade

O aviso de privacidade do portal, o contrato de prontidão e o estudo local de posições laterais ficam em [ADSENSE-READINESS.md](ADSENSE-READINESS.md). Não há ativação de anúncios nem mudança de autorização editorial nesta etapa.
