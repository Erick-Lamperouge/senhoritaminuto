import { makeHat } from './holiday-art.js';

// Brazilian celebrations, even when the interface is in English.
// Single-day celebrations take priority if March 8 falls during Carnival.
const fixed = new Map([
  [101,'ano'], [308,'mulher'], [501,'trabalho'], [612,'namorados'],
  [623,'junina'], [624,'junina'], [713,'rock'], [720,'amigo'], [907,'brasil'],
  [1012,'criancas'], [1015,'professores'], [1031,'bruxas'], [1120,'consciencia'],
  [1225,'natal'], [1231,'virada'],
]);

// Gregorian computus (Meeus/Jones/Butcher). UTC here only numbers civil
// days, so a daylight saving change cannot move a celebration by a day.
function easter(year) {
  const div = Math.floor;
  const a = year % 19, b = div(year / 100), c = year % 100;
  const f = div((b + 8) / 25), g = div((b - f + 1) / 3);
  const h = (19*a + b - div(b/4) - g + 15) % 30;
  const l = (32 + 2*(b%4) + 2*div(c/4) - h - c%4) % 7;
  const m = div((a + 11*h + 22*l) / 451);
  const n = h + l - 7*m + 114;
  return Date.UTC(year, div(n/31) - 1, n%31 + 1);
}

export function celebrationFor(date) {
  const year = date.getFullYear(), month = date.getMonth()+1, day = date.getDate();
  const special = fixed.get(month*100 + day);
  if (special) return special;
  if (date.getDay() === 0 && day >= 8 && day <= 14) {
    if (month === 5) return 'maes';
    if (month === 8) return 'pais';
  }
  if (month >= 2 && month <= 4) {
    const untilEaster = (easter(year) - Date.UTC(year, month-1, day)) / 86400000;
    if (untilEaster === 0) return 'pascoa';
    if (untilEaster >= 47 && untilEaster <= 50) return 'carnaval';
  }
  return null;
}

