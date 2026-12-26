import lock from '../../blog-engine.lock.json' with {type:'json'};
import collection from '../../orif/resenhas.json' with {type:'json'};
import {prepare} from '../../orif/editorial.mjs';
const reviews=prepare(collection);
const hasReviews=reviews.length>0;
const filmSearch=reviews.flatMap(row=>Object.values(row.edicoes).flatMap(v=>[v.filme,v.titulo])).join(' ');
export const footballPublished=lock.policy.editorialPublished;
export function listAvailable(entries){
  return entries.filter(entry=>entry.href&&['preview','published'].includes(entry.status));
}
/** Single registry for the portfolio showcase and available links.
 * Planned themes are visual placeholders, not released blogs.
 */
export const blogCatalog=Object.freeze([
  {id:'futebolando',name:'Futebolando',icon:'football',color:'#22c55e',status:footballPublished?'published':'preview',href:'/futebolando/',englishHref:'/futebolando/en/',topicKey:'blogs.football.topic',descriptionKey:'blogs.football.description',topic:'FUTEBOL / ESPORTE',description:'Futebol além do placar: regras, clubes, campeonatos, tática e estatísticas.',search:'futebolando futebol esporte football sport soccer rules statistics estatística tática'},
  {id:'orif',name:'Orif',icon:'cinema',color:'#ff9d66',status:hasReviews?'published':'preview',badgeKey:hasReviews?'blogs.published':'blogs.orif.soon',badge:hasReviews?'PUBLICADO':'PRÉVIA',href:'/orif/',englishHref:'/orif/en/',topicKey:'blogs.orif.topic',descriptionKey:'blogs.orif.description',topic:'CINEMA / MARVEL',description:'Resenhas dos filmes da Marvel, opiniões e outros caminhos que a história poderia seguir.',openKey:'blogs.orif.open',open:'Conhecer o Orif',search:'orif cinema filmes marvel resenha opinião super-heróis crítica e se film movie comic review what if '+filmSearch},
  {id:'culinaria',name:'Culinária',nameKey:'blogs.concept.food',icon:'food',color:'#e5ad55',status:'planned',href:null,englishHref:null,topicKey:'blogs.concept.foodTopic',descriptionKey:'blogs.concept.foodDesc',topic:'TEMA EM PLANEJAMENTO',description:'Receitas e culturas gastronômicas. Nome provisório.',search:'culinaria food'},
  {id:'engenharia',name:'Engenharia',nameKey:'blogs.concept.engineering',icon:'engineering',color:'#6db8ad',status:'published',href:'/engenharia/',englishHref:'/engenharia/en/',topicKey:'blogs.concept.engTopic',descriptionKey:'blogs.concept.engDesc',topic:'CONSTRUÇÃO / REFORMA',description:'Guias para comparar orçamentos, receber materiais e acompanhar a obra. Com uma ficha gratuita.',openKey:'blogs.engineering.open',open:'Conhecer Engenharia',search:'engenharia engenharia civil reforma construção orçamento obra materiais frete guias engineering civil construction renovation quotes materials delivery'}
].map(Object.freeze));
export const availableBlogs=Object.freeze(listAvailable(blogCatalog));
