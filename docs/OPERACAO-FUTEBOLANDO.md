# Operação do Futebolando

Atualizado em 10/12/2026. Horários operacionais: America/Fortaleza.

## O que funciona sem custo adicional

O site é estático: continua acessível sem computador pessoal ligado. O GitHub mantém o código e o Pages serve a versão aprovada. Apoio voluntário simples é compatível com os termos do Pages, que mencionam botões de doação e financiamento coletivo. Não é necessário contratar hospedagem para concluir esta etapa. A criação de anúncios, vendas ou serviços comerciais exige avaliar a hospedagem para esse uso.

A referência de publisher confirmada pelo responsável é `pub-8963434395358915`. O arquivo da raiz `/ads.txt` e a metatag de propriedade preparam a verificação. Eles não comprovam que o Google aceitou o site nem ativam anúncios. O status real é consultado em **AdSense → Sites**. Verificação de propriedade, pedido de revisão e estado **Pronto** são etapas distintas.

## Monitoramento e radar de fontes

O workflow **Futebolando - maintenance and research leads** roda diariamente às **08:17**, pode ser iniciado em **Actions → Run workflow** e também roda após uma implantação bem-sucedida do workflow **Deploy to GitHub Pages**. O agendamento só funciona quando este arquivo está na branch padrão e o Actions está habilitado. O horário pode atrasar; o GitHub pode desativar agendamentos em repositórios públicos sem atividade por 60 dias. Não é um monitor de disponibilidade contínua.

Cada execução faz duas tarefas independentes:

- **Saúde do site:** consulta portal, catálogo, blog PT/EN, transparência, apoio, `ads.txt`, `site-build.json` e uma URL que deve retornar 404. Confere idioma, canonical, os commits de núcleo/editorial fixados no `blog-engine.lock.json` e as políticas de publicação e indexação. Enquanto anúncios e rastreamento estiverem desativados, acusa scripts inesperados. A metatag de verificação do AdSense é permitida.
- **Radar editorial:** consulta as fontes oficiais de IFAB, FIFA, UEFA, CONMEBOL e CBF. Reúne no máximo cinco links por fonte para apuração e perguntas para selecionar uma pauta. Tenta um feed apenas quando a própria página o anuncia ou quando um endereço conferido foi cadastrado. Não adivinha URLs de RSS. Sem feed válido, a data da última publicação aparece como **não verificada**. A data da coleta nunca é tratada como data da notícia.

Os resultados ficam no resumo da execução e no artefato `futebolando-maintenance-<número>`, por 14 dias. Não são enviados e-mails nem criados issues pelo código. Falha de saúde deixa a execução vermelha; bloqueio/indisponibilidade de uma fonte externa é registrado como aviso no radar. O relatório guarda links e títulos breves, sem copiar o corpo dos artigos. Nenhuma dessas tarefas modifica ou publica conteúdo.

Comandos locais, na raiz do repositório:

```sh
node scripts/site-health.mjs
node scripts/editorial-watch.mjs
node scripts/site-health.mjs --self-test
node scripts/editorial-watch.mjs --self-test
```

No teste após uma implantação, `node scripts/site-health.mjs --expected-commit <SHA-completo-do-portal>` também verifica a versão do portal para detectar cache ou implantação antiga. A execução diária não exige que o portal publicado seja igual ao último commit do repositório: ele pode ter avançado antes da implantação. Cada chamada faz uma tentativa; o workflow de implantação pode repeti-la por um período curto até o CDN disponibilizar a versão correta.

Os relatórios são criados em `maintenance-reports/`. Use `--out-dir /caminho/temporario` se não quiser arquivos no checkout. Não os adicione aos commits rotineiros. O monitor usa apenas Node e HTTP, sem dependências extras, chave de API ou serviço pago.

## Como entram matérias novas

1. **Selecionar a pauta.** Usar o radar e necessidades do leitor. A prioridade inicial é manter guias úteis e publicar boas explicações; não produzir notícia apenas para cumprir quantidade.
2. **Apurar.** Abrir fontes primárias, conferir data do evento, versão de regulamento e contexto. Registrar os links e as incertezas. Dados de arquivo precisam continuar identificados como arquivo; não apresentar tabelas antigas como classificação atual.
3. **Redigir.** Criar texto original no repositório `futebolando`, com exemplo útil e imagens próprias/licenciadas. Não copiar matéria ou assumir direitos de imagens de uma fonte oficial.
4. **Revisar.** Checar fatos, fontes, clareza, mídia e edições PT/EN. O repositório `estrutura-dos-blogs` contém o ledger e os validadores; o fingerprint vincula a revisão à versão exata da matéria e da mídia.
5. **Aprovar um lote concreto.** A regra editorial que já existia exige revisão humana. Os oito artigos iniciais podem ser apresentados juntos para uma confirmação real do responsável. Não marcar `humanReview` nem atribuir autoria/revisão que não ocorreu. O pedido para finalizar o sistema autoriza preparação e correções, mas não cria retroativamente evidência de leitura humana de cada texto.
6. **Publicar o lote aprovado.** Atualizar registros de publicação, sincronizar origem/núcleo, validar, atualizar os commits fixados na integração e implantar. Publicação e indexação seguem as autorizações reais registradas. O teste automatizado confirma o mecanismo, sem substituir a decisão editorial.

