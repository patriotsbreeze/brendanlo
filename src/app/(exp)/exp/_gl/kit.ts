/* What tap.ts and player.ts use from three and the shared scene helpers,
 * handed to them by court.ts at run time. They import only types, so their
 * lazy chunk holds just their own code: an import of three from that chunk
 * makes the bundler split three across chunks, which costs more than the
 * whole tap step. */
export {
  BufferAttribute,
  Color,
  CylinderGeometry,
  IcosahedronGeometry,
  LinearMipmapLinearFilter,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
  Vector4,
} from "three";
export { DEPTH } from "./device";
export { circle, extrude, flat, merge, squircle } from "./poly";
export { rectOf } from "./fit";
export { shadowPlane } from "./shadow";
