// The raindrops on the ground: they walk about by themselves, and one of them can be asked to speak.
import { makeDrop } from './drop.js';
import { ground } from './sky.js';
import { sfx } from './sfx.js';
export function troupe(root, kind = 'meadow') {
  const list = [], f = (x, z) => ground(x, z, kind);
  return {
    list, f, speaker: null, loud: .25,
    add(id, x, z, { s = 1, ry = 0 } = {}) { const g = makeDrop(id); g.scale.setScalar(s); g.position.set(x, f(x, z), z); g.rotation.y = ry; root.add(g); list.push(g); return g; },
    go(g, x, z, o = {}) { return g.userData.go(x, z, { f, land: () => sfx.hop(this.loud), ...o }); },
    update(dt, t) { for (const g of list) { g.userData.s.talk = g === this.speaker; g.userData.tick(dt, t); } },
  };
}
