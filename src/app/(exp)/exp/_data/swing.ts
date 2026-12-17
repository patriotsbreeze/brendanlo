/* pickle-ai's sample-game strip, copied from Pickleball-AI
 * apps/web/src/data/generated.ts (GAME_STRIP, GAME_SCAN_SAMPLE, GAME_SCAN_RUN).
 * That file is generated from the app's own scan of the committed 76.2 s clip,
 * so every bone and joint here is what the scan found. Nothing is
 * interpolated. Coordinates are in the 720x600 crop (x 0, y 330) of
 * apps/mobile/assets/videos/sample_game.mp4; the pk-swing-*.jpg frames are cut
 * from that clip at that crop and at these exact times, the way the site's
 * scripts/build-game-strip.mjs cuts them, but without the downscale.
 *
 * At 0:24.6 every keypoint score in the scan is 0, so that frame has no
 * skeleton. Only 0:23.8 was graded. */

export type SwingFrame = {
  tMs: number;
  timecode: string;
  bones: string;
  joints: [number, number][];
  visible: number;
  graded: boolean;
};

export const FRAMES: SwingFrame[] = [{"tMs": 22600, "timecode": "0:22.6", "bones": "M178.7 122.4L192.1 116.1M192.1 116.1L195.5 192.9M195.5 192.9L227.2 262.9M178.7 122.4L144.6 237.8M192.1 116.1L136.2 234.2M144.6 237.8L136.2 234.2M144.6 237.8L151.5 346.1M151.5 346.1L146.3 456.5M136.2 234.2L136.2 340.8M136.2 340.8L114.2 459.6", "joints": [[235.8, 126.9], [238.5, 116.7], [230.3, 105.1], [178.7, 122.4], [192.1, 116.1], [195.5, 192.9], [221.8, 269.2], [227.2, 262.9], [144.6, 237.8], [136.2, 234.2], [151.5, 346.1], [136.2, 340.8], [146.3, 456.5], [114.2, 459.6]], "visible": 14, "graded": false}, {"tMs": 23000, "timecode": "0:23.0", "bones": "M217.4 214.4L260.1 277.4M180.1 98.1L134.7 233.3M157.2 243.5L134.7 233.3M157.2 243.5L161.4 352.4M161.4 352.4L150.2 461.4M134.7 233.3L142.7 344.8M142.7 344.8L106.9 468.5", "joints": [[246.8, 104.5], [248.3, 91.5], [234.2, 79.7], [180.1, 98.1], [217.4, 214.4], [260.1, 277.4], [197.4, 169], [157.2, 243.5], [134.7, 233.3], [161.4, 352.4], [142.7, 344.8], [150.2, 461.4], [106.9, 468.5]], "visible": 13, "graded": false}, {"tMs": 23400, "timecode": "0:23.4", "bones": "M224.7 145L193 95.7M224.7 145L243.8 217.2M243.8 217.2L291.5 272.6M193 95.7L135.6 85.6M135.6 85.6L113.9 45.9M224.7 145L163 248.2M193 95.7L139.6 239.4M163 248.2L139.6 239.4M163 248.2L186.3 349.4M186.3 349.4L182.7 462.2M139.6 239.4L156.3 345.7M156.3 345.7L110.3 464.6", "joints": [[265.6, 112.4], [269.3, 101.8], [267.8, 100.5], [255, 87.2], [248.4, 83.3], [224.7, 145], [193, 95.7], [243.8, 217.2], [135.6, 85.6], [291.5, 272.6], [113.9, 45.9], [163, 248.2], [139.6, 239.4], [186.3, 349.4], [156.3, 345.7], [182.7, 462.2], [110.3, 464.6]], "visible": 17, "graded": false}, {"tMs": 23800, "timecode": "0:23.8", "bones": "M260.7 173.3L247.4 163.9M260.7 173.3L259.7 235.3M259.7 235.3L306.6 286.3M247.4 163.9L249.9 231.4M249.9 231.4L310.3 282.8M260.7 173.3L196.8 267.9M247.4 163.9L173.6 262M196.8 267.9L173.6 262M196.8 267.9L221.1 360M221.1 360L188 462.6M173.6 262L169.4 350.9M169.4 350.9L117.6 454.5", "joints": [[303.5, 157.2], [304.6, 146.1], [300.9, 146.6], [283.4, 140.4], [260.7, 173.3], [247.4, 163.9], [259.7, 235.3], [249.9, 231.4], [306.6, 286.3], [310.3, 282.8], [196.8, 267.9], [173.6, 262], [221.1, 360], [169.4, 350.9], [188, 462.6], [117.6, 454.5]], "visible": 16, "graded": true}, {"tMs": 24200, "timecode": "0:24.2", "bones": "M277.8 172.3L318.1 216.1M277.8 172.3L224.4 147.4M224.4 147.4L172.5 130.7M277.8 172.3L230.2 271.7M318.1 216.1L274.6 283.5M230.2 271.7L274.6 283.5M230.2 271.7L215.7 364.8M215.7 364.8L199.7 443.4M274.6 283.5L284.3 369.2M284.3 369.2L291 448.8", "joints": [[304.4, 165.8], [331.2, 184.7], [277.8, 172.3], [318.1, 216.1], [224.4, 147.4], [172.5, 130.7], [230.2, 271.7], [274.6, 283.5], [215.7, 364.8], [284.3, 369.2], [199.7, 443.4], [291, 448.8]], "visible": 12, "graded": false}, {"tMs": 24600, "timecode": "0:24.6", "bones": "", "joints": [], "visible": 0, "graded": false}];

/** The 76-second clip these frames come from. */
export const SAMPLE = { found: 11, measured: 8, graded: 6 };

/** A full ten-minute game, scanned end to end. */
export const TEN_MINUTE_GAME = { found: 43, measured: 20, graded: 3 };
