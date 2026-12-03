import {NavLink} from 'react-router-dom';
import {personalLinks,worldLinks} from '../shared/navigation';
export function SectionNav({kind}:{kind:'me'|'worlds'}){
 const items=kind==='me'?personalLinks:worldLinks;
 return <nav aria-label={kind==='me'?'Me sections':'World sections'} className="flex flex-wrap gap-1 rounded-xl border bg-card p-1">{items.map(i=><NavLink key={i.path} to={i.path} end className={({isActive})=>'inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring '+(isActive?'bg-primary text-primary-foreground':'text-muted-foreground hover:bg-accent hover:text-foreground')}>{i.label}</NavLink>)}</nav>
}