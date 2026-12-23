import {CardLink} from '../../theme/kit';
import {CARDS,place,tabOf} from './places';
/** The other places of a tab, as cards, on the tab's first page. */
export function Shelf({of}:{of:string}){
 return <ul className="lm-cards" aria-label={place(of).label+' to open'}>{tabOf(of)!.pages.filter(id=>id!==of).map(id=>{const p=place(id);return <li key={id}><CardLink to={p.path} title={p.label} Icon={p.Icon} {...CARDS[id]}/></li>})}</ul>;
}
