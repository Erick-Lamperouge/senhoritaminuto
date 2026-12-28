// Reading exercises for the portal edition. Keep the upstream articles intact.
const exercises = {
  overview: [
    ['O que você viu antes do gol?',
     'Imagine o lance. A bola passa rente à lateral, o ponta dispara e leva o marcador junto. O passe sai por dentro e o centroavante perde o gol. Se fosse rever a jogada, onde você apertaria a pausa?',
     'Três pausas, três perguntas',
     'Na lateral, procure uma imagem alinhada à marcação. Na arrancada, olhe quem saiu do meio para cobrir o ponta. Por fim, pare no instante do chute. Qual era o ângulo do atacante e quem ainda estava entre ele e a meta?',
     'A primeira dúvida é de regra, a segunda é de tática e a terceira ajuda a entender a qualidade da chance. Dá para estudar as três no mesmo replay.'],
    ['What happened before the shot?',
     'Picture a ball skimming the touchline. The winger sprints and takes a defender along. A pass goes through the middle and the striker misses. Where would you pause the replay?',
     'Three pauses, three questions',
     'Start with a view along the touchline. When the winger sprints, check who moves out of the middle to cover the run. Finally, freeze the frame as the striker shoots. What angle was available and who was still between the ball and the goal?',
     'One replay gives you a question about the laws, one about tactics and one about chance quality. Pick a series below to investigate.']
  ],
  clubs: [
    ['A camisa pesou mesmo?',
     'Um time virou três mata-matas em casa. Na quarta decisão, o narrador diz que o rival sentiu o peso da camisa. Antes de repetir a frase, o que você procuraria nas súmulas?',
     'Como investigar essa história',
     'Primeiro, procure também as eliminações. Três viradas em quatro oportunidades contam uma história bem diferente de três em vinte. Compare jogos em que o clube precisava descontar a mesma diferença e veja quantos minutos tinha pela frente.',
     'Depois, volte às imagens. Houve troca de ponta, expulsão ou mudança na saída de bola? A tradição ajuda a explicar a expectativa da torcida. Para explicar cada virada, ainda falta olhar o que mudou em campo.'],
    ['Did the shirt win the tie?',
     'A club has come back to win three knockout ties at home. A commentator credits the fear its badge inspires. Before repeating that story, what would you look for in the match reports?',
     'How to test the story',
     'Include the defeats. Three comebacks in four attempts tell a different story from three in twenty. Find ties with the same deficit and check how much time the side had to recover.',
     'Now watch the footage. Was a winger replaced, a player sent off or the build-up reorganised? History can explain the crowd’s expectations. Explaining each comeback takes a closer look at the match.']
  ],
  competitions: [
    ['Quem fica com a última vaga?',
     'No nosso torneio de bairro, dois times terminam com sete pontos. O Azul marcou seis gols e levou quatro. O Verde marcou cinco e levou dois. O Azul ganhou o confronto direto. O regulamento manda comparar primeiro o saldo e depois o confronto. Quem passa?',
     'Monte a tabela antes de decidir',
     'O saldo do Azul é +2 e o do Verde é +3. O Verde avança. A vitória do Azul no duelo entre os dois só entraria na conta se o saldo estivesse empatado.',
     'Agora imagine que o Azul tivesse feito mais um gol na partida que já venceu. Com o saldo em +3 para ambos, a vaga mudaria de dono. Ao acompanhar um campeonato real, confira a ordem dos critérios para aquela fase.'],
    ['Who takes the last place?',
     'In a local tournament two sides finish on seven points. Blue scored six and conceded four. Green scored five and conceded two. Blue won their head-to-head match. Our rules put goal difference first and head-to-head second. Who advances?',
     'Build the table first',
     'Blue have a goal difference of +2 and Green have +3. Green advance. The head-to-head win would matter only if goal difference were level.',
     'Now give Blue one more goal in a game they already won. Both teams would be on +3 and Blue would take the spot. For a real competition, check which criteria apply to the stage you are watching.']
  ],
  tactics: [
    ['O melhor movimento foi de quem não tocou na bola?',
     'O lateral recebe perto da linha. O ponta corre nas costas da defesa, o marcador acompanha e a bola vai rasteira para o meia. Volte cinco segundos. O passe por dentro já estava livre?',
     'O que observar no segundo replay',
     'Esqueça a bola por um instante. Marque a posição do defensor em relação à faixa do gramado. Agora acompanhe apenas os dois primeiros passos dele. Se o corredor apareceu quando ele acompanhou o ponta, a corrida pode ter aberto o passe.',
     'Procure uma jogada parecida em que o marcador ficou. Se o meia ainda recebeu livre, veja se outro defensor foi atraído antes. Isso ajuda a separar o movimento decisivo daquele que só chamou a atenção.'],
    ['Did the best run go unrewarded?',
     'The full-back receives near the line. The winger runs in behind, a defender follows and the ball goes inside to a midfielder. Rewind five seconds. Was that lane already open?',
     'What to watch on the second replay',
     'Ignore the ball for a moment. Place the defender against a stripe in the grass. Watch just the first two steps. If the gap appeared as the defender tracked the winger, that run may have opened the pass.',
     'Find a similar move where the defender held position. If the midfielder was still free, check whether another defender was drawn away earlier. This helps identify which run made the difference.']
  ],
  numbers: [
    ['Nove chutes contra dois. Quem criou mais?',
     'Imagine nove finalizações do Azul, cada uma com 0,05 de xG, e duas do Verde, com 0,30 cada. Antes de somar, em qual time você apostaria que teve as melhores chances?',
     'Faça a conta e confira a leitura',
     'O Azul somou 9 × 0,05 = 0,45 de xG. O Verde chegou a 2 × 0,30 = 0,60. Neste exemplo, o Verde criou mais perigo pela estimativa do modelo, mesmo chutando sete vezes a menos.',
     'Se o Azul venceu por 1 a 0, a conta continua igual. Cada valor descreve a chance antes do desfecho. Para descobrir por que o Verde chegou tão bem, reveja os passes imediatamente anteriores aos dois chutes.'],
    ['Nine shots against two. Who created more?',
     'Imagine Blue take nine shots worth 0.05 xG each. Green take only two shots worth 0.30 each. Before adding them up, which side would you say had the better chances?',
     'Check the totals and what they mean',
     'Blue had 9 × 0.05 = 0.45 xG. Green had 2 × 0.30 = 0.60. In this example the model gives Green the higher total despite taking seven fewer shots.',
     'If Blue won 1–0, the calculation still holds. Each value describes a chance before its outcome. To find out why Green got such good looks, watch the passes just before their two shots.']
  ],
  laws: [
    ['E se a bola já estiver fora pelo chão?',
     'A bola rola junto à lateral. O ponto em que ela toca o gramado passou da borda externa da linha, mas, olhando de cima, uma parte da bola ainda cobre a faixa branca. O jogo segue?',
     'Confira o lance pela Regra 9',
     'Segue, se não houve outra interrupção. A bola inteira precisa ultrapassar a linha. O pedacinho que ainda cobre a faixa é suficiente para mantê-la em jogo, inclusive quando ela está no ar.',
     'Faça o teste com uma fita sobre a mesa e uma laranja. Desloque a fruta até a base sair da fita. Olhe de cima e depois de lado. Dá para entender por que a câmera em diagonal pode enganar.'],
    ['What if the base of the ball is already out?',
     'The point where the ball touches the grass is beyond the outer edge of the touchline. From above, part of the ball still overlaps the white stripe. Does play continue?',
     'Use Law 9 to check the decision',
     'Yes, assuming there has been no other stoppage. The entire ball must cross the line. A small overlap keeps it in play, even in the air.',
     'Try it with a strip of tape on a table and an orange. Roll the fruit until its base clears the tape. Look straight down and then from the side. That change of angle helps explain why a diagonal camera can mislead.']
  ]
};

