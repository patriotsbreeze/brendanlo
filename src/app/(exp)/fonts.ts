import { Archivo, Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";

/* Fonts for /exp only. One definition per family (font.md); loader calls are
 * module-scope consts with literal options.
 *
 * Archivo is the face pickle-ai.app sets its headlines in, and the VizWeight
 * site preloads it too, so it's already how his apps talk. The wdth axis is
 * requested because the display cuts run wide (112 to 125); that is the part
 * nobody reaches for by default.
 *
 * Atkinson Hyperlegible Next is VizWeight's own body face (docs/css/site.css).
 * Everything here is lowercase and full of counts and times, and this face
 * keeps l, 1 and I apart.
 *
 * Atkinson Hyperlegible Mono only sets literal machine text: commit messages,
 * a prompt line, row ids. */

export const display = Archivo({
  subsets: ["latin"],
  axes: ["wdth"],
  variable: "--exp-display",
  display: "swap",
});

export const body = Atkinson_Hyperlegible_Next({
  subsets: ["latin"],
  variable: "--exp-body",
  display: "swap",
});

export const mono = Atkinson_Hyperlegible_Mono({
  subsets: ["latin"],
  variable: "--exp-mono",
  display: "swap",
});
