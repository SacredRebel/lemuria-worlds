// Educational simulations only. No verified XP, funds, physical completion or network state.
export type Position={x:number;z:number};
export type Choice={label:string;feedback:string;correct:boolean};
export type Round={prompt:string;choices:Choice[]};
export type Activity={id:string;portalId:string;title:string;theme:string;missionId:string;missionTitle:string;rounds:Round[]};
const q=(prompt:string,choices:[string,string,boolean][]):Round=>({prompt,choices:choices.map(([label,feedback,correct])=>({label,feedback,correct}))});
export const activities:Activity[]=[
 {id:'garden',portalId:'living-gardens',title:'Restore the living garden',theme:'Soil and food',missionId:'soil-01',missionTitle:'Document a soil baseline',rounds:[
 q('The garden plot is bare. What should you do first?',[['Document the existing soil and conditions','A baseline lets us compare later observations.',true],['Plant immediately without checking conditions','Observe first; plant selection depends on the actual site.',false],['Remove all existing vegetation','Avoid disturbing habitat without a plan and permission.',false]]),
 q('The baseline is recorded. Select a responsible design approach.',[['Choose one crop everywhere','Diverse site-appropriate planting is a better learning scenario.',false],['Plan diverse, site-appropriate planting and soil cover','A reviewed plan can support living soil and reduce exposure.',true],['Use an unapproved chemical treatment','Only approved and appropriate methods should be considered.',false]]),
 q('How do we know the real garden is improving?',[['Mark it built because the virtual plants grew','A virtual change cannot prove physical progress.',false],['Compare repeat observations with the baseline','Document outcomes and obtain independent review.',true],['Assume all plants survived','Survival must be observed, not assumed.',false]])]},
 {id:'water',portalId:'water-temple',title:'Protect the watershed',theme:'Water stewardship',missionId:'water-01',missionTitle:'Observe your watershed',rounds:[
 q('Choose the first observation point.',[['A permitted public viewpoint','Observe safely without trespassing.',true],['A restricted intake','Do not enter restricted infrastructure.',false],['The middle of a flooded channel','Avoid hazardous water and flood conditions.',false]]),
 q('What information should you record?',[['Only the color of the water','One observation is not enough to characterize a watershed.',false],['Visible flow, vegetation, litter and date','Multiple observations help describe the baseline without claiming water quality.',true],['A guessed water-quality score','Do not invent measurements.',false]]),
 q('You find a possible problem. What is the next step?',[['Document it and contact the appropriate steward','A qualified steward can determine appropriate action.',true],['Alter the channel yourself','Physical changes need permission and qualified review.',false],['Announce that the watershed is restored','Observations alone do not establish restoration.',false]])]},
 {id:'wisdom',portalId:'wisdom-temple',title:'Unlock the House of Wisdom',theme:'Learning and knowledge',missionId:'education-03',missionTitle:'Translate an approved learning resource',rounds:[
 q('Choose a resource to translate.',[['A resource with compatible license or permission','Respect the rights holder and intended audience.',true],['Any private course','Private resources require authorization.',false],['An unverified rumor','Use a credible approved learning resource.',false]]),
 q('A term has multiple translations. What next?',[['Invent a new meaning','Preserve meaning and resolve uncertainty.',false],['Check the context and ask a qualified reviewer','Context and review improve fidelity.',true],['Delete the sentence','Do not silently remove meaning.',false]]),
 q('Before sharing the finished translation, what is needed?',[['A public claim that it is certified','Certification cannot be inferred.',false],['Reviewer consent, attribution and appropriate permission','Review and attribution protect the author and learners.',true],['No further checks','Review is part of the actual contribution.',false]])]},
 {id:'community',portalId:'community-circle',title:'Organize the regeneration circle',theme:'Community cooperation',missionId:'community-04',missionTitle:'Support a community garden',rounds:[
 q('A community garden needs help. What comes first?',[['Arrive without notice','The steward should confirm access and work.',false],['Ask the steward for permission and an agreed task','Consent and a defined task come first.',true],['Promise rewards to everyone','Do not promise unapproved rewards.',false]]),
 q('Your team has different skills. How do you organize?',[['Assign everyone the same job','Match tasks to ability, safety and consent.',false],['Agree roles, safe tasks and available resources','Clear roles support coordinated contribution.',true],['Share private contact details publicly','Respect participant privacy.',false]]),
 q('The work is done. How do you establish impact?',[['Submit consented evidence and request review','Real results require evidence and independent verification.',true],['Award ourselves official XP','The simulation cannot award verified XP.',false],['Claim the entire project is complete','Only verified scope can be marked complete.',false]])]}
];
export type PlayState={round:number;feedback:string;attempts:number;complete:boolean};
export const startActivity=():PlayState=>({round:0,feedback:'',attempts:0,complete:false});
export function chooseActivity(a:Activity,s:PlayState,index:number):PlayState{
 if(s.complete||!Number.isInteger(index)||!a.rounds[s.round]?.choices[index])return s;
 const c=a.rounds[s.round].choices[index];return{round:c.correct?s.round+1:s.round,attempts:s.attempts+1,feedback:c.feedback,complete:c.correct&&s.round+1===a.rounds.length};
}
export function activityAt(portalId:string){return activities.find(a=>a.portalId===portalId)}
export function canPlay(position:Position,target:Position){return Math.hypot(position.x-target.x,position.z-target.z)<1.35}
export function activityPrompt(a:Activity){return 'Lemuria Life regenerative learning activity. '+a.title+'. Create an editable 3D interaction station in warm sandstone, emerald and turquoise. Natural human scale, clean accessibility and mobile controls. Three learning actions: '+a.rounds.map(r=>r.prompt).join(' / ')+'. Use original assets, no real site data or personal faces. Export self-contained GLB. Simulation only; no verified XP, financial rewards or physical completion.'}
