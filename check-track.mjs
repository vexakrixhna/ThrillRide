// Checks the track: total length, and orientation change between neighbouring samples.
import { frame, length } from "./src/track.js";

const N = 10000;
let worst = 0, at = 0, low = Infinity, high = -Infinity;
let previous = frame(0);
for (let i = 1; i <= N; i++) {
  const next = frame(i / N);
  const angle = (previous.q.angleTo(next.q) * 180) / Math.PI;
  if (angle > worst) [worst, at] = [angle, i / N];
  low = Math.min(low, next.p.y);
  high = Math.max(high, next.p.y);
  previous = next;
}
console.log(`length ${length.toFixed(1)} m, height ${low.toFixed(1)} to ${high.toFixed(1)} m`);
console.log(`largest orientation change ${worst.toFixed(3)} degrees at ${at.toFixed(4)}`);
if (worst >= 0.8) process.exit(1);