Uma conversa com o assistente pode realizar a apuração, redação e preparação do próximo lote. Isso acontece quando a conversa ou uma tarefa autorizada é executada. O workflow entregue **não chama um modelo de IA e não funciona como redação autônoma permanente**. Um fluxo futuro que escreva sozinho exigirá execução agendada de agente ou API, credenciais quando aplicáveis, limites de custo e o mesmo controle de aprovação. Não há assinatura ou chamada paga adicionada aqui.

Rotina sugerida: duas revisões de pauta por semana, publicação em lote quando os textos estiverem prontos e uma revisão técnica mensal das dependências, links, arquivos e relatórios. Notícias urgentes entram somente quando houver capacidade de conferência. O volume deve acompanhar a qualidade e a audiência observada.

## Apoio voluntário e manutenção financeira

As páginas de apoio podem oferecer compartilhamento e cópia do link imediatamente. Para disponibilizar Pix ou endereço de cripto, o responsável precisa fornecer o dado público de recebimento e confirmar titular/rede. Não inventar chave, carteira, beneficiário ou confirmação de pagamento. O site não recebe nem armazena senha bancária. A confirmação de um apoio ocorre no aplicativo financeiro do titular; não há conciliação automática implantada.

O critério para contratar algo depois é necessidade comprovada, receita e orçamento do responsável. Não existe garantia de receita mínima ou de que doações pagarão uma contratação. O domínio já contratado continua sujeito à renovação separada da hospedagem.

## Alternativa gratuita preparada: Cloudflare estático

`wrangler.jsonc` aponta para o **dist integrado** do portal e dos blogs. É somente configuração pronta: não cria conta, não publica uma cópia e não muda o DNS. A documentação atual da Cloudflare recomenda Workers Static Assets para novos projetos; os pedidos de arquivos estáticos são gratuitos e ilimitados, sem custo adicional de armazenamento. Não há Worker de servidor, banco ou recurso pago nesta configuração.

Para migrar quando necessário: criar/acessar uma conta Cloudflare no plano gratuito, construir a versão integrada já validada, implantar primeiro em endereço temporário e conferir rotas, imagens, idiomas, 404, `ads.txt` e canonicals. O processo de build deve preparar os repositórios de núcleo e editorial **nos commits do lock**, como a CI atual; `npm run build` sozinho gera apenas o portal. Só associar o domínio depois de a cópia estar correta. Workers Custom Domains exige zona DNS ativa no Cloudflare e remoção de registro conflitante. Preservar o domínio, caminhos `/futebolando/` e `/futebolando/en/`, e uma versão recuperável no GitHub.

A configuração tem `404-page`; o arquivo `src/pages/404.astro` gera a página necessária. Não habilitar fallback de SPA, que transformaria endereços inexistentes em respostas 200. O Free possui limites de arquivos e tamanho; funções de servidor e outros produtos têm franquias próprias. Não ativar plano pago, recarga ou recursos adicionais para esta etapa.

Netlify Free permite uso comercial, mas usa créditos e pausa os sites da equipe ao esgotá-los; cada deploy de produção também consome créditos. Vercel Hobby é destinado a uso pessoal não comercial. Por isso, manter Pages agora e preparar Cloudflare estático é a escolha operacional adotada.

## Fontes e regras consultadas

- [GitHub Pages: apoio voluntário e usos permitidos](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features#pages).
- [Limites do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits).
- [Agendamentos do GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows#schedule).
- [Cobrança do GitHub Actions](https://docs.github.com/en/billing/concepts/product-billing/github-actions): runners padrão são gratuitos em repositórios públicos; rever franquia se mudar para privado ou runner maior. Os relatórios têm retenção curta e também estão sujeitos aos limites de armazenamento do Actions.
- [AdSense: adicionar, verificar e pedir revisão de um site](https://support.google.com/adsense/answer/12169212?hl=pt-BR).
- [Cloudflare: custos de Static Assets](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/).
- [Cloudflare: limites de Workers](https://developers.cloudflare.com/workers/platform/limits/).
- [Cloudflare: migração de GitHub Pages](https://developers.cloudflare.com/workers/static-assets/migration-guides/github-pages-to-workers/).
- [Cloudflare: domínio próprio](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).
- [Netlify: plano gratuito e créditos](https://docs.netlify.com/manage/accounts-and-billing/billing/billing-for-credit-based-plans/credit-based-pricing-plans/).
- [Vercel Hobby: uso permitido](https://vercel.com/docs/plans/hobby).

As fontes editoriais, perguntas de apuração e endereços conferidos estão em `config/editorial-sources.json`. Verificar termos e preços novamente antes de uma futura contratação.
