import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next } from "next/font/google";
import localFont from "next/font/local";

/* Fonts for /exp only. One definition per family (font.md); loader calls are
 * module-scope consts with literal options.
 *
 * Archivo is the face pickle-ai.app sets its headlines in, and the VizWeight
 * site preloads it too, so it's already how his apps talk.
 *
 * Atkinson Hyperlegible Next is VizWeight's own body face (docs/css/site.css).
 * Everything here is lowercase and full of counts and times, and this face
 * keeps l, 1 and I apart.
 *
 * Atkinson Hyperlegible Mono only sets literal machine text: commit messages
 * and code. */

// The width axis too: the name and the pinned figures set it wide
// (font-stretch 112% to 118%). A local file because next/font/google can
// only ask for the whole axis, 62% to 125%, and nothing here is set
// narrower than 100%: google's own latin cut from 100% up is 62 KB, not 90.
// Its licence is beside it (archivo-OFL.txt).
export const display = localFont({
  src: "./archivo.woff2",
  weight: "100 900",
  declarations: [{ prop: "font-stretch", value: "100% 125%" }],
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
