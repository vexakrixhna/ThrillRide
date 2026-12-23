import * as T from "three";

export const V = (x, y, z) => new T.Vector3(x, y, z);
const pi = Math.PI;
const points = [];
const loops = [];

function add(x, y, z) {
  points.push(V(x, y, z));
}

// Adds control points for a vertical loop that exits 7 m to one side.
function loop(x, z, r) {
  const start = points.length;
  for (let i = 0; i <= 32; i++) {
    const t = i / 32,
      a = 2 * pi * t;
    add(
      x + r * Math.sin(a),
      3 + r * (1 - Math.cos(a)),
      z - 7 * t * t * (3 - 2 * t),
    );
  }
  loops.push([start, start + 32]);
}

const run = (list) => list.forEach((p) => add(...p));

// The first drop, then the front straight with its two loops.
run([[-58.9, 13, 4], [-55.9, 6.5, 12], [-43.95, 3.6, 17], [-32, 3, 18], [-28, 3, 18]]);
loop(-24, 18, 10.5);
run([[-20, 3, 11], [-14, 3.2, 11.4], [-3, 4, 14], [7, 3.3, 16.6], [14, 3, 17]]);
loop(18, 17, 8);
// The right-hand turn, the back straight with two hills, and the left turn.
run([
  [22, 3, 10], [29, 3.4, 9.6], [44.95, 5.5, 7], [58.9, 8, 0], [60.9, 9, -11],
  [54.9, 7.5, -22], [38.95, 6.5, -29], [22, 11, -32], [13, 19, -32.5],
  [5, 22, -32.5], [-4, 18, -32.5], [-13, 12, -32.5], [-21, 13, -32.5],
  [-29, 22, -32], [-40.95, 30.5, -29], [-52.9, 33, -23], [-58.9, 29.5, -14], [-60.9, 21.5, -4],
]);

export const path = new T.CatmullRomCurve3(points, true);
path.arcLengthDivisions = 4000;
export const length = path.getLength();

// Position and local axes at fraction u of the track length.
export function frame(u) {
  u = ((u % 1) + 1) % 1;
  const t = path.getUtoTmapping(u),
    index = t * points.length,
    p = path.getPoint(t),
    f = path.getTangent(t);
  const inside = loops.some(([a, b]) => index >= a && index <= b);
  const side = inside
    ? V(0, 0, 1).addScaledVector(f, -f.z).normalize()
    : f
        .clone()
        .cross(V(0, 1, 0))
        .normalize();
  const up = side.clone().cross(f),
    q = new T.Quaternion().setFromRotationMatrix(
      new T.Matrix4().makeBasis(f, up, side),
    );
  return { p, f, side, up, q, inside };
}
