import { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry } from "three";

/* Soft contact shadows: a blurred blob on a plane lying on the ground, used
 * as an alpha map so the ground's flat field shows through. The canvas is
 * filled opaque black first: the alpha map reads its green channel, and
 * a transparent fill would make the blur's edge hard.
 *
 * The blur is a 2d-canvas filter on a 128 px texture, drawn once; it is not
 * a CSS filter and nothing here is post-processing. */

export type Blobs = { round: CanvasTexture; square: CanvasTexture; dispose(): void };

function blob(round: boolean): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 128, 128);
  g.filter = "blur(14px)";
  g.fillStyle = "#fff";
  if (round) {
    g.beginPath();
    g.arc(64, 64, 34, 0, Math.PI * 2);
    g.fill();
  } else g.fillRect(30, 30, 68, 68);
  return new CanvasTexture(c);
}

export function makeBlobs(): Blobs {
  const round = blob(true);
  const square = blob(false);
  return {
    round,
    square,
    dispose() {
      round.dispose();
      square.dispose();
    },
  };
}

/** A shadow w x d (x by z), centred at (x, z), turned ry radians about y. */
export function shadowPlane(
  map: CanvasTexture,
  w: number,
  d: number,
  x: number,
  z: number,
  opacity: number,
  ry = 0,
): Mesh<PlaneGeometry, MeshBasicMaterial> {
  const m = new Mesh(
    new PlaneGeometry(w, d),
    new MeshBasicMaterial({ color: 0x000000, alphaMap: map, transparent: true, opacity, depthWrite: false }),
  );
  m.rotation.set(-Math.PI / 2, 0, ry);
  m.position.set(x, 0.004, z);
  m.renderOrder = 1;
  return m;
}
