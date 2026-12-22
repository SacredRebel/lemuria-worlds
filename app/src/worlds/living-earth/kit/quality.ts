/** Low / High: High adds post-processing, soft shadows and the environment light; Low keeps the plain view. LivingEarth sets it from the Detail setting. */
export type Quality = 'low' | 'high';
let level: Quality = 'low';
export const quality = () => level;
export const setQuality = (q: Quality) => { level = q; };
