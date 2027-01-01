// Every recorded move travels as a number. The list only ever grows at its end, so an older game and a newer one mean the
// same move; a number that is not known shows a normal stand. app/tests/room-wire.test.ts compares it with the movement kit.
export const MOVES:readonly string[]=(
 'idle stroll walk jog run walkStart walkStop walkToRun runStart runStop runToWalk turnLeft60 turnLeft60Walk turnLeft90 turnLeft120 turnLeft120Walk '+
 'turnLeft180 turnLeft180Walk turnRight60 turnRight60Walk turnRight90 turnRight120 turnRight120Walk turnRight180 turnRight180Walk sit sitLook sitDown '+
 'standUp wave talk talkWarm talkLively listen nod laugh shrug think clap cheer lookAround drink work dance1 dance2 dance3 dance4 jumpStart jumpAir '+
 'jumpLand crouchIdle crouchWalk swim swimIdle punch block hit hitHead walk-backwards walk-carry walk-cautious walk-female walk-formal walk-happy '+
 'walk-injured walk-large walk-relaxed walk-stealth walk-2 drunk-walk moonwalk strafe-left strafe-right texting-walk tightrope-walk crouch-walk crawl '+
 'crawl-rm jog-2 sprint run-anime run-female run-stealth turn-left-90 turn-left-180 turn-right-90 turn-right-180 idle-a idle-foldarms idle-hurt '+
 'idle-lantern idle-listening idle-rail idle-rail-call idle-shakeoff idle-subtle idle-talking idle-talkingphone idle-torch crouch-idle shiver '+
 'tired-hunched tired-kneeling dizzy confused yes head-nod reject greeting salute insult angry help-one-arm help-two-arms cheer-one-arms '+
 'cheer-two-arms clapping victory victory-fist-pump chest-open dab interact knock sitting-idle sitting-talking sitting-writing driving mount-idle '+
 'sit-ground-idle sit-ground-crying meditate pray sleeping sitting-enter sitting-exit kneel laytoidle dance-arm-pump dance-body-roll dance-charleston '+
 'dance-reach-hip dance-simple drumming guitar-playing singing chop-tree chop-wood hammering mining shovel-dig fixing-kneeling rope-pull push '+
 'fishing-reel golf-idle farm-harvest farm-plantseed farm-watering fishing-cast fishing-catch golf-drive open-door pick-up pickup-table consume '+
 'consume-powerup jumping-jacks burpee pushup backflip throw-ball overhandthrow jump-air freefall ninjajump-idle jump-start jump-land jump-running '+
 'jump-2 jump-2-rm ninjajump-start ninjajump-land land-three-point roll roll-rm dodge-back dodge-left dodge-right dodge-back-rm dodge-left-rm '+
 'dodge-right-rm climb-ladder climb-pipe climb-wall ladder-idle ledge-hang rope-hang rope-swing wall-run slide climbup-1m-rm ledge-climb-up '+
 'slide-start slide-exit swim-fwd swim-2 swim-idle glide flying-forward flying-forward-super levitate-idle tumbling levitate-entrance '+
 'spell-simple-idle spell-simple-enter spell-simple-exit spell-simple-shoot power-burst power-up hit-chest hit-head hit-knockback hit-knockback-rm '+
 'death-a death-b death-c death-d death-spin-rm fighting-idle bow-pull-hold defend idle-shield idle-sword one-hand-weapon-idle pistol-aim-down '+
 'pistol-aim-neutral pistol-aim-up pistol-idle pistol-idle-aim pistol-prone pistol-walk polearm-idle polearm-run rifle-idle rifle-run rifle-walk '+
 'staff-spin zombie-idle zombie-idle-2 zombie-run zombie-walk zombie-walk-2 zombie-walk-3 attack-ground-pound bow bow-pull bow-release dagger-stab '+
 'dual-wield-combo dual-wield-cross-slash fighting-left-jab fighting-right-jab grenade-throw idle-shield-break jump-attack kick-breach kick-front '+
 'kick-roundhouse kick-side kick-spin knife-throw melee-hook melee-hook-rec one-hand-slash-combo pistol-fire pistol-reload pistol-reload-2 '+
 'pistol-shoot punch-cross punch-jab rifle-fire rifle-reload shield-dash-rm shield-oneshot spear-throw spear-thrust staff-combo sword-attack '+
 'sword-attack-air-vertical sword-attack-rm sword-block sword-dash-rm sword-regular-a sword-regular-a-rec sword-regular-b sword-regular-b-rec '+
 'sword-regular-c sword-regular-c-rm sword-regular-combo two-hand-blast two-handed-horizontal-swing two-handed-overhead-slam weapon-block weapon-draw '+
 'zombie-rise zombie-scratch zombie-yell').split(' ');

/** The recorded climbs and falls the kit asks for by their short names, and the things people do with their hands (avatar-pack/acts.ts), from 1001 on. This list too only grows at its end. */
export const MORE:readonly string[]=(
 'laf-b rb sa jr jg jh jb js jm jl rl br bm vt vh up hi sh gr hu hr hc wc '+
 'act-dig act-dig-slow act-rake act-plant-flower act-plant-tree act-plant-row act-chop-wood act-hammer act-saw act-screw act-build act-paint '+
 'act-lift-box act-carry-box act-pick-up act-pick-low act-pick-graceful act-catch act-pet-animal act-feed-hand act-fish act-fish-wait act-row act-broom '+
 'act-mop act-wash-window act-cook act-eat act-drink act-magic_idle act-casting_spell act-magic_spell_casting act-magic_heal act-summon_spell '+
 'act-magic_1h_upward act-magic_1h_forward act-magic_1h_sweep act-magic_2h_blast act-magic_2h_beam act-fireball act-tai-chi act-yoga-sun '+
 'act-yoga-balance act-yoga-triangle act-stand1 act-stretch act-flexing_muscles act-front_flip act-cartwheel act-hopscotch act-swing act-salsa_dance '+
 'act-samba_dance act-rumba_dance act-swing_dance act-belly_dance act-belly_dance_groove act-whirl act-ballet act-jazz_dance act-house_dance '+
 'act-hip_hop_side_step act-hip_hop_slide act-running_man act-twist_dance act-macarena_dance act-breakdance_footwork act-northern_soul_spin '+
 'act-silly_dance act-clapping act-cheering act-laughing act-excited act-thankful act-formal_bow act-two_hand_wave act-blow_a_kiss act-bored_idle '+
 'act-happy_idle').split(' ');

const at=new Map([...MOVES.map((m,i)=>[m,i+1] as const),...MORE.map((m,i)=>[m,i+1001] as const)]);
/** 0 is no move at all. */
export const moveNumber=(name:string|null|undefined)=>name?at.get(name)??0:0;
export const moveName=(n:number):string|null=>(n>1000?MORE[n-1001]:MOVES[n-1])??null;