// The first entry describes the art for screen readers. The next three are
// the greeting and the two replies, in the same order on both clocks.
export const celebrations = {
  natal: {
    pt: ['Natal, com gorro vermelho e pompom',
      'Feliz Natal! Gostou do meu gorro?',
      'Pisquei por um segundo e sumiu a rabanada.',
      'Hoje eu queria embrulhar um tempinho pra você.'],
    en: ['Christmas, in a red Santa hat with a pom-pom',
      'Merry Christmas! Like my hat?',
      'I blinked and the last slice of French toast vanished.',
      'Wish I could wrap up a little time for you.'],
  },
  carnaval: {
    pt: ['Carnaval, com sombrinha de frevo',
      'Abre alas pro Bloco do Minutinho!',
      'Segura minha sombrinha que eu vou fazer o passo!',
      'Era só um frevinho. Fui parar em Olinda!'],
    en: ['Carnival, with a colorful frevo umbrella',
      'Make way for the One-Minute Parade!',
      'Hold my umbrella. Time for a frevo step!',
      'One little dance and I ended up in Olinda!'],
  },
  pascoa: {
    pt: ['Páscoa, com orelhas de coelho',
      'Feliz Páscoa! Reparou nas orelhas?',
      'Escondi um ovo tão bem que agora preciso de uma pista.',
      'Coelho atrasado? Juro que o alarme tocou!'],
    en: ['Easter, with bunny ears',
      'Happy Easter! Notice the ears?',
      'I hid an egg so well that now I need a clue.',
      'The bunny’s late? I swear the alarm went off!'],
  },
  ano: {
    pt: ['Ano Novo, com coroa de estrelas',
      'Feliz Ano Novo! Estreei minha coroa.',
      'Já escolheu o que fazer com o primeiro dia do ano?',
      'Meu plano pro ano é aprender a contar ondas. Já pulei sete!'],
    en: ['New Year’s Day, with a crown of stars',
      'Happy New Year! I’m trying out my new crown.',
      'What will you do with the first day of the year?',
      'I’m learning to count waves. Already jumped over seven!'],
  },
  mulher: {
    pt: ['Dia da Mulher, com flores violetas',
      'Feliz Dia da Mulher! Hoje meu laço virou um jardim.',
      'Se eu pudesse voltar no tempo, ia conversar com Ada Lovelace.',
      'Qual mulher te fez pensar “eu também consigo”?'],
    en: ['International Women’s Day, with violet flowers',
      'Happy Women’s Day! My bow turned into a garden.',
      'If I could go back in time, I’d have a chat with Ada Lovelace.',
      'Which woman made you think “I can do that too”?'],
  },
  trabalho: {
    pt: ['Dia do Trabalho, com capacete amarelo',
      'Dia do Trabalho! Hoje eu bato o ponto ou o ponteiro?',
      'Meu capacete ficou bom? Medi a cabeça em pixels.',
      'Vou aproveitar a folga pra dar descanso aos segundos.'],
    en: ['Workers’ Day, in a yellow hard hat',
      'Happy Workers’ Day! Should I clock in or clock out?',
      'Does my hard hat fit? I measured my head in pixels.',
      'I’m giving the seconds a day off, too.'],
  },
  maes: {
    pt: ['Dia das Mães, com uma tiara de margaridas',
      'Hoje trouxe flores pra quem cuida da gente. Feliz Dia das Mães!',
      '“Na volta a gente compra.” Ainda tô esperando a volta!',
      'Tem abraço de mãe que merecia um botão de pausa.'],
    en: ['Mother’s Day, with a daisy headband',
      'Flowers for the people who care for us. Happy Mother’s Day!',
      '“We’ll buy it on the way back.” I’m still waiting!',
      'Some hugs from Mom deserve a pause button.'],
  },
  namorados: {
    pt: ['Dia dos Namorados, com anteninhas de coração',
      'Feliz Dia dos Namorados! Meu relógio tá fazendo tum-tum.',
      'Marquei um encontro com o Segundo. Ele passa tão rápido!',
      'Tem conversa que começa de noite e termina com um bom-dia.'],
    en: ['Brazilian Valentine’s Day, with heart antennae',
      'Happy Valentine’s Day! My clock just skipped a beat.',
      'I had a date with a Second. It went by so fast!',
      'Some late-night chats end with a good morning.'],
  },
  junina: {
    pt: ['São João, com chapéu de palha',
      'Viva São João! Olha o meu chapéu de palha!',
      'Olha a chuva! É mentira! Agora me ensina esse passo?',
      'Botei um minuto pra esquentar a pamonha. Quer um pedaço?'],
    en: ['São João, in a straw hat',
      'Happy São João! Check out my straw hat!',
      'Here comes the rain! Just kidding! Ready for the next dance step?',
      'One minute to warm up the sweet corn cake. Want some?'],
  },
  rock: {
    pt: ['Dia do Rock, com fones de ouvido',
      'Dia do Rock! Um, dois, três, quatro!',
      'Montei uma banda. O metrônomo é o baterista.',
      'Se eu balançar mais a cabeça, o fone vai parar na plateia!'],
    en: ['Rock Day, wearing headphones',
      'It’s Rock Day! One, two, three, four!',
      'I started a band. The metronome plays drums.',
      'One more headbang and my headphones will land in the crowd!'],
  },
  amigo: {
    pt: ['Dia do Amigo, com dois passarinhos',
      'Feliz Dia do Amigo! Trouxe dois pra te conhecer.',
      'Amigo é quem ouve teu áudio de oito minutos na velocidade normal.',
      'Quem vai rir se você mandar um “lembra daquele dia?”'],
    en: ['Friendship Day, with two little birds',
      'Happy Friendship Day! I brought two friends to meet you.',
      'A friend plays your eight-minute voice note at normal speed.',
      'Who would laugh if you texted “remember that day?”'],
  },
  pais: {
    pt: ['Dia dos Pais, com boné azul',
      'Feliz Dia dos Pais! Hoje peguei o boné emprestado.',
      'É pavê ou pra contar os minutos? Tentei uma piada de pai.',
      'Meu pai diz que chega em cinco minutos. Trouxe o cronômetro!'],
    en: ['Father’s Day, wearing a blue cap',
      'Happy Father’s Day! I borrowed Dad’s cap.',
      'What does a clock do when it’s hungry? It goes back four seconds!',
      'Dad said he’d be here in five minutes. I brought a stopwatch!'],
  },
  brasil: {
    pt: ['Sete de Setembro, com laço verde e amarelo',
      'É Sete de Setembro! Vesti meu laço verde e amarelo.',
      'Daqui eu ouço a banda. Será que aceitam um tic-tac?',
      'Qual cantinho do Brasil você queria conhecer hoje?'],
    en: ['Brazilian Independence Day, with a green and yellow bow',
      'It’s Brazil’s Independence Day! I put on my green and yellow bow.',
      'I can hear the marching band. Do they need a tick-tock?',
      'What part of Brazil would you love to see today?'],
  },
  criancas: {
    pt: ['Dia das Crianças, com boné de hélice',
      'Feliz Dia das Crianças! Será que esse boné voa?',
      'Um, dois, três… Já pode sair do esconderijo?',
      'A última pessoa que piscar escolhe a próxima brincadeira!'],
    en: ['Children’s Day, in a propeller cap',
      'Happy Children’s Day! Think this cap can fly?',
      'One, two, three… Can I come out of hiding yet?',
      'Last one to blink picks the next game!'],
  },
  professores: {
    pt: ['Dia dos Professores, com capelo e borla dourada',
      'Feliz Dia dos Professores! Trouxe uma pergunta.',
      'Se a aula voou, a gente estudou física ou gostou da aula?',
      'Quem foi que te ensinou a olhar as horas?'],
    en: ['Teachers’ Day, in a graduation cap with a gold tassel',
      'Happy Teachers’ Day! I brought a question.',
      'If class flew by, was it a physics lesson or just a great class?',
      'Who taught you how to tell time?'],
  },
  bruxas: {
    pt: ['Dia das Bruxas, com chapéu roxo de bruxa',
      'Doces ou travessuras? Aceito chocolate em pixels.',
      'Bu! Deu medo ou eu tento de novo?',
      'Minha vassoura estacionou em outro portal. Vou voltar a pé.'],
    en: ['Halloween, in a purple witch hat',
      'Trick or treat? Pixel chocolate is fine by me.',
      'Boo! Did I scare you or should I try again?',
      'My broom parked in another portal. I’ll have to walk home.'],
  },
  consciencia: {
    pt: ['Dia da Consciência Negra, com um livro aberto',
      'Hoje é Dia da Consciência Negra. Vamos ler uma história?',
      'Na minha estante tem Carolina Maria de Jesus. E na sua?',
      'Qual livro de um autor negro você indicaria pra mim?'],
    en: ['Black Consciousness Day, wearing an open book',
      'It’s Black Consciousness Day in Brazil. Shall we read a story?',
      'Carolina Maria de Jesus is on my bookshelf. Who’s on yours?',
      'Which book by a Black author would you recommend to me?'],
  },
  virada: {
    pt: ['Réveillon, com relógio dourado',
      'Último dia do ano! Quem vai puxar a contagem?',
      'Treinei o ano inteiro pra contar de dez até zero.',
      'Se desse pra rever um minuto deste ano, qual você escolheria?'],
    en: ['New Year’s Eve, wearing a golden clock',
      'Last day of the year! Who’s leading the countdown?',
      'I spent all year practicing counting down from ten.',
      'If you could replay one minute of this year, which would it be?'],
  },
};

