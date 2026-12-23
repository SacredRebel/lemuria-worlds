// What the building collections share: a short introduction under the panel's title, and the way on at the foot.
import type {ReactNode} from 'react';
import {ExternalLink} from 'lucide-react';
import {Link} from 'react-router-dom';
import {playgroundOrigin} from '../plugs/playground-auth';

export function Intro({where,title,note,children}:{/** The proposal and part of it this belongs to. */where:string;/** Only when it says more than the panel's title. */title?:string;note:string;children:ReactNode}){
 return <header className="mb-5 max-w-3xl space-y-2">
  {title&&<p className="font-serif text-xl leading-snug">{title}</p>}
  <p className="text-sm leading-relaxed text-[#e4dccb] md:text-base">{children}</p>
  <p className="text-sm leading-relaxed text-[#eacc88]">{where}. {note}</p>
 </header>;
}
/** Places next to this one. At the foot, because the menu above is the one row of tabs. */
export function Nearby({links,home,testid}:{links:[to:string,label:string][];/** Also the way back to Playground, when this build knows it. */home?:boolean;testid?:string}){
 return <nav aria-label="Nearby" className="lm-near" data-testid={testid}><h2>Nearby</h2><div>
  {links.map(([to,label])=><Link key={to} to={to}>{label}</Link>)}
  {home&&playgroundOrigin&&<a href={playgroundOrigin} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Back to Playground<ExternalLink className="lm-away" aria-hidden="true"/></a>}
 </div></nav>;
}
