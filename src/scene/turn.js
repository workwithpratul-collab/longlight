// The building from 144 sides. Small pictures arrive together in one file and
// are only unpacked near the side being looked at; where the building comes to
// rest, a sharp picture takes over. Every second side has one, so the building
// always settles on those.
import { picture, url } from "./pictures.js";

export const STEPS = 144;
/** The building comes to rest on these. @param {number} degrees */
export const settled = (degrees) => Math.round(degrees / 5) * 5;
/** The hours the building can be turned at. */
export const TURN_TIMES = [440, 720, 1005, 1095];
/** @typedef {"wide"|"tall"} Shape */

/** A few sides all the way round come first, then the ones between them. @returns {number[]} */
export function arrival() {
  /** @type {number[]} */
  const list = [];
  for (const step of [24, 12, 6, 3, 1])
    for (let i = 0; i < STEPS; i += step) if (!list.includes(i)) list.push(i);
  return list;
}
/** Which picture shows an angle. @param {number} degrees */
export const sideAt = (degrees) => ((Math.round((degrees / 360) * STEPS) % STEPS) + STEPS) % STEPS;
/** The way round that is shorter, in degrees from -180 to 180. @param {number} from @param {number} to */
export const shorter = (from, to) => ((((to - from + 180) % 360) + 360) % 360) - 180;

/** @param {() => void} changed called when a better picture is ready */
export function createTurn(changed) {
  const order = arrival();
  /** @typedef {{blobs:(Blob|null)[], shots:Map<number, ImageBitmap>, asked:Set<number>, whole:Promise<void>}} Set_ */
  /** @type {Map<string, Set_>} */
  const sets = new Map();
  const keep = matchMedia("(pointer: coarse)").matches ? 26 : 44;

  /** @param {Shape} shape @param {number} time */
  function set(shape, time) {
    const key = `${shape}/${time}`;
    let s = sets.get(key);
    if (!s) {
      s = {
        blobs: Array(STEPS).fill(null),
        shots: new Map(),
        asked: new Set(),
        whole: Promise.resolve(),
      };
      s.whole = receive(`turn/${key}.bin`, s).catch(() => void sets.delete(key));
      sets.set(key, s);
    }
    return s;
  }

  /** Reads the file as it arrives, so the first sides can be used at once. @param {string} path @param {Set_} s */
  async function receive(path, s) {
    const reply = await fetch(url(path));
    if (!reply.ok || !reply.body) throw new Error(`${path}: ${reply.status}`);
    const reader = reply.body.getReader();
    const head = 4 * (STEPS + 1);
    /** @type {Uint8Array[]} */
    let parts = [];
    let have = 0;
    /** @type {number[]|null} */
    let sizes = null;
    let next = 0;
    const join = () => {
      const all = new Uint8Array(have);
      let at = 0;
      for (const p of parts) {
        all.set(p, at);
        at += p.length;
      }
      return all;
    };
    for (;;) {
      const { done, value } = await reader.read();
      if (value) {
        parts.push(value);
        have += value.length;
      }
      const needed = sizes ? sizes[next] : head;
      if (needed !== undefined && have >= needed) {
        let all = join();
        if (!sizes) {
          const view = new DataView(all.buffer);
          sizes = order.map((_, i) => view.getUint32(4 * (i + 1), true));
          all = all.slice(head);
        }
        while (next < STEPS && all.length >= sizes[next]) {
          s.blobs[order[next]] = new Blob([all.slice(0, sizes[next])], { type: "image/webp" });
          all = all.slice(sizes[next++]);
        }
        parts = [all];
        have = all.length;
        changed();
      }
      if (done) return;
    }
  }

  /** Unpacks one side away from the main work of the page. @param {Set_} s @param {number} i */
  function unpack(s, i) {
    const blob = s.blobs[i];
    if (!blob || s.shots.has(i) || s.asked.has(i)) return;
    s.asked.add(i);
    void createImageBitmap(blob)
      .then((shot) => {
        s.shots.set(i, shot);
        if (s.shots.size > keep) {
          const [old] = s.shots.keys();
          s.shots.get(old)?.close();
          s.shots.delete(old);
        }
        changed();
      })
      .catch(() => {})
      .finally(() => s.asked.delete(i));
  }

  return {
    /** Starts fetching a light before it is needed. @param {Shape} shape @param {number} time */
    fetch: (shape, time) => set(shape, time).whole,
    /** Unpacks the sides around an angle, so the first pull of a turn is already smooth. @param {Shape} shape @param {number} time @param {number} degrees */
    near(shape, time, degrees) {
      const s = set(shape, time);
      const side = sideAt(degrees);
      void s.whole.then(() => {
        for (let k = 0; k <= 9; k++)
          for (const i of [side - k, side + k]) unpack(s, (i + STEPS) % STEPS);
      });
    },
    /**
     * The best picture there is right now for an angle, and which side it shows.
     * @param {Shape} shape @param {number} time @param {number} degrees
     * @param {number} heading which way it is turning: -1, 0 or 1. At 0 the sharp picture is used.
     * @returns {{image: CanvasImageSource, side: number}|null}
     */
    at(shape, time, degrees, heading) {
      const side = sideAt(degrees);
      if (!heading && side % 2 === 0) {
        const sharp = picture(`turn/${shape}/${time}/${side}.webp`, changed);
        if (sharp.complete && sharp.naturalWidth) return { image: sharp, side };
      }
      const s = sets.get(`${shape}/${time}`);
      if (!s) return null;
      for (let k = 0; k < (heading ? 7 : 2); k++)
        unpack(s, (side + k * (heading || 1) + STEPS) % STEPS);
      for (let k = 0; k <= STEPS / 2; k++)
        for (const i of [side - k, side + k].map((x) => (x + STEPS) % STEPS)) {
          const shot = s.shots.get(i);
          if (!shot) {
            if (k < 13) unpack(s, i);
            continue;
          }
          // Keep the ones in use, so the oldest is always the least needed.
          s.shots.delete(i);
          s.shots.set(i, shot);
          return { image: shot, side: i };
        }
      return null;
    },
  };
}
