import { tracerStyle, drawTracerSegment } from './utils/tracerUtils.js';

export const BAIZHAN_TRAILS = Object.freeze({
 normal: tracerStyle(0.94, 0.94, 0.74),
 splash: tracerStyle(1, 0.66, 0.10, 0.047),
 fire: tracerStyle(1, 0.18, 0.08, 0.042),
 slow: tracerStyle(0.12, 0.88, 1, 0.043),
 piercing: tracerStyle(0.82, 0.30, 1, 0.030),
});

export function drawBaizhanTracer(dimension, start, end, round) {
 return drawTracerSegment(dimension, start, end, BAIZHAN_TRAILS[round]);
}