// Both sprites have the same local coordinate system inside the bow's parent.
// Only the active hat enters the SVG. It shares the body's scale and movement.
export function watchCelebrations(button, onChange) {
  const bow = button.querySelector('.bow-piece, .sprout');
  const host = bow.parentNode;
  let hat, timer, key, current;
  function sync() {
    clearTimeout(timer);
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth()+1, now.getDate()].join('-');
    const lang = document.documentElement.lang.startsWith('en') ? 'en' : 'pt';
    if (key !== day+lang) {
      const first = key === undefined;
      key = day+lang;
      const id = celebrationFor(now);
      const previous = current;
      const label = lang === 'pt' ? 'Conversar com a Senhorita Minuto' : 'Talk to Senhorita Minuto';
      hat?.remove();
      hat = null;
      if (id) {
        const [description, ...lines] = celebrations[id][lang];
        current = {id, day, lines};
        hat = makeHat(document, id);
        bow.setAttribute('display', 'none');
        host.append(hat);
        button.dataset.celebration = id;
        button.setAttribute('aria-label', label+' · '+description);
        button.title = description;
      } else {
        current = null;
        bow.removeAttribute('display');
        delete button.dataset.celebration;
        button.setAttribute('aria-label', label);
        button.removeAttribute('title');
      }
      if (first || previous || current) onChange(current);
    }
    if (!document.hidden) {
      const tomorrow = new Date(now);
      tomorrow.setHours(24, 0, 0, 0);
      timer = setTimeout(sync, Math.max(1, tomorrow-now));
    }
  }
  document.addEventListener('visibilitychange', sync);
  for (const name of ['focus','pageshow','sm:language-changed']) window.addEventListener(name, sync);
  window.addEventListener('pagehide', () => clearTimeout(timer));
  sync();
}
