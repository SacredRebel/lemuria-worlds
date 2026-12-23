export type Destination={path:string;label:string;detail:string;icon:'globe'|'user'|'leaf'|'worlds'|'projects'|'wallet'|'shield'|'settings'};
export function destinations(role:string|null,finance:boolean):Destination[]{
 const primary:Destination[]=[
 {path:'/',label:'Globe',detail:'Discover communities across Earth',icon:'globe'},
 {path:'/dashboard',label:'Dashboard',detail:'Identity, avatar and evolution',icon:'user'},
 {path:'/missions',label:'Missions',detail:'Contribute to the real world',icon:'leaf'},
 {path:'/play',label:'Play the game',detail:'Choose your character and enter Lemuria',icon:'worlds'},
 {path:'/world-builder',label:'Create & build',detail:'Design worlds and collaborate',icon:'projects'}];
 if(finance)primary.push({path:'/wallet',label:'Wallet',detail:'Test network only',icon:'wallet'});
 if(role==='steward'||role==='admin')primary.push({path:'/steward-review',label:'Steward',detail:'Review and manage contributions',icon:'shield'});
 primary.push({path:'/settings',label:'Settings',detail:'Make Playground yours',icon:'settings'});return primary;
}
export const personalLinks=[{path:'/account',label:'Profile'},{path:'/higher-self',label:'Higher Self'},{path:'/connect',label:'Connect'},{path:'/avatar',label:'Portrait'},{path:'/my-missions',label:'My missions'},{path:'/progress',label:'Evolution'}];
export const worldLinks=[{path:'/portal/world',label:'World Portal'},{path:'/worlds',label:'Seven Worlds'},{path:'/worlds/future-earth',label:'Future Earth'},{path:'/worlds/residences',label:'Founders Collection'},{path:'/spatial',label:'Spatial journey'},{path:'/portal/communities',label:'Communities'},{path:'/land-atlas',label:'Land atlas'},{path:'/portal/challenges',label:'Challenges'}];
