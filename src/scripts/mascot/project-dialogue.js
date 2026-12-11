import { MASCOT_TIMING, readingDuration } from './timing.js';
import { TimerGroup } from './timers.js';
import { createSpeechBubble } from './speech.js';
import { createScenePlayer, SCENE_TIMING } from './project-scenes.js';
import { bindProjectLifecycle, isVisibleInViewport, requestMinuteInteraction, setProjectSceneActive } from './interaction.js';

/** Project mascots share one dialogue lifecycle and separate finite pose timers. */
export function createProjectDialogue({root,character,speech,source,entries,poses={idle:0},ambient=[],initialDelay=650}) {
  if(!root||!character||!speech||!Array.isArray(entries)||entries.length<2)return null;
  const timers=new TimerGroup(),ambientTimers=new TimerGroup();
  const tx=(key,fallback)=>window.SM_I18N?.t?.(key,fallback)??fallback;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  root.dataset.motionPreference=motion.matches?'reduce':'full';
  const player=createScenePlayer(root,{poses});
  const bubble=createSpeechBubble(speech,{highlight:'Senhorita Minuto'});
  let next=1,greeted=false,busy=false,speaking=false,ambientIndex=0;
  const visible=()=>isVisibleInViewport(character,window);
  const minuteAvailable=()=>!['sleep','broken','portal','interaction'].includes(document.querySelector('#mascotTraveler')?.dataset.mode);
  function hide(){timers.clearAll();speaking=false;bubble.hide(true);player.reset();setProjectSceneActive(root,false);}
  function scheduleAmbient(delay=SCENE_TIMING.ambientMs){
    ambientTimers.clearAll();
    if(!ambient.length||document.hidden||motion.matches)return;
    ambientTimers.set(()=>{
      if(visible()&&!busy&&!speaking&&minuteAvailable()){player.play(ambient[ambientIndex%ambient.length]);ambientIndex++;}
      scheduleAmbient();
    },delay);
  }
  function speak(entry,initial=false){
    if(busy||!visible())return false;
    hide();ambientTimers.clearAll();
    setProjectSceneActive(root,true);
    window.dispatchEvent(new CustomEvent('sm:project-bubble-open',{detail:{source}}));
    const message=tx(entry.key,entry.text);
    const duration=readingDuration(message,{min:initial?MASCOT_TIMING.initialMinMs:MASCOT_TIMING.clickMinMs});
    speech.dataset.i18n=entry.key;speaking=true;bubble.show(message,duration);
    player.play(entry.pose??'idle');
    timers.set(()=>{
      speaking=false;
      if(entry.replyKey&&entry.reply&&visible()){
        timers.set(()=>{
          if(!visible()||busy){hide();return;}
          const reply=tx(entry.replyKey,entry.reply),replyDuration=readingDuration(reply);
          hide();
          requestMinuteInteraction({target:'#'+root.id,message:reply,duration:replyDuration,hold:replyDuration+900,mood:entry.mood??'happy'});
        },MASCOT_TIMING.speakerGapMs);
      }else{
        timers.set(()=>setProjectSceneActive(root,false),160);
      }
      scheduleAmbient();
    },duration);
    return true;
  }
  function greet(){if(!greeted&&!busy&&visible()&&speak(entries[0],true))greeted=true;}
  const observer=typeof IntersectionObserver==='function'?new IntersectionObserver(items=>{
    if(items.some(e=>e.isIntersecting)&&visible()){greet();if(!speaking&&!busy)scheduleAmbient(SCENE_TIMING.firstAmbientMs);}
    else if(!visible()){hide();ambientTimers.clearAll();}
  },{threshold:0.1}):null;
  observer?.observe(character);
  const lifecycle=bindProjectLifecycle({
    source,
    onMinuteSpeech:()=>{hide();scheduleAmbient();},
    onInteraction:detail=>{
      busy=detail.active===true;character.setAttribute('aria-disabled',String(busy));
      if(busy){hide();ambientTimers.clearAll();}
      else scheduleAmbient();
    },
    onLanguage:()=>{hide();ambientTimers.clearAll();greeted=false;timers.set(greet,350);scheduleAmbient();},
    onHidden:()=>{hide();ambientTimers.clearAll();},
    onVisible:()=>{greet();scheduleAmbient(SCENE_TIMING.firstAmbientMs);},
    onPageHide:()=>{hide();ambientTimers.clearAll();observer?.disconnect();},
    onRestore:()=>{busy=false;character.setAttribute('aria-disabled','false');observer?.observe(character);scheduleAmbient(SCENE_TIMING.firstAmbientMs);},
  });
  lifecycle.listen(character,'click',()=>{if(busy)return;if(speak(entries[next])){greeted=true;next=next===entries.length-1?1:next+1;}});
  lifecycle.listen(motion,'change',()=>{
    player.reset();ambientTimers.clearAll();
    if(!motion.matches)scheduleAmbient(SCENE_TIMING.firstAmbientMs);
    // Acknowledge the actual media-query change after timers are updated.
    root.dataset.motionPreference=motion.matches?'reduce':'full';
  });
  timers.set(greet,initialDelay);scheduleAmbient(SCENE_TIMING.firstAmbientMs);
  return {hide,dispose(){hide();ambientTimers.clearAll();observer?.disconnect();lifecycle.dispose();}};
}
