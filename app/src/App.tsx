// Lemuria Worlds — the Lemuria community's 3D worlds, opened from Playground's community card.
import {lazy, Suspense} from 'react';
import {BrowserRouter, Link, Navigate, Route, Routes, useLocation} from 'react-router-dom';
import {Compass} from 'lucide-react';
import {Toaster} from './shared/ui/toaster';
import {TooltipProvider} from './shared/ui/tooltip';
import {ThemeProvider} from './theme/ThemeContext';
import {SettingsProvider} from './shared/contexts/SettingsContext';
import {AvatarProvider} from './avatar-pack/AvatarContext';
import {IdentityProvider} from './plugs/identity';
import {AccountSaveProvider} from './plugs/account-save';
import {HumanAvatarProvider} from './avatar-pack/HumanAvatarContext';
import {LemurianAvatarBootstrap} from './avatar-pack/LemurianAvatarBootstrap';
import {CharacterArrival} from './avatar-pack/CharacterArrival';
import {Away} from './theme/kit';
import {FORWARD} from './game/dashboard/places';
import {AccountPage, AuthCallback, SignIn} from './pages/SignIn';
import {playgroundHome} from './plugs/missions';
import {LiveProvider} from './multiplayer/live/LiveProvider';
import {useExplorationMark} from './game/journey-marks';
const GameShell = lazy(() => import('./game/new-menu/GameShell'));
// Panels load the first time they are opened.
const SanctuaryJourney = lazy(() => import('./worlds/sanctuary/SanctuaryJourney'));
const SevenWorlds = lazy(() => import('./worlds/seven-worlds/SevenWorlds').then((m) => ({default: m.SevenWorlds})));
const ActivityStudio = lazy(() => import('./game/ActivityStudio'));
const Worlds = lazy(() => import('./worlds/Worlds'));
const WorldBuilder = lazy(() => import('./builder/WorldBuilder'));
const BuildFutureEarth = lazy(() => import('./builder/WorldBuilder').then((m) => ({default: m.BuildFutureEarth})));
const RegenerativeBridge = lazy(() => import('./game/RegenerativeBridge'));
const AvatarStudio = lazy(() => import('./avatar-pack/AvatarStudio'));
const CommunityPage = lazy(() => import('./pages/CommunityPage'));
const FoundersCollection = lazy(() => import('./worlds/residences/FoundersCollection'));
const ResidencePathLink = lazy(() => import('./worlds/residences/FoundersCollection').then((m) => ({default: m.ResidencePathLink})));
const SacredCollection = lazy(() => import('./worlds/sacred/SacredCollection'));
const InfiniteDream = lazy(() => import('./worlds/infinite-dream/InfiniteDream'));
const Masterworks = lazy(() => import('./worlds/masterworks/Masterworks'));
const Tabletop = lazy(() => import('./worlds/tabletop/Tabletop'));
const LemuriaVillage = lazy(() => import('./worlds/village/LemuriaVillage'));
const Library = lazy(() => import('./worlds/library/Library.tsx'));
const DrawnBuildings = lazy(() => import('./worlds/drawn/DrawnBuildings'));
const Resort = lazy(() => import('./worlds/resort/Resort'));
const TryWorld = lazy(() => import('./world-kit/TryWorld'));
const FoundingEstates = lazy(() => import('./worlds/estates/FoundingEstates'));

function Gallery() {
  return <main className="min-h-screen bg-background"><div className="mx-auto max-w-7xl px-4 pb-24 pt-24"><SevenWorlds/></div></main>;
}

/** An address this site does not have: a friendly way home, and Playground's page of the same name one tap away. */
function NotFound() {
  const {pathname, search} = useLocation();
  // Forward only recognized navigation filters, never arbitrary URL credentials.
  const filters = new URLSearchParams(search);
  const safe = new URLSearchParams();
  const category = filters.get("category"), version = filters.get("version");
  if (category && /^[a-z0-9-]{1,64}$/.test(category)) safe.set("category",category);
  if (version && /^[1-9][0-9]{0,8}$/.test(version)) safe.set("version",version);
  const query = safe.toString();
  return <main className="game-page lost" data-page="not-found">
    <Compass className="lost-mark" aria-hidden="true"/>
    <p className="lm-title">Nothing here</p>
    <p>This address is not a place in Lemuria Worlds.</p>
    <Link className="lm-button" data-main="" to="/">Home</Link>
    <Away className="dash-link" href={playgroundHome + pathname + (query ? "?" + query : "")}>Open it on Playground</Away>
  </main>;
}

