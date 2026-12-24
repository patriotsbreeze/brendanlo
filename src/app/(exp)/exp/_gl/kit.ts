/* What the scenes (viz.ts, court.ts, city.ts) and the steps they load
 * (tap.ts, player.ts) use from three and the shared scene helpers, handed
 * to them at run time: by later.ts to a scene, by court.ts to tap.ts. They
 * import only types, so each lazy chunk holds just its own code: an import
 * of three (or of this file) from a lazy chunk makes the bundler split three
 * across chunks, which costs more than a whole scene.
 *
 * Add a name here only if a scene or step needs it; the engine group then
 * keeps it in its three subset for every visitor. */
export {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CircleGeometry,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  Float32BufferAttribute,
  Fog,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  Ray,
  RepeatWrapping,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  Vector4,
} from "three";
export { DEPTH, makePhone } from "./device";
export { circle, extrude, flat, merge, squircle } from "./poly";
export { boxProjector, clearOf, fitDist, frameView, offsets, place, rectOf, shift } from "./fit";
export { makeBlobs, shadowPlane } from "./shadow";
