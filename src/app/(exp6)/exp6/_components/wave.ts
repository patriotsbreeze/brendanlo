/** The little ribbon's wave: the top edge of stretch i, t 0..1 along it, in
 * the units of its 32-high drawing. */
export const waveAt = (i: number, t: number) => 9 + 6 * Math.sin((i + t) * 1.9 - 0.6);
