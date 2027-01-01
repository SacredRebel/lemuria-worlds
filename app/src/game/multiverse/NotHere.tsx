// The page of a world whose models this build does not hold.
import {Link} from 'react-router-dom';
import {HOME} from './worlds';
export default function NotHere(){return <main className="game-page lost" role="alert" data-page="not-built"><p className="lm-title">This world is still being prepared</p><p>Its land is not part of this version of Lemuria Worlds.</p><Link className="lm-button" data-main="" to={HOME}>To Living Earth</Link></main>}
