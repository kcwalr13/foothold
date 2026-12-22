// The hand that paints the ground (paint.ts) away from the page, so that sliding the map never waits for it.
import { CHUNK, paintGround, type GroundDone, type GroundJob, type Land } from './paint';

const self_ = self as unknown as { onmessage: (e: MessageEvent<GroundJob>) => void; postMessage: (m: GroundDone, move: Transferable[]) => void };
let land: Land | null = null;
/** What is still to paint, the most wanted first: the page sends a new list whenever the view moves. */
let list: [number, number][] = [];
/** Every piece sent so far, in order. What the page had not had yet when it wrote a list is not painted twice. */
const sent: string[] = [];
let busy = false;

/** Paints down the list, looking up between two pieces for a newer one. */
function next(): void {
  const at = land && list.shift();
  busy = !!at;
  if (!at || !land) return;
  const [cx, cy] = at, x0 = cx * CHUNK, y0 = cy * CHUNK;
  const img = (paintGround(land, x0, y0, Math.min(CHUNK, land.w - x0), Math.min(CHUNK, land.h - y0)) as OffscreenCanvas).transferToImageBitmap();
  sent.push(`${cx},${cy}`);
  self_.postMessage({ cx, cy, img }, [img]);
  setTimeout(next, 0);
}

self_.onmessage = (e) => {
  const job = e.data;
  if ('land' in job) {
    land = job.land;
    return;
  }
  const coming = new Set(sent.slice(job.got));
  list = job.want.filter(([cx, cy]) => !coming.has(`${cx},${cy}`));
  if (!busy) next();
};
