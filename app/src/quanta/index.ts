// Quanta: every raster picture in Lemuria Worlds ships as a .q2 file (a few KB of fitted ellipses) and is drawn
// at the full resolution of whatever screen shows it. See AGENTS.md → Images.
export { QuantaImage, type QuantaImageProps } from './QuantaImage';
export { quantaTexture, type QuantaTextureOptions } from './texture';
export { paintQuanta, streamQuanta, decodeQuanta, fitView, sharedGPU, maxQuantaSize } from './paint';
export type { QuantaImageData, QuantaView } from './codec.js';
