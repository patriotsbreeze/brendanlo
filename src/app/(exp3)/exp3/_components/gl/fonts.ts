/* The shared kit's font() waits on the whole stack, and next/font ends each
 * one with a stand-in made from the machine's own Arial. Where there is no
 * Arial (Linux, most Android phones) that wait fails before the real face has
 * arrived, and the signs get painted in a serif. So only the face itself is
 * asked for here. */
export async function face(root: HTMLElement, variable: string, weight = 400): Promise<string> {
  const family = getComputedStyle(root).getPropertyValue(variable).trim() || "sans-serif";
  const own = family.split(",")[0];
  await document.fonts.load(`${weight} 48px ${own}`, "Brendan Lo’s").catch(() => {});
  return `${own}, sans-serif`;
}
