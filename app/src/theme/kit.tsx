// The parts of the kit that need more than a class: links that open a place, and one row of tabs. The look is kit.css.
import {ChevronRight,ExternalLink,type LucideIcon} from 'lucide-react';
import type {ReactNode} from 'react';
import {Link} from 'react-router-dom';
import './tokens.css';
import './kit.css';

/** One row of tabs. Left and right move the focus, as in any tab row. */
/** A list row: a place of ours, or an outside page marked with an arrow. */
export function Row({to,href,title,text,Icon}:{to?:string;href?:string;title:string;text?:string;Icon:LucideIcon}){
 const inside=<><Icon aria-hidden="true"/><span>{title}{text&&<small>{text}</small>}</span></>;
 return href?<a className="lm-row" href={href} target="_blank" rel="noopener noreferrer">{inside}<ExternalLink role="img" aria-label="opens outside Lemuria"/></a>
  :<Link className="lm-row" to={to!}>{inside}<ChevronRight aria-hidden="true"/></Link>;
}
/** A link that leaves Lemuria: a new tab, marked with an arrow. */
export function Away({href,className,children}:{href:string;className?:string;children:ReactNode}){
 return <a className={className} href={href} target="_blank" rel="noopener noreferrer">{children}<ExternalLink className="lm-away" role="img" aria-label="opens outside Lemuria"/></a>;
}
export function Progress({label,done,of}:{label:string;done:number;of:number}){
 return <div className="lm-progress" role="progressbar" aria-label={label} aria-valuenow={done} aria-valuemin={0} aria-valuemax={of}><span>{label} · {done} of {of}</span><i style={{'--done':(of?done/of*100:0)+'%'} as React.CSSProperties}/></div>;
}
