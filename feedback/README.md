# Avaliações rápidas

As quatro áreas compartilham o formulário, com perguntas e opções próprias. O portal também muda o texto quando o visitante troca o idioma. O e-mail abre o aplicativo de mensagens e o envio depende de outra ação da pessoa. O contador nunca recebe essa mensagem.

## Consulta restrita

No editor SQL da base de contadores, escolha a versão de produção e execute

```sql
SELECT dia, pagina, idioma, resposta, total
FROM public.avaliacoes
ORDER BY dia DESC, pagina, idioma, total DESC;
```

Cada linha corresponde a uma combinação de dia (São Paulo), página, idioma e resposta. A coluna `total` informa quantas vezes a opção foi escolhida. O valor `ok` indica uma resposta positiva. Os outros códigos estão em `public/avaliar.js`. Abrir um menu ou voltar deixa as contagens intactas. Interpretar como votos. Uma pessoa pode repetir o voto se recarregar a página e uma falha de conexão seguida de nova tentativa pode duplicá-lo.

O serviço recebe apenas os códigos fixos de página, idioma e escolha. Não envia nomes de arquivo, campos preenchidos, parâmetros do endereço ou identificadores de visitantes. Não criar logs de requisições no código. Os provedores podem reter registros técnicos. E-mails pessoais nunca entram na base de votos.

## Publicação e manutenção

1. Após a montagem integrada, `node feedback/targets.mjs --seed` produz o cadastro de páginas e opções com base no catálogo e no inventário editorial. Antes de publicar páginas novas, validar `feedback/schema.sql` e esse cadastro na base de validação e aplicar na produção isolada. A atualização preserva as contagens.
2. Implantar apenas `feedback/service` no projeto exclusivo da Vercel. Usar conexão de servidor, preferencialmente `VOTE_DATABASE_URL` com acesso restrito a USAGE no esquema e EXECUTE em `feedback.registrar(text,text,text)`. A integração do banco também oferece `DATABASE_URL`. Manter as credenciais fora do repositório, do site e dos relatórios.
3. Conferir o domínio de produção, a integração com o banco e a resposta do serviço. Definir `endpoint` no arquivo `feedback/config.json` com o endereço HTTPS verificado, terminado em `/api/voto`. Para suspender a coleta, usar `null` e publicar o site novamente. Nessa configuração o contato por e-mail permanece.
4. Rodar `npm run test:portal`, `npm run build:integrated`, `node scripts/check-blog-integration.mjs` e `node scripts/test-blog-portal-browser.mjs`. O teste de navegador intercepta os envios para que não entrem votos artificiais.

O serviço responde 204 ao gravar. Não há consulta pública nem confirmação de gravação em caso de erro. O limite por instância é de 120 tentativas por minuto e cada combinação aceita até 5.000 votos por dia. A origem permitida e esses limites reduzem abuso, mas não comprovam que cada voto veio de uma pessoa diferente.

## Audiência privada

O portal, o Minuto Útil, o Orif e o Futebolando compartilham um serviço de escrita. O endereço histórico termina em `/api/voto`. O banco separa os códigos reservados com `.medir-` antes de processar votos. O catálogo `audience.codes` aceita apenas combinações de página, ação e idioma geradas na montagem. A tabela `audience.totals` guarda totais diários (São Paulo). A consulta exige acesso ao banco.

No editor SQL do Neon, use a branch `main` do banco `neondb` e escolha uma consulta.

```sql
-- Hoje e os seis dias anteriores
SELECT * FROM public.audiencia_7_dias;

-- Histórico diário de cada página
SELECT * FROM public.audiencia_diaria;

-- Tipos de arquivo gerado, incluindo docx-pdf no conversor
SELECT * FROM public.conversoes_diarias;
```

- Aberturas (`open`) contam uma vez por carregamento visível. Recarregar a página pode contar outra vez. A página de privacidade fica de fora.
- Usos (`feature`) contam a primeira interação com os campos ou comandos da ferramenta por abertura. Selecionar um arquivo conta como uso, mesmo se ele estiver inválido.
- Conclusões (`result`) contam cada arquivo pronto para baixar nas nove ferramentas de arquivos. Um resultado gerado com o exemplo também conta. Repetir a conversão conta de novo. Não é uma contagem de downloads nem de pessoas únicas. As imagens de entrada do conversor são agrupadas em `image`.
- Não gravar histórico de eventos nem associar pedidos. O corpo leva apenas três códigos. A rede pode falhar, navegadores e bloqueadores podem recusar a contagem e há limites contra excesso. O limite do serviço é compartilhado e cada combinação de audiência aceita até 10.000 incrementos por dia. O serviço não autentica visitantes. As métricas são aproximadas.
- Desativar pelo controle em `/privacidade/#audiencia` salva apenas a preferência local. O site também respeita GPC e Do Not Track. O contador de audiência fica desligado em testes, prévias, iframes e navegadores sem acesso ao armazenamento local. Os provedores podem guardar registros técnicos.
- Para suspender somente a audiência, mudar `audience` em `feedback/config.json` para `false` e publicar o portal. Rever o uso da hospedagem antes de ativar publicidade.

Na primeira instalação, aplicar `feedback/audience.sql`, a saída de `node feedback/audience.mjs --audience-seed` e a função de encaminhamento de `feedback/schema.sql` em transação, primeiro na validação e depois em produção. O cadastro é aditivo. Repetir a etapa de cadastro ao publicar novas páginas ou formatos. A verificação de disponibilidade usa os códigos `portal.medir-estado`, `pt` e `open`. A resposta 204 indica que o catálogo está disponível e não gera uma visita.
