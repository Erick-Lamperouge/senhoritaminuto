import lock from '../../blog-engine.lock.json' with {type:'json'};
// The mascot runs in the browser. Keep editorial data and date validation in the static build.
const footballPublished=lock.policy.editorialPublished;
/** Portfolio cards and mascot discovery use the same public registry. */
const entry=(id,title,eyebrow,description,href,cta,status)=>Object.freeze({id,title,eyebrow,description,href,cta,status,eyebrowKey:'card.'+id+'.eyebrow',titleKey:'card.'+id+'.title',descriptionKey:'card.'+id+'.desc',ctaKey:'card.'+id+'.cta',statusKey:id==='blogs'&&footballPublished?'blogs.published':'card.'+id+'.status'});
export const portfolioProjects=Object.freeze([
 entry('scratch','Projeto Scratch','JOGO / SCRATCH','Um jogo desenvolvido no Scratch que combina narrativa, interação e uma improvável ameaça felina ao futuro da humanidade.','/projetos/scratch','Jogar e conhecer','PRONTO'),
 entry('fernando','FERNANDO','EDTECH / ACLS','Simulador educacional para treinamento de parada cardiorrespiratória e raciocínio em ACLS.','/projetos/fernando','Conhecer o projeto','PRONTO'),
 entry('jack','Jack-UP','JOGO EDUCACIONAL / SAÚDE','Um jogo educacional em inglês voltado à área da saúde, com desafios e perguntas clínicas sobre fraturas.','/projetos/jack-up','Jogar Jack-UP','PRONTO'),
 entry('blogs','Rede de Blogs','PUBLICAÇÕES / CONHECIMENTO','Uma coleção de publicações independentes sobre diferentes temas, com pesquisa, análise e aprendizado.','/projetos/blogs/','Explorar os blogs',footballPublished?'PUBLICADO':'PRÉVIA'),
 entry('util','Minuto Útil','UTILITÁRIOS / DIA A DIA','Converta arquivos, crie QR Codes e faça contas do dia a dia. 31 ferramentas grátis, sem cadastro.','/util/','Abrir ferramentas','PRONTO')
]);