export function withSeriesLesson(page, route) {
  const match = /^futebolando\/(en\/)?series\/(?:([a-z-]+)\/)?index\.html$/.exec(route);
  if (!match) return page;
  const en = Boolean(match[1]);
  const key = ['regras-do-jogo', 'laws-of-the-game'].includes(match[2]) ? 'laws' : match[2] || 'overview';
  if (!Object.hasOwn(exercises,key)) return page;
  const [heading, question, reveal, answer, replay] = exercises[key][en ? 1 : 0];
  const read = en ? 'Read next' : 'Continue a leitura';
  const ref = key === 'laws' ? '<p><a href="https://www.theifab.com/laws/latest/the-ball-in-and-out-of-play/" rel="noopener noreferrer">IFAB · '+(en?'Law':'Regra')+' 9.1</a></p>' : '';
  const lesson = `<section class="match-study" aria-labelledby="lance"><p class="eyebrow">${en?'Try a match scenario':'Imagine o lance'}</p><h2 id="lance">${heading}</h2><p>${question}</p><details><summary>${reveal}</summary><p>${answer}</p><p>${replay}</p>${ref}</details></section>`;
  const marker = key === 'overview' ? '<div class="series-catalog">' : '<ol class="series-episodes">';
  if (!page.includes(marker)) throw Error('Unknown series layout at '+route);
  if (key === 'overview') {
    page = page.replace(/<p class="muted">(\d+)\/\d+ (?:artigos disponíveis|articles available)<\/p>/g,
      (_,n)=>'<p class="muted">'+n+' '+(en?(n==='1'?'article':'articles'):(n==='1'?'artigo':'artigos'))+'</p>');
  } else {
    // The public reading list contains only episodes a visitor can open now.
    page = page.replace(/<ol class="series-episodes">([\s\S]*?)<\/ol>/, (_,body) => {
      const published = [...body.matchAll(/<li>[\s\S]*?<\/li>/g)].map(m=>m[0]).filter(li=>li.includes('href='));
      if (!published.length) throw Error('Missing published episode: '+route);
      return marker+published.join('')+'</ol>';
    });
  }
  return page.replace('</head>','<link rel="stylesheet" href="/match-study.css"></head>')
    .replace(marker,lesson+'<h2 class="study-next">'+read+'</h2>'+marker);
}
