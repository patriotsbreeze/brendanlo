import { Color, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, NoBlending, OrthographicCamera, Scene, Vector3, Vector4, WebGLRenderTarget, type IUniform, type WebGLRenderer } from "three";
import { WALL } from "./shapes";

/* The one light: large, soft, up and to the left. What it sees is drawn into
 * a small map, how far each thing stands off the backdrop, and that one map
 * gives the shadow on the backdrop (wider the further off) and the ribbon's
 * shadow on itself. */

export type Shared = Record<string, IUniform>;

export const SUN = new Vector3(-0.42, 0.6, 0.82).normalize();

export function makeLight(res: number) {
  const target = res
    ? new WebGLRenderTarget(res, Math.round(res * 0.75), {
        type: HalfFloatType,
        generateMipmaps: true,
        minFilter: LinearMipmapLinearFilter,
        magFilter: LinearFilter,
      })
    : null;
  const cam = new OrthographicCamera(-20, 20, 15, -15, 1, 80);
  const view = new Matrix4();
  // what casts: the same shapes as the scene, drawn with their own shaders
  const casters = new Scene();
  const clear = new Color(0);
  const old = new Color();

  return {
    casters,
    view,
    target,
    /** Cover w by h of the backdrop, and all that stands before it. */
    fit(w: number, h: number) {
      const c = new Vector3(0, 0, WALL * 0.45);
      cam.position.copy(c).addScaledVector(SUN, 40);
      cam.lookAt(c);
      const x = Math.max(9, w * 0.78);
      const y = Math.max(8, h * 0.95);
      cam.left = -x;
      cam.right = x;
      cam.top = y;
      cam.bottom = -y;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();
      view.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
    },
    draw(r: WebGLRenderer) {
      if (!target) return;
      r.getClearColor(old);
      const a = r.getClearAlpha();
      r.setClearColor(clear, 0);
      r.setRenderTarget(target);
      r.clear();
      r.render(casters, cam);
      r.setRenderTarget(null);
      r.setClearColor(old, a);
    },
    dispose: () => target?.dispose(),
  };
}
export type Light = ReturnType<typeof makeLight>;

export const CAST = {
  blending: NoBlending,
  fragmentShader: /* glsl */ `
    uniform vec3 uSun;
    varying vec3 vAt;
    varying float vGone;
    void main() {
      if (vGone > 0.5) discard;
      gl_FragColor = vec4(dot(vAt - vec3(0.0, 0.0, ${WALL.toFixed(1)}), uSun), 1.0, 0.0, 1.0);
    }`,
};

export const none4 = (n: number) => Array.from({ length: n }, () => new Vector4(0, 0, 0, 1));