/** An old or Playground address opens the same thing here, keeping its query; an anchor in the target wins. */
function Moved({to}: {to: string}) {
  const {search, hash} = useLocation();
  const [path, anchor] = to.split('#');
  return <Navigate to={path + search + (anchor ? '#' + anchor : hash)} replace/>;
}
export function AppRoutes() {
  return <Routes>
    <Route path="/sign-in" element={<SignIn/>}/>
    <Route path="/auth/callback" element={<AuthCallback/>}/>
    {/* The game screen draws the start and the portal pages itself; the routes below open in it, under the one menu. */}
    <Route element={<Suspense fallback={null}><GameShell/></Suspense>}>
    <Route path="/" element={null}/>
    <Route path="/portal/*" element={null}/>
    {/* The city itself is a held world (game/scenes.ts); what comes here are the addresses of the first Sanctuary: headset, kept visit, district. */}
    <Route path="/sanctuary" element={<SanctuaryJourney/>}/>
    <Route path="/sanctuary/village" element={<SanctuaryJourney/>}/>
    <Route path="/worlds" element={<Gallery/>}/>
    <Route path="/worlds/future-earth" element={<Worlds/>}/>
    <Route path="/worlds/black-mountain" element={<Worlds/>}/>
    <Route path="/worlds/residences" element={<FoundersCollection/>}/>
    <Route path="/worlds/library" element={<Library/>}/>
    <Route path="/worlds/drawn" element={<DrawnBuildings/>}/>
    <Route path="/worlds/resort" element={<Resort/>}/>
    <Route path="/worlds/estates" element={<FoundingEstates/>}/>
    <Route path="/worlds/village" element={<><VillageVisitMark/><LemuriaVillage/></>}/>
    {/* The two worlds are drawn by the game screen too: they stay in place under a menu. */}
    <Route path="/worlds/living-earth" element={null}/>
    <Route path="/worlds/skysea" element={null}/>
    <Route path="/worlds/lyra" element={null}/>
    <Route path="/worlds/celestial-kingdom" element={null}/>
    <Route path="/worlds/star-calendar" element={null}/>
    <Route path="/worlds/sacred" element={<SacredCollection/>}/>
    <Route path="/worlds/infinite-dream" element={<InfiniteDream/>}/>
    <Route path="/worlds/masterworks" element={<Masterworks/>}/>
    <Route path="/worlds/tabletop" element={<Tabletop/>}/>
    {/* Worlds that are still being made (docs/NEW-WORLD.md): an address, and no menu. */}
    <Route path="/worlds/try/:world" element={<TryWorld/>}/>
    <Route path="/worlds/residences/:residence" element={<ResidencePathLink/>}/>
    <Route path="/activities" element={<ActivityStudio/>}/>
    <Route path="/regenerate" element={<RegenerativeBridge/>}/>
    {/* /avatar and /account move to Playground; kept until the Playground panel is live. Menus open the panel instead. */}
    <Route path="/avatar" element={<AvatarStudio/>}/>
    <Route path="/builder" element={<WorldBuilder/>}/>
    <Route path="/build-future-earth" element={<BuildFutureEarth/>}/>
    <Route path="/account" element={<AccountPage/>}/>
    <Route path="/community" element={<CommunityPage/>}/>
    {/* Old Playground paths of these worlds keep working. */}
    <Route path="/worlds/lemurian-sanctuary" element={<Moved to="/sanctuary"/>}/>
    <Route path="/worlds/gallery" element={<Moved to="/worlds"/>}/>
    <Route path="/world-portal" element={<Moved to="/portal"/>}/>
    <Route path="/play" element={<Moved to="/portal"/>}/>
    <Route path="/activity-studio" element={<Moved to="/activities"/>}/>
    <Route path="/world-builder" element={<WorldBuilder/>}/>
    {/* moves to Playground; kept until Paul confirms */}
    <Route path="/higher-self" element={<Moved to="/avatar"/>}/>
    {/* Playground's addresses open the panel that holds the same thing here. */}
    {Object.entries(FORWARD).map(([from, to]) => <Route key={from} path={from} element={<Moved to={to}/>}/>)}
    <Route path="*" element={<NotFound/>}/>
    </Route>
  </Routes>;
}

export default function App() {
  return <ThemeProvider><SettingsProvider><AvatarProvider><IdentityProvider><AccountSaveProvider><HumanAvatarProvider>
    <TooltipProvider><Toaster/>
      <BrowserRouter><LiveProvider><LemurianAvatarBootstrap/><AppRoutes/><CharacterArrival/></LiveProvider></BrowserRouter>
    </TooltipProvider>
  </HumanAvatarProvider></AccountSaveProvider></IdentityProvider></AvatarProvider></SettingsProvider></ThemeProvider>;
}

/** Journey chapter 3: opening Lemuria Village counts as the visit, as opening the Black Mountain twin does. Kept here
 * so the village's own source is untouched; practice state on this device only. */
function VillageVisitMark(){useExplorationMark({kind:'village'},true);return null}
