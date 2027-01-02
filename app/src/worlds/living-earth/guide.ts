// Higher Self, the optional guide. Honest about what it is: the lines below were written with AI and are chosen by
// simple rules on this device. No live model is called and nothing the player does is sent anywhere.
import {current,nextStep,missionDone,MISSIONS,type Progress} from './missions';
import type {View} from './view';
export const GUIDE_LABEL='AI-written guidance';
export const GUIDE_NOTE='These lines were written with AI and are picked by simple rules on your device. This is not a live AI, and nothing you do is sent to one. It can be wrong; trust your own judgement.';
export type Topic='start'|'explore'|'learn'|'create';
export type GuideContext={learned:readonly string[];inside:string|null;/** What the community needs, when standing at one of its projects. */project?:string|null;near:'garden'|'sanctuary'|'channel'|null;progress:Progress;followed:string|null;steep:boolean;dryBeds:number;ripeBeds:number;pieces:number;view:View;touch:boolean};
export type Line={topic:Topic;text:string};

export const FIRST_STEPS=[
 {id:'move',text:'Walk a few steps',keys:'W A S D or arrows',touch:'Left stick',pad:'Left stick'},
 {id:'look',text:'Look around',keys:'Drag with the mouse',touch:'Drag the right side',pad:'Right stick'},
 {id:'sprint',text:'Run',keys:'Shift',touch:'Push the stick to its edge',pad:'Right trigger'},
 {id:'jump',text:'Jump',keys:'Space',touch:'Jump button',pad:'A / Cross'},
 {id:'interact',text:'Use something: a door sign, a bed, a marker',keys:'E',touch:'Use button',pad:'X / Square'},
] as const;
export type LessonId=typeof FIRST_STEPS[number]['id'];
export const nextLesson=(learned:readonly string[])=>FIRST_STEPS.find(s=>!learned.includes(s.id))??null;

/** One short line for this moment. The order is deliberate: safety and basics, then place, then the mission. */
export function guideLine(c:GuideContext):Line{
 const lesson=nextLesson(c.learned);
 if(lesson&&lesson.id!=='interact')return{topic:'start',text:lesson.text+'. Take your time; nothing here can go wrong.'};
 if(c.steep)return{topic:'explore',text:'This slope is steep. Walk across it rather than straight up, as a goat would.'};
 if(c.inside)return{topic:'learn',text:'You are in '+c.inside+'. Look for where the light comes in and which way the room faces.'};
 if(c.near==='garden'){
  if(c.ripeBeds)return{topic:'learn',text:'Something is ready to harvest. Harvesting saves seed and feeds the compost.'};
  if(c.dryBeds)return{topic:'learn',text:'Some beds are dry. Water them once, then mulch, and they will need you less.'};
  return{topic:'learn',text:'The beds look well. Rest at the bench to see tomorrow, or plant something new beside them.'};
 }
 if(c.project)return{topic:'learn',text:c.project};
 if(c.near==='sanctuary')return{topic:'create',text:c.pieces<3?'Start with one thing you would sit beside, then add a path to it.':c.pieces>25?'What could you take away and still love this place?':'Try leaving one quarter empty. Space is part of the design.'};
 if(c.near==='channel')return{topic:'learn',text:'You are at a drainage line. Look uphill: how much land sends its rain here?'};
 if(c.view==='free'||c.view==='cinematic')return{topic:'create',text:'Put something close at the edge of the frame, and the distance will feel larger.'};
 const m=current(c.progress,c.followed),s=nextStep(c.progress,m);
 if(m&&s)return{topic:'explore',text:m.title+': '+s.text.toLowerCase()+'. '+m.why};
 return{topic:'explore',text:'Every mission is done. The whole land is still here to wander.'};
}
/** A few ideas on request, from what the player has not tried yet. */
export function ideas(topic:Topic,p:Progress):string[]{
 const left=MISSIONS.filter(m=>!missionDone(p,m)),pick=(themes:string[])=>left.filter(m=>themes.includes(m.theme)).map(m=>m.title+': '+m.why);
 if(topic==='create')return[...pick(['Creativity']),'Build a place for one person to read, then one for six to eat.','Use only two kinds of piece and see how far they go.'].slice(0,3);
 if(topic==='learn')return[...pick(['Education','Ecology']),'Compare a mulched bed with a bare one over three days.'].slice(0,3);
 if(topic==='start')return['Follow the gold marker on the compass to your next step.','Open the menu, Journey, to choose a different mission.','Change the view to first person when you go indoors.'];
 return[...pick(['Architecture','Community']),'Pick a place on the map and walk there without the marker.'].slice(0,3);
}

/** The HUD can queue a tip behind an arrival, or replace it with a quest announcement.
 * Count only uninterrupted time on the visible line, never time spent in a menu. */
export function guideDelivery(text:string){
 let since:number|null=null;
 return (hud:boolean,visible:string|null,now:number)=>{
  if(!hud){since=null;return 'wait'}
  if(visible===text){
   since??=now;
   return now-since>=3000?'heard':'wait';
  }
  since=null;
  // The menu deduplicates queued lines. Retry if a transition discarded the queue.
  return visible?'wait':'say';
 };
}
