'use strict';
// The only audio data consumed by the tuner is a short, reusable waveform buffer.
const MinutoTuning=(()=>{
  const letters=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const solfege=['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'];
  const flatLetters=['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B'];
  const flatNames=['Dó','Ré♭','Ré','Mi♭','Mi','Fá','Sol♭','Sol','Lá♭','Lá','Si♭','Si'];
  const label=(m,en=false,flat=false)=>(flat?(en?flatLetters:flatNames):(en?letters:solfege))[m%12];
  const code=(m,flat=false)=>label(m,true,flat)+(Math.floor(m/12)-1);
  const hz=(m,a4=440)=>a4*Math.pow(2,(m-69)/12);
  const midi=(frequency,a4=440)=>69+12*Math.log2(frequency/a4);
  const standard=['Padrão · 6 cordas','Standard · 6 strings','E2 A2 D3 G3 B3 E4'];
  const dropD=['Drop D','Drop D','D2 A2 D3 G3 B3 E4'];
  const half=['Meio tom abaixo','Half step down','Eb2 Ab2 Db3 Gb3 Bb3 Eb4'];
  const seven=['7 cordas · Si','7 strings · Low B','B1 E2 A2 D3 G3 B3 E4'];
  // In bridge order, from the highest string number towards string 1.
  // Slash means one course with two physical strings, including octave pairs.
  const library={
    violao:[standard,dropD,half,['DADGAD','DADGAD','D2 A2 D3 G3 A3 D4'],
      ['Sol aberto','Open G','D2 G2 D3 G3 B3 D4'],['Ré aberto','Open D','D2 A2 D3 F#3 A3 D4'],
      ['7 cordas · Dó','7 strings · Low C','C2 E2 A2 D3 G3 B3 E4'],seven,
      ['Padrão · 12 cordas','Standard · 12 strings','E2/E3 A2/A3 D3/D4 G3/G4 B3/B3 E4/E4']],
    guitarra:[standard,dropD,half,['Drop C','Drop C','C2 G2 C3 F3 A3 D4'],seven],
    baixo:[['Padrão · 4 cordas','Standard · 4 strings','E1 A1 D2 G2'],['5 cordas · Si','5 strings · Low B','B0 E1 A1 D2 G2'],
      ['6 cordas','6 strings','B0 E1 A1 D2 G2 C3'],['Drop D','Drop D','D1 A1 D2 G2']],
    ukulele:[['Padrão · Sol agudo','Standard · High G','G4 C4 E4 A4'],['Sol grave','Low G','G3 C4 E4 A4'],
      ['Barítono','Baritone','D3 G3 B3 E4']],
    cavaquinho:[['Padrão · Ré','Standard · D','D4 G4 B4 D5'],['Alternativa · Mi','Alternative · E','D4 G4 B4 E5']],
    viola:[['Cebolão em Ré','Cebolão in D','A2/A3 D3/D4 F#3/F#4 A3/A3 D4/D4'],
      ['Cebolão em Mi','Cebolão in E','B2/B3 E3/E4 G#3/G#4 B3/B3 E4/E4']],
    bandolim:[['Padrão · 4 pares','Standard · 4 pairs','G3/G3 D4/D4 A4/A4 E5/E5']],
    violino:[['Padrão','Standard','G3 D4 A4 E5']],
    arco:[['Padrão','Standard','C3 G3 D4 A4']],
    cello:[['Padrão','Standard','C2 G2 D3 A3']],
    acustico:[['Padrão','Standard','E1 A1 D2 G2']],
    banjo:[['Padrão · Sol aberto','Standard · Open G','G4 D3 G3 B3 D4']],
    livre:[['Todas as notas','All notes','']]
  };
  // Read the catalog in its conventional last-to-first order, but use the
  // physical string number as the stable identity. Never split a double course.
  function targets(name,index){
    const source=library[name][index][2];
    if(!source)return [];
    return source.split(' ').reverse().flatMap((pair,i)=>{
      const pitches=pair.split('/');
      return [...new Set(pitches)].map((s,j)=>{
        const flat=s.includes('b');
        const note=(flat?flatLetters:letters).indexOf(s.slice(0,-1).replace('#','♯').replace('b','♭'));
        if(note<0)throw Error('Invalid pitch '+s);
        return {m:note+12*(Number(s.at(-1))+1),flat,number:i+1,
          pair:pitches.length===2,side:pitches.length===2&&pitches[0]!==pitches[1]?j+1:0};
      });
    });
  }
  // Sort courses only. The main string always precedes its octave partner.
  function ordered(strings,reverse){
    return reverse?[...strings].sort((a,b)=>b.number-a.number):strings;
  }
  function sequence(strings,reverse=false,en=false){
    return ordered(strings,reverse).filter(s=>s.side!==2).map(s=>label(s.m,en,s.flat)).join('–');
  }
  function match(frequency,strings,pinned,a4=440){
    const heard=midi(frequency,a4);
    let index=pinned;
    if(index===null&&strings.length){
      index=0;
      for(let i=1;i<strings.length;i++){
        if(Math.abs(heard-strings[i].m)<Math.abs(heard-strings[index].m))index=i;
      }
    }
    const m=index===null?Math.round(heard):strings[index].m;
    return {index,m,cents:100*(heard-m)};
  }

  // YIN difference function with a cumulative mean and a fractional period.
  // Downsample the most recent frame before the comparison loop. At 48 kHz,
  // each update uses about 350,000 differences, even on the low B of a bass.
  function detector(sampleRate){
    const stride=Math.max(1,Math.floor(sampleRate/11025));
    const rate=sampleRate/stride;
    const lo=Math.max(3,Math.floor(rate/1400)),hi=Math.ceil(rate/27);
    const window=2*hi, size=window+hi+4;
    const data=new Float32Array(size),diff=new Float64Array(hi+2);
    const frameSize=2**Math.ceil(Math.log2(size*stride));
    function measure(frame){
      if(frame.length<size*stride)return null;
      let power=0,mean=0,at=frame.length-size*stride;
      for(let i=0;i<size;i++){
        let value=0;
        for(let j=0;j<stride;j++)value+=frame[at++];
        value/=stride;data[i]=value;power+=value*value;mean+=value;
      }
      if(power/size-(mean/size)**2<.00000625)return null;
      let sum=0;
      for(let period=1;period<=hi+1;period++){
        let distance=0;
        for(let j=0;j<window;j++){
          const d=data[j]-data[j+period];
          distance+=d*d;
        }
        sum+=distance;
        diff[period]=sum?distance*period/sum:1;
      }
      let best=lo,first=0;
      for(let i=lo;i<=hi;i++){
        if(diff[i]<diff[best])best=i;
        if(!first&&diff[i]<.15&&diff[i]<=diff[i-1]&&diff[i]<diff[i+1])first=i;
      }
      const period=first||best;
      if(diff[period]>.24)return null;
      // Refine locally on the original samples. This avoids octave jumps caused by
      // rounding a short period to a whole sample on a high string.
      const refine=n=>{
        const from=frame.length-window*stride,center=n*stride;
        let low=Infinity,bestLag=center;
        const distance=lag=>{
          let sum=0;
          for(let j=from;j<frame.length;j+=stride){
            const delta=frame[j]-frame[j-lag];sum+=delta*delta;
          }
          return sum;
        };
        for(let lag=center-stride;lag<=center+stride;lag++){
          const d=distance(lag);
          if(d<low){bestLag=lag;low=d}
        }
        const left=distance(bestLag-1),right=distance(bestLag+1);
        const offset=(left-right)/(2*(left-2*low+right))||0;
        const residual=Math.max(0,low-.25*(left-right)*offset);
        return {lag:bestLag+Math.max(-.5,Math.min(.5,offset)),residual};
      };
      let choice=refine(period);
      // A loud second or third harmonic can hide a quiet fundamental.
      for(const multiple of [2,3]){
        const n=Math.round(multiple*choice.lag/stride);
        if(n>=hi||choice.residual<power*.02)break;
        const candidate=refine(n);
        if(candidate.residual<.2*choice.residual){choice=candidate;break}
      }
      const f=sampleRate/choice.lag;
      return Number.isFinite(f)&&f>=27&&f<=1400?f:null;
    }
    return {frameSize,measure};
  }
  return {library,targets,ordered,sequence,label,code,hz,midi,match,detector};
})();
