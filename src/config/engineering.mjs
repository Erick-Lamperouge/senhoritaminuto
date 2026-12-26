// One entry per publication. Language pairs share an anonymous counter identifier.
export const guides = [
  {key:'home',pt:'',en:''},
  {key:'orcamento',pt:'como-comparar-orcamentos-de-reforma',en:'compare-renovation-quotes'},
  {key:'entrega',pt:'frete-e-entrega-de-materiais',en:'building-material-delivery'},
  {key:'extras',pt:'servico-extra-na-obra',en:'renovation-changes'}
];
export const engineeringPath=(item,lang)=>'/engenharia/'+(lang==='en'?'en/':'')+(item[lang]?item[lang]+'/':'');
export const engineeringPages=guides.flatMap(item=>['pt','en'].map(lang=>({
  lang,key:item.key,path:engineeringPath(item,lang),
  other:engineeringPath(item,lang==='pt'?'en':'pt')
})));
