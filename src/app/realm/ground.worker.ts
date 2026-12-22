// The hand that paints the ground (paint.ts) away from the page, so that sliding the map never waits for it.
import { CHUNK, paintGround, type GroundDone, type GroundJob, type Land } from './paint';

const self_ = self as unknown as { onmessage: (e: MessageEvent<GroundJob>) => void; postMessage: (m: GroundDone, move: Transferable[]) => void };
let land: Land | null = null;
self_.onmessage = (e) => {
  const job = e.data;
  if ('land' in job) {
    land = job.land;
    return;
  }
  if (!land) return;
  const { cx, cy } = job, x0 = cx * CHUNK, y0 = cy * CHUNK;
  const img = (paintGround(land, x0, y0, Math.min(CHUNK, land.w - x0), Math.min(CHUNK, land.h - y0)) as OffscreenCanvas).transferToImageBitmap();
  self_.postMessage({ cx, cy, img }, [img]);
};
