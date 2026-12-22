// Lemuria Worlds — the Lemuria community's 3D worlds, opened from Playground's community card.
import {BrowserRouter, Navigate, Route, Routes, useLocation} from 'react-router-dom';
import {Toaster} from './shared/ui/toaster';
import {TooltipProvider} from './shared/ui/tooltip';
import {ThemeProvider} from './theme/ThemeContext';
import {SettingsProvider} from './shared/contexts/SettingsContext';
import {AvatarProvider} from './avatar-pack/AvatarContext';
import {IdentityProvider} from './plugs/identity';
import {HumanAvatarProvider} from './avatar-pack/HumanAvatarContext';
import {LemurianAvatarBootstrap} from './avatar-pack/LemurianAvatarBootstrap';
import {CharacterArrival} from './avatar-pack/CharacterArrival';
import {TwinArrival} from './game/TwinArrival';
import {PageHeader} from './theme/PageHeader';
import SanctuaryJourney from './worlds/sanctuary/SanctuaryJourney';
import {SevenWorlds} from './worlds/seven-worlds/SevenWorlds';
import WorldPortal from './game/WorldPortal';
import ActivityStudio from './game/ActivityStudio';
import Worlds from './worlds/Worlds';
import WorldBuilder, {BuildFutureEarth} from './builder/WorldBuilder';
import RegenerativeBridge from './game/RegenerativeBridge';
import LemuriaHome from './pages/LemuriaHome';
import AvatarStudio from './avatar-pack/AvatarStudio';
import {AccountPage, AuthCallback, SignIn} from './pages/SignIn';
import {playgroundHome} from './plugs/missions';
import CommunityPage from './pages/CommunityPage';
import {PlaygroundPanel} from './game/PlaygroundPanel';
import FoundersCollection, {ResidencePathLink} from './worlds/residences/FoundersCollection';
import LemuriaVillage from './worlds/village/LemuriaVillage';
import SacredCollection from './worlds/sacred/SacredCollection';
import {useExplorationMark} from './game/journey-marks';
function Gallery() {
  return <main className="min-h-screen bg-background"><PageHeader/><div className="mx-auto max-w-7xl px-4 pb-24 pt-24"><SevenWorlds/></div></main>;
}

/** Platform pages (missions, progress, wallet, dashboard) live on Playground, not here. */
function OnPlayground() {
  const {pathname, search} = useLocation();
  // Forward only recognized navigation filters, never arbitrary URL credentials.
  const filters = new URLSearchParams(search);
  const safe = new URLSearchParams();
  const category = filters.get("category"), version = filters.get("version");
  if (category && /^[a-z0-9-]{1,64}$/.test(category)) safe.set("category",category);
  if (version && /^[1-9][0-9]{0,8}$/.test(version)) safe.set("version",version);
  const query = safe.toString();
  return <main className="min-h-screen bg-background"><PageHeader/>
    <div className="mx-auto max-w-md space-y-3 px-4 pt-28">
      <h1 className="text-2xl font-semibold">This page is on Playground</h1>
      <p className="text-sm">Missions, evidence, steward review, progress and your account are part of Playground, the shared platform.</p>
      <a className="underline" href={playgroundHome + pathname + (query ? "?" + query : "")} target={window.parent!==window?'_blank':undefined} rel="noopener noreferrer">Open it on Playground</a>
    </div>
  </main>;
}

export function AppRoutes() {
  return <Routes>
    <Route path="/" element={<LemuriaHome/>}/>
    <Route path="/sanctuary" element={<SanctuaryJourney/>}/>
    <Route path="/worlds" element={<Gallery/>}/>
    <Route path="/worlds/future-earth" element={<Worlds/>}/>
    <Route path="/worlds/black-mountain" element={<Worlds/>}/>
    <Route path="/worlds/residences" element={<FoundersCollection/>}/>
    <Route path="/worlds/village" element={<><VillageVisitMark/><LemuriaVillage/></>}/>
    <Route path="/worlds/sacred" element={<SacredCollection/>}/>
    <Route path="/worlds/residences/:residence" element={<ResidencePathLink/>}/>
    <Route path="/portal/*" element={<WorldPortal/>}/>
    <Route path="/activities" element={<ActivityStudio/>}/>
    <Route path="/regenerate" element={<RegenerativeBridge/>}/>
    {/* /avatar and /account move to Playground; kept until the Playground panel is live. Menus open the panel instead. */}
    <Route path="/avatar" element={<AvatarStudio/>}/>
    <Route path="/builder" element={<WorldBuilder/>}/>
    <Route path="/build-future-earth" element={<BuildFutureEarth/>}/>
    <Route path="/sign-in" element={<SignIn/>}/>
    <Route path="/auth/callback" element={<AuthCallback/>}/>
    <Route path="/account" element={<AccountPage/>}/>
    <Route path="/community" element={<CommunityPage/>}/>
    {/* Old Playground paths of these worlds keep working. */}
    <Route path="/worlds/lemurian-sanctuary" element={<Navigate to="/sanctuary" replace/>}/>
    <Route path="/worlds/gallery" element={<Navigate to="/worlds" replace/>}/>
    <Route path="/world-portal" element={<Navigate to="/portal" replace/>}/>
    <Route path="/play" element={<Navigate to="/portal" replace/>}/>
    <Route path="/activity-studio" element={<Navigate to="/activities" replace/>}/>
    <Route path="/world-builder" element={<WorldBuilder/>}/>
    {/* moves to Playground; kept until Paul confirms */}
    <Route path="/higher-self" element={<Navigate to="/avatar" replace/>}/>
    <Route path="*" element={<OnPlayground/>}/>
  </Routes>;
}

export default function App() {
  return <ThemeProvider><SettingsProvider><AvatarProvider><IdentityProvider><HumanAvatarProvider>
    <TooltipProvider><Toaster/>
      <BrowserRouter><LemurianAvatarBootstrap/><AppRoutes/><PlaygroundPanel/><CharacterArrival/><TwinArrival/></BrowserRouter>
    </TooltipProvider>
  </HumanAvatarProvider></IdentityProvider></AvatarProvider></SettingsProvider></ThemeProvider>;
}

/** Journey chapter 3: opening Lemuria Village counts as the visit, as opening the Black Mountain twin does. Kept here
 * so the village's own source is untouched; practice state on this device only. */
function VillageVisitMark(){useExplorationMark({kind:'village'},true);return null}
