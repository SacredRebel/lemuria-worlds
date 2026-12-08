// Environmental puzzles of the play mode. Pure state machines, so the 3D scene, the HUD and tests share one rule set.

/** Rill puzzle: three sluices on the pond rim. The orchard and the wet meadow need water; the market lane floods. */
export type Gate = 'orchard' | 'market' | 'meadow';
export type Rill = Record<Gate, boolean>;
export const closedRill = (): Rill => ({orchard: false, market: false, meadow: false});
export const rillTarget: Rill = {orchard: true, market: false, meadow: true};
export const toggleGate = (r: Rill, g: Gate): Rill => ({...r, [g]: !r[g]});
export const rillSolved = (r: Rill) => r.orchard === rillTarget.orchard && r.market === rillTarget.market && r.meadow === rillTarget.meadow;

/** What the explorer sees after turning a sluice, in plain words. */
export function describeRill(r: Rill): string {
  if (rillSolved(r)) return 'Water runs to the orchard and the wet meadow, and the market lane stays dry. The rill is awake.';
  const parts: string[] = [];
  parts.push(r.orchard ? 'The orchard channel fills.' : 'The orchard channel is still dry.');
  parts.push(r.meadow ? 'The meadow drinks.' : 'The meadow is still dry.');
  if (r.market) parts.push('The market lane is flooding: close that sluice.');
  return parts.join(' ');
}

/** Sun stones: each points one of eight ways (0 = north, 2 = east, 4 = south, 6 = west; north is toward the temple). */
export type Stones = [number, number, number];
export const stoneTargets: Stones = [2, 4, 6]; // morning sun in the east, noon in the south, evening in the west
export const startingStones = (): Stones => [5, 1, 3];
export const directionNames = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
export const turnStone = (s: Stones, i: number): Stones => s.map((v, k) => (k === i ? (v + 1) % 8 : v)) as Stones;
export const stonesSolved = (s: Stones) => s.every((v, i) => v === stoneTargets[i]);
export const stoneAligned = (s: Stones, i: number) => s[i] === stoneTargets[i];
/** Stone facing in radians about +y for the scene (0 = facing north, i.e. -z). */
export const stoneYaw = (v: number) => -v * Math.PI / 4;
