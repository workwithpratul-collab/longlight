// Draws a room all the way round. Each room is six pictures on a shape built
// from the real distances in it, so walking to the next room moves past the
// furniture instead of fading between two flat photos.

/** @typedef {[number,number,number]} V3 */
/** @typedef {{at:V3, sides:WebGLTexture[], mesh:WebGLBuffer}} Room */

const GRID = 48; // squares along each side of a face
const NEAR = 0.3;
const FAR = 40;
/** Outward, right and down of each side, in township directions. @type {[V3, V3, V3][]} */
export const SIDES = [
  [[1, 0, 0], [0, -1, 0], [0, 0, -1]], // east
  [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], // west
  [[0, 1, 0], [1, 0, 0], [0, 0, -1]], // north
  [[0, -1, 0], [-1, 0, 0], [0, 0, -1]], // south
  [[0, 0, 1], [1, 0, 0], [0, 1, 0]], // up
  [[0, 0, -1], [1, 0, 0], [0, -1, 0]], // down
]; // prettier-ignore

const VERTEX = `attribute vec3 p; uniform vec3 eye, right, up, ahead; uniform vec2 zoom; varying vec3 way;
void main() { way = p; vec3 q = p - eye; float z = dot(q, ahead);
  gl_Position = vec4(dot(q, right) * zoom.x, dot(q, up) * zoom.y, z - 0.04, z); }`;
const FRAGMENT = `precision highp float; varying vec3 way; uniform sampler2D side; uniform vec3 out_, right_, down_; uniform float alpha;
void main() { float n = dot(way, out_); vec2 uv = vec2(dot(way, right_), dot(way, down_)) / n * 0.5 + 0.5;
  gl_FragColor = vec4(texture2D(side, uv).rgb, alpha); }`;

/** @param {HTMLCanvasElement} canvas */
export function createPanorama(canvas) {
  const context = canvas.getContext("webgl", {
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true, // the room stays put while a panel covers part of it
  });
  if (!context) return null;
  const gl = context;
  /** @param {number} type @param {string} source */
  const shader = (type, source) => {
    const s = /** @type {WebGLShader} */ (gl.createShader(type));
    gl.shaderSource(s, source);
    gl.compileShader(s);
    return s;
  };
  const program = gl.createProgram();
  gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
  gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const spot = gl.getAttribLocation(program, "p");
  /** @type {Map<string, WebGLUniformLocation|null>} */
  const slots = new Map();
  /** @param {string} name */
  const slot = (name) => {
    if (!slots.has(name)) slots.set(name, gl.getUniformLocation(program, name));
    return slots.get(name) ?? null;
  };

  // The same triangles for every side.
  const indices = [];
  for (let j = 0; j < GRID; j++)
    for (let i = 0; i < GRID; i++) {
      const a = j * (GRID + 1) + i;
      indices.push(a, a + 1, a + GRID + 2, a, a + GRID + 2, a + GRID + 1);
    }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW);
  gl.enable(gl.CULL_FACE);
  gl.cullFace(gl.FRONT); // seen from inside, so walls disappear from behind
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");

  /** @param {HTMLImageElement} image */
  function texture(image) {
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return t;
  }

  /** Turns the distance picture into a shape. @param {HTMLImageElement} image */
  function shape(image) {
    const n = GRID + 1;
    const c = Object.assign(document.createElement("canvas"), { width: n, height: n * 6 });
    const g = /** @type {CanvasRenderingContext2D} */ (
      c.getContext("2d", { willReadFrequently: true })
    );
    g.drawImage(image, 0, 0);
    const far = g.getImageData(0, 0, n, n * 6).data;
    const points = new Float32Array(n * n * 6 * 3);
    let k = 0;
    SIDES.forEach(([o, r, d], side) => {
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) {
          const [s, t] = [(2 * i) / GRID - 1, (2 * j) / GRID - 1];
          const metres = NEAR * (FAR / NEAR) ** (far[4 * ((side * n + j) * n + i)] / 255);
          const l = metres / Math.hypot(1, s, t);
          for (let x = 0; x < 3; x++) points[k++] = (o[x] + r[x] * s + d[x] * t) * l;
        }
    });
    const buffer = /** @type {WebGLBuffer} */ (gl.createBuffer());
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW);
    return buffer;
  }

  /** @param {number} yaw degrees from north @param {number} pitch */
  const axes = (yaw, pitch) => {
    const [y, p] = [(yaw * Math.PI) / 180, (pitch * Math.PI) / 180];
    return {
      ahead: [Math.sin(y) * Math.cos(p), Math.cos(y) * Math.cos(p), Math.sin(p)],
      right: [Math.cos(y), -Math.sin(y), 0],
      up: [-Math.sin(y) * Math.sin(p), -Math.cos(y) * Math.sin(p), Math.cos(p)],
    };
  };

  return {
    /** @param {V3} at @param {HTMLImageElement[]} sides @param {HTMLImageElement} distance @returns {Room} */
    room: (at, sides, distance) => ({ at, sides: sides.map(texture), mesh: shape(distance) }),
    /** Frees a room's memory. @param {Room} room */
    forget(room) {
      for (const t of room.sides) gl.deleteTexture(t);
      gl.deleteBuffer(room.mesh);
    },
    /**
     * @param {{room:Room, alpha:number}[]} rooms drawn in order
     * @param {V3} eye where you stand
     * @param {{yaw:number, pitch:number, zoom:[number,number]}} look
     */
    draw(rooms, eye, look) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const a = axes(look.yaw, look.pitch);
      gl.uniform3fv(slot("ahead"), a.ahead);
      gl.uniform3fv(slot("right"), a.right);
      gl.uniform3fv(slot("up"), a.up);
      gl.uniform2fv(slot("zoom"), look.zoom);
      const size = (GRID + 1) ** 2 * 12;
      for (const { room, alpha } of rooms) {
        if (alpha <= 0) continue;
        gl.clear(gl.DEPTH_BUFFER_BIT);
        gl.enable(gl.DEPTH_TEST);
        if (alpha < 1) gl.enable(gl.BLEND);
        else gl.disable(gl.BLEND);
        gl.uniform1f(slot("alpha"), alpha);
        gl.uniform3f(slot("eye"), eye[0] - room.at[0], eye[1] - room.at[1], eye[2] - room.at[2]);
        gl.bindBuffer(gl.ARRAY_BUFFER, room.mesh);
        gl.enableVertexAttribArray(spot);
        SIDES.forEach(([o, r, d], i) => {
          gl.bindTexture(gl.TEXTURE_2D, room.sides[i]);
          gl.uniform3fv(slot("out_"), o);
          gl.uniform3fv(slot("right_"), r);
          gl.uniform3fv(slot("down_"), d);
          gl.vertexAttribPointer(spot, 3, gl.FLOAT, false, 0, i * size);
          gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_SHORT, 0);
        });
      }
    },
    /** Where a spot in the township falls on screen, as shares of it, or null when behind. @param {V3} p @param {V3} eye @param {{yaw:number, pitch:number, zoom:[number,number]}} look @returns {[number,number]|null} */
    find(p, eye, look) {
      const a = axes(look.yaw, look.pitch);
      const q = p.map((v, i) => v - eye[i]);
      /** @param {number[]} v */
      const dot = (v) => v[0] * q[0] + v[1] * q[1] + v[2] * q[2];
      const z = dot(a.ahead);
      if (z < 0.2) return null;
      return [
        0.5 + (dot(a.right) / z) * look.zoom[0] * 0.5,
        0.5 - (dot(a.up) / z) * look.zoom[1] * 0.5,
      ];
    },
  };
}
