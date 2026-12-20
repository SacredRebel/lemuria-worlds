# Map ↔ Worlds building transitions (L60-07)

Status: **proposed interface**. The Worlds side is on `worlds/L60-07-twin-transitions`. The twin side below is a
patch for the twin lane (L02) to review. It was not pushed. Paul has integration authority.

## Map → Worlds (the twin builds this link)
`https://lemuria-worlds.vercel.app/worlds/black-mountain?twin=<id>&phase=<scenario>&type=<type>&from=<context>[#character=…]`

| Parameter | Accepted | Otherwise |
|---|---|---|
| `twin` | `b` + 3–4 digits (twin.json building id), once | no arrival panel |
| `phase` | `existing`, `phase1`, `phase2`, `phase3` (the twin's scenario ids), once | no arrival panel |
| `type` | a twin building type (`TWIN_TYPES`, from twin.json @ `243b1a5`) | dropped; shown as "Building <id>" |
| `from` | `inspect`, `walk`, `inside` | `inspect` |
| `#character=` | unchanged: the existing v1 appearance card (`plugs/character-entry.ts`) | — |

- This route already exists and the twin already links to it. Builds without L60-07 ignore the parameters.
- Values are matched, never echoed. There is no free-text label, URL or return address in the link.

## Worlds → map (Worlds builds this link; never taken from input)
`https://black-mountain-spatial.vercel.app/twin/?building=<id>&scenario=<phase>[&enter=1]`

- `enter=1` only when the visitor came from inside the building.
- If the twin lists the building in a later phase than the one chosen, the map opens at the building's phase.
- A twin build without the patch opens its normal start view (safe fallback).

## Crosswalk (what a map building opens in Worlds)
- **Walk-in:** only twin ids a generator recorded. Today these are the Village ids in `village-family-generator.mjs` `twin.ids`:
  b029 → Farm Stand, b105 → Visitor Centre, b115–b122 → Shop Row. They are read at runtime from `/worlds/village/manifest.json`.
  The ids, types and phases match twin.json exactly (checked in `tests/twin-transition.test.ts`).
- **Founding-estate homes** (`estate_home`, `cluster_home`, `adu`, `chalet`, `pod_home`, `farmworker`): **not matched** to the ten
  Founders Collection residences. The panel says the match is unverified and offers the design studies as a separate thing.
  When a crosswalk is approved, record it on the generator side (as the village does). Do not add it to this module.
- **Everything else:** education only, with "walk inside it on the map".

## Persistence
- This tab's entry: `sessionStorage['lemuria:twin-entry:v1']`, stored as the same query string and decoded by the same validator.
- Room discovery: the existing `playground:place-progress:v1:<account id | guest>` (V47-A). Unchanged.
- No XP, rewards, account writes or network calls. Campaign save format unchanged.

## Twin-side patch (for L02; `black-mountain-spatial` `twin/index.html` @ `243b1a5`)
The twin's own `node --test tests/*.test.mjs` passed with this applied (42/42).

```diff
diff --git a/twin/index.html b/twin/index.html
index 7cc957c..33ef671 100644
--- a/twin/index.html
+++ b/twin/index.html
@@ -750,6 +750,14 @@ function svc(b){
    + (w?`<dt>Water</dt><dd>${fmt(w.length_m)} m main from well ${esc(w.source)} (concept; yield and rights unknown)</dd>`:un?`<dt>Water</dt><dd><span class="chip warn">unresolved</span> ${esc(un.note)}</dd>`:'')
    + (pw?`<dt>Power</dt><dd>${fmt(pw.length_m)} m microgrid feeder (concept)</dd>`:'');
 }
+// L60-07 (proposal for the twin lane): the same building, phase and entry context in Lemuria Worlds. Worlds reads only
+// fixed patterns from these parameters (lemuria-worlds app/src/game/twin-transition.ts) and builds its way back here
+// as ?building=<id>&scenario=<phase>[&enter=1]. The appearance card travels on in the existing #character= fragment.
+const WORLDS_ORIGIN='https://lemuria-worlds.vercel.app';
+function worldsLink(b){
+  const q=new URLSearchParams({twin:b.id, phase:SCN[scenIdx], type:b.type, from: inside===b?'inside':mode==='walk'?'walk':'inspect'});
+  return WORLDS_ORIGIN+'/worlds/black-mountain?'+q.toString()+(characterFromHash(location.hash)?location.hash:'');
+}
 function inspectBuilding(b){
   if (!T.buildings.includes(b) || !inScen(b)) return;
   const gfa = b.w*b.d*b.storeys*10.7639, H=b.storeys*b.storey_h;
@@ -761,7 +769,7 @@ function inspectBuilding(b){
    <dt>Permit path</dt><dd>${esc(b.permit_path)}</dd>${svc(b)}${b.rooms.length?`<dt>Rooms</dt><dd>${esc(b.rooms.join(', '))}</dd>`:''}</dl>
    ${b.vhfhsz?'<span class="chip warn">Very High fire zone: Ch. 7A materials, 100-ft fuel modification</span>':''}${b.landslide?'<span class="chip warn">On a mapped landslide deposit: geotechnical study first</span>':''}${b.oak?'<span class="chip warn">Sits in mapped oak woodland: Tree Protection review</span>':''}
    <div class="small" style="margin-top:6px">Conceptual massing placed by script on the territory's gentle ground — not a design, not surveyed, not entitled.</div></div>
-   ${b.enterable?'<button class="btn gold" id="b-enter">Walk inside</button>':''} <button class="btn" id="b-note">Add a note here</button>`;
+   ${b.enterable?'<button class="btn gold" id="b-enter">Walk inside</button>':''} <button class="btn" id="b-note">Add a note here</button> <a class="btn" id="b-worlds" href="${esc(worldsLink(b))}">Open in Lemuria Worlds</a>`;
   if (b.enterable) $('b-enter').onclick = () => enterBuilding(b);
   $('b-note').onclick = () => { if (inScen(b)) openNote(b.x, b.y, b.id); };
   showTab('ins');
@@ -1267,6 +1275,11 @@ if(location.hash==='#perf'){
 
 let si=2; try{ const v=+localStorage.getItem('bmr-scen'); if (v>=0&&v<=3&&localStorage.getItem('bmr-scen')!==null) si=v; }catch(e){}
 applyScenario(si); renderPins(); void configureStudies();
+{ // L60-07: arriving back from Lemuria Worlds at ?building=<id>&scenario=<phase>[&enter=1]; anything else is ignored.
+  const q=new URLSearchParams(location.search), id=q.get('building'), sc=SCN.indexOf(q.get('scenario'));
+  const b=/^b\d{3,4}$/.test(id||'')&&sc>=0?T.buildings.find(o=>o.id===id):null;
+  if (b && SCN.indexOf(b.scenario)<=sc){ applyScenario(sc); flyTo(b.x,b.y); inspectBuilding(b); if (q.get('enter')==='1'&&b.enterable) enterBuilding(b); window.__twinArrival={building:b.id, scenario:SCN[sc], inside:inside===b}; }
+}
 $('loading').style.display='none'; const READY = performance.now();
 requestAnimationFrame(frame);
 window.__twin = {renderer, scene, visitor, batchMeshes, T, applyScenario, flyTo, startWalk, enterBuilding, setMode, inspectPoint, get mode(){return mode}, get walkPos(){return walkPos}, get study(){const s=studies?.active; return s&&{id:s.site.asset.id, lod:s.lod, position:s.position.toArray()};}, camera, keys};
```
