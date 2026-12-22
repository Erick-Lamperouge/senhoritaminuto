# Avaliações rápidas

As quatro áreas compartilham o formulário, com perguntas e opções próprias. O portal também muda o texto quando o visitante troca o idioma. O e-mail abre o aplicativo de mensagens e o envio depende de outra ação da pessoa. O contador nunca recebe essa mensagem.

## Consulta restrita

No editor SQL da base exclusiva de avaliações, escolha a versão de produção e execute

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
