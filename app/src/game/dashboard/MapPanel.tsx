// The Black Mountain map, live, inside the game screen. The world sleeps while it is open (WorldPortal).
import {useState} from 'react';
import {ExternalLink} from 'lucide-react';
import {Link,useLocation} from 'react-router-dom';
import {useHumanAvatar} from '../../avatar-pack/HumanAvatarContext';
import {cardForMap,useChosenCharacter} from '../../avatar-pack/chosen-character';
import {characterEntryHash} from '../../plugs/character-entry';
import {outerGame} from '../outer-game';
import {bmrMapUrl} from './HomeCards';

/** Only the map's own three parameters travel on, each matched to its pattern; anything else in the address stays here. */
export function mapAddress(search:string,hash=''){
 const asked=new URLSearchParams(search),url=new URL(bmrMapUrl);
 for(const [key,ok] of [['building',/^[A-Za-z0-9_-]{1,64}$/],['scenario',/^[a-z0-9]{1,16}$/],['enter',/^1$/]] as const){const v=asked.get(key);if(v&&ok.test(v))url.searchParams.set(key,v)}
 return url.href+hash;
}

export function MapPanel(){
 const {search}=useLocation(),{card}=useChosenCharacter(),{model}=useHumanAvatar(),[loaded,setLoaded]=useState(false);
 // Settled when the panel opens, so a late account answer never reloads a map someone is already flying over.
 const [src]=useState(()=>mapAddress(search,characterEntryHash(cardForMap(card,model))));
 return <div className="game-map">
  <p className="game-map-note"><span>Black Mountain Ranch. Proposal, not surveyed, acquired or entitled. The buildings are concepts.</span><Link to="/portal/land">About the land</Link><Link to="/worlds/black-mountain">Phases and buildings</Link><a href={src} target="_blank" rel="noopener noreferrer">New tab<ExternalLink size={16} aria-label="opens outside the game"/></a></p>
  {outerGame()?null:<iframe title="Black Mountain map" src={src} allow="fullscreen; gamepad; xr-spatial-tracking" referrerPolicy="strict-origin-when-cross-origin" onLoad={()=>setLoaded(true)}/>}
  {!loaded&&<p className="game-map-wait" role="status">Opening the map… If it stays empty, open it in a new tab.</p>}
 </div>;
}
