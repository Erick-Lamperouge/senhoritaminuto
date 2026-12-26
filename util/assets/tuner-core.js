'use strict';
// The only audio data consumed by the tuner is a short, reusable waveform buffer.
const MinutoTuning=(()=>{
  const letters=['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B'];
  const solfege=['Dó','Dó♯','Ré','Ré♯','Mi','Fá','Fá♯','Sol','Sol♯','Lá','Lá♯','Si'];
  const label=(m,en=false)=>(en?letters:solfege)[m%12];
  const code=m=>letters[m%12]+(Math.floor(m/12)-1);
  const hz=(m,a4=440)=>a4*Math.pow(2,(m-69)/12);
  const midi=(frequency,a4=440)=>69+12*Math.log2(frequency/a4);
  const standard=['6 cordas · Padrão','6 strings · Standard','E2 A2 D3 G3 B3 E4'];
  const dropD=['Drop D','Drop D','D2 A2 D3 G3 B3 E4'];
  const half=['Meio tom abaixo','Half step down','D#2 G#2 C#3 F#3 A#3 D#4'];
  const seven=['7 cordas · Si','7 strings · Low B','B1 E2 A2 D3 G3 B3 E4'];
  // In bridge order, from the highest string number towards string 1.
  // Slash means one course with two physical strings, including octave pairs.
  const library={
    violao:[standard,dropD,half,['DADGAD','DADGAD','D2 A2 D3 G3 A3 D4'],
      ['Sol aberto','Open G','D2 G2 D3 G3 B3 D4'],['Ré aberto','Open D','D2 A2 D3 F#3 A3 D4'],
      ['7 cordas · Dó','7 strings · Low C','C2 E2 A2 D3 G3 B3 E4'],seven,
      ['12 cordas','12 strings','E2/E3 A2/A3 D3/D4 G3/G4 B3/B3 E4/E4']],
    guitarra:[standard,dropD,half,['Drop C','Drop C','C2 G2 C3 F3 A3 D4'],seven],
    baixo:[['4 cordas','4 strings','E1 A1 D2 G2'],['5 cordas · Si','5 strings · Low B','B0 E1 A1 D2 G2'],
      ['6 cordas','6 strings','B0 E1 A1 D2 G2 C3'],['Drop D','Drop D','D1 A1 D2 G2']],
    ukulele:[['Sol agudo','High G','G4 C4 E4 A4'],['Sol grave','Low G','G3 C4 E4 A4'],
      ['Barítono','Baritone','D3 G3 B3 E4']],
    cavaquinho:[['Brasileira · Ré','Brazilian · D','D4 G4 B4 D5'],['Alternativa · Mi','Alternative · E','D4 G4 B4 E5']],
    viola:[['Cebolão em Ré','Cebolão in D','A2/A3 D3/D4 F#3/F#4 A3/A3 D4/D4'],
      ['Cebolão em Mi','Cebolão in E','B2/B3 E3/E4 G#3/G#4 B3/B3 E4/E4']],
    bandolim:[['4 pares','4 pairs','G3/G3 D4/D4 A4/A4 E5/E5']],
    violino:[['Padrão','Standard','G3 D4 A4 E5']],
    arco:[['Padrão','Standard','C3 G3 D4 A4']],
    cello:[['Padrão','Standard','C2 G2 D3 A3']],
    acustico:[['Padrão','Standard','E1 A1 D2 G2']],
    banjo:[['5 cordas · Sol aberto','5 strings · Open G','G4 D3 G3 B3 D4']],
    livre:[['Todas as notas','All notes','']]
  };
  function targets(name,index){
    const source=library[name][index][2];
    if(!source)return [];
    const courses=source.split(' ');
    return courses.flatMap((pair,i)=>{
      const pitches=pair.split('/');
      return [...new Set(pitches)].map((s,j)=>{
        const note=letters.indexOf(s.slice(0,-1).replace('#','♯'));
        return {m:note+12*(Number(s.at(-1))+1),number:courses.length-i,
          pair:pitches.length===2,side:pitches[0]===pitches[1]?0:(pitches.length===2?j+1:0)};
      });
    });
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
  return {library,targets,label,code,hz,midi,match,detector};
})();
