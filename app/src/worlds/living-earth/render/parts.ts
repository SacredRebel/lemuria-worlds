// Which parts of the picture are switched off, so a script can measure what each one costs (scripts/render-check.mjs --off).
// Read from the address once, and only where filming is allowed (localhost with ?film=1), so no published copy knows it.
import {filmingAllowed} from './allowed';
/** `land`: material maps on the ground. `walls`: maps on buildings. `rooms`: stored room light. `cast-land`, `cast-woods`, `cast-plants`: who throws shadows.
 * `near`, `mid`, `far`: that shadow picture is not redrawn. `soft`: one shadow tap. `ao`, `haze`, `bloom`, `smaa`, `finish`: finishing. `clouds`, `mirror`: skies and pond.
 * `mist`: morning mist. `steady-shine`: gloss kept from flickering. `gusts`: wind that crosses the trees. `open-eye`: wider exposure indoors.
 * `deep`: joints with depth. `shafts`: sunbeams indoors.
 * `grass`, `plants`, `woods`, `houses`, `life`, `ways` (bridges, walls, lanterns, garden), `land-draw`: things. */
export const PARTS=['land','walls','rooms','cast-land','cast-woods','cast-plants','near','mid','far','soft','ao','haze','bloom','smaa','finish','clouds','mirror','grass','plants','brush','floor','woods','houses','life','ways','plan','craft','order','deep','shafts','succession','swell','cloud-shade','mist','steady-shine','gusts','open-eye'] as const;
export type Part=typeof PARTS[number];
let list:ReadonlySet<string>|null=null;
export const off=(p:Part)=>(list??=typeof window!=='undefined'&&filmingAllowed(window.location)?new Set((new URLSearchParams(window.location.search).get('off')??'').split(',').filter(Boolean)):new Set<string>()).has(p);
