// People who run have to look like joggers: a small bounce, knees that never lock in the air, heels that come up behind, feet that stay where they land.
// The figures are those of an ordinary person at about 11 km/h.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { solve, stride, NB } from '../src/people/pose.js';
const N = 200,
  deg = 180 / Math.PI;
for (const [id, v] of [
  ['runner_man', 3.1],
  ['runner_woman', 2.95],
  ['runner_man', 2.2],
])
  test(`${id} at ${v} m/s runs and does not gallop`, () => {
    const b = JSON.parse(readFileSync(`public/data/people/${id}.json`)),
      out = new Float32Array(NB * 12),
      S = stride(v, b.H, 1),
      K = b.H / 1.75,
      F = [];
    for (let n = 0; n < N; n++) {
      solve(b, { ph: n / N, v, scale: 1, go: 1, run: 1, t: 0, seed: 0.3, gait: 1 }, out);
      const at = (i) =>
        [0, 1, 2].map((r) => {
          const q = i * 12 + r * 4,
            J = b.J[i];
          return out[q] * J[0] + out[q + 1] * J[1] + out[q + 2] * J[2] + out[q + 3];
        });
      const leg = (i) => {
        const h = at(i),
          k = at(i + 1),
          a = at(i + 2),
          th = Math.atan2(h[2] - k[2], h[1] - k[1]),
          sh = Math.atan2(k[2] - a[2], k[1] - a[1]);
        return { th: th * deg, knee: (th - sh) * deg, z: h[2] - a[2], y: a[1], ball: at(i + 3) };
      };
      F.push({ hip: at(0)[1], L: leg(14), R: leg(18), wrist: at(13), head: at(5) });
    }
    const span = (f) => {
        const q = F.map(f);
        return Math.max(...q) - Math.min(...q);
      },
      near = (x, a, b, what) => assert.ok(x >= a && x <= b, `${what}: ${x.toFixed(3)}, wanted ${a} to ${b}`);
    near((v / S) * 120, 145, 178, 'steps a minute');
    near(span((f) => f.hip) / K, 0.05, 0.11, 'bounce of the hips');
    near(span((f) => f.head[1]) / K, 0.04, 0.12, 'bounce of the head');
    near(Math.max(...F.map((f) => f.L.th)), 28, 50, 'thigh forwards');
    near(Math.min(...F.map((f) => f.L.th)), -32, -8, 'thigh backwards');
    near(Math.min(...F.map((f) => f.L.knee)), 8, 25, 'straightest knee');
    near(Math.max(...F.map((f) => f.L.knee)), 75, 110, 'most bent knee');
    const up = F.reduce((a, f) => (f.L.y > a.L.y ? f : a));
    assert.ok(up.L.z < -0.1, 'the heel comes up behind, not under the knee');
    assert.ok(
      F.every((f) => f.wrist[1] < f.head[1] - 0.12 * K),
      'no fist in the face',
    );
    let jolt = 0;
    for (let n = 0; n < N; n++) {
      const a = F[n],
        b = F[(n + 1) % N],
        c = F[(n + 2) % N];
      jolt = Math.max(jolt, Math.abs(a.hip - 2 * b.hip + c.hip));
    }
    assert.ok(jolt < 0.0004, `the hips move without a jolt: ${jolt.toFixed(5)}`);
    const low = Math.min(...F.map((f) => f.L.ball[1])),
      on = F.map((f, n) => [n, f]).filter(([n, f]) => n > N * 0.02 && f.L.ball[1] < low + 0.004 && n < N / 2);
    near(on.length / N, 0.2, 0.4, 'share of the time on the ground');
    const p = on.map(([n, f]) => f.L.ball[2] - (n / N) * S);
    near(Math.max(...p) - Math.min(...p), 0, 0.02, 'slide of a foot on the ground');
  });
test('a walk can blend continuously into a run', () => {
  const b = JSON.parse(readFileSync('public/data/people/runner_woman.json'));
  for (const ph of [0, 0.17, 0.43, 0.74]) {
    let last;
    for (let i = 0; i <= 100; i++) {
      const out = new Float32Array(NB * 12);
      solve(b, { ph, v: 2.1, scale: 1, go: 1, run: i / 100, t: 1, seed: 0.3, gait: 1 }, out);
      assert.ok(out.every(Number.isFinite));
      if (last)
        assert.ok(
          out.every((x, j) => Math.abs(x - last[j]) < 0.12),
          'no sudden pose change',
        );
      last = out;
    }
  }
});
