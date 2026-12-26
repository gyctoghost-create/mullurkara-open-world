export class NavigationSystem {
  constructor(roadsData, poisData) {
    this.roads = roadsData?.roads || []; this.pois = poisData?.pois || [];
    this.nodes = new Map(); this.nodeList = [];
    this.destination = null; this.activeRoute = []; this.activeRouteDistM = 0; this.isDirect = false;
    this._build();
  }
  _build() {
    const add = (id, x, z) => { let n = this.nodes.get(id); if (!n) { n = { id, x, z, edges: [] }; this.nodes.set(id, n); this.nodeList.push(n); } return n; };
    for (const r of this.roads) {
      if (!r.d || !r.n || r.n.length < 2) continue;
      const wf = r.hw === 'primary' || r.hw === 'trunk' ? 0.85 : r.hw === 'secondary' ? 0.92 : r.hw === 'track' ? 1.6 : 1.05;
      for (let i = 0; i < r.n.length - 1; i++) {
        const pa = r.p[i], pb = r.p[i+1]; if (!pa || !pb) continue;
        const dist = Math.hypot(pb[0]-pa[0], pb[1]-pa[1]); if (dist < 0.05) continue;
        const na = add(r.n[i], pa[0], pa[1]), nb = add(r.n[i+1], pb[0], pb[1]);
        na.edges.push({ to: r.n[i+1], dist, cost: dist * wf });
        if (!r.ow) nb.edges.push({ to: r.n[i], dist, cost: dist * wf });
      }
    }
  }
  findNearest(x, z, maxD = 600) {
    let best = null, bs = maxD * maxD;
    for (const n of this.nodeList) { const d = (n.x-x)**2 + (n.z-z)**2; if (d < bs) { bs = d; best = n; } }
    return best;
  }
  searchPois(query, px, pz, limit = 50) {
    const q = (query || '').trim().toLowerCase();
    return this.pois
      .filter((p) => !q || p.name.toLowerCase().includes(q) || (p.ml && p.ml.toLowerCase().includes(q)) || p.cat.toLowerCase().includes(q) || (p.sub && p.sub.toLowerCase().includes(q)))
      .map((p) => ({ ...p, distM: Math.hypot(p.x - px, p.z - pz) }))
      .sort((a, b) => (a.unnamed ? 1 : 0) - (b.unnamed ? 1 : 0) || a.distM - b.distM)
      .slice(0, limit);
  }
  setDestination(target, sx, sz) {
    this.destination = target;
    if (!target) { this.activeRoute = []; this.activeRouteDistM = 0; this.isDirect = false; return; }
    const res = this.computeRoute(sx, sz, target.x, target.z);
    this.activeRoute = res.points; this.activeRouteDistM = res.distanceM; this.isDirect = res.isDirect;
  }
  clearDestination() { this.setDestination(null, 0, 0); }
  computeRoute(sx, sz, ex, ez) {
    const sn = this.findNearest(sx, sz), en = this.findNearest(ex, ez);
    if (!sn || !en || sn.id === en.id) return { points: [{x:sx,z:sz},{x:ex,z:ez}], distanceM: Math.hypot(ex-sx,ez-sz), isDirect: true };
    const dist = new Map([[sn.id, 0]]), rd = new Map([[sn.id, 0]]), prev = new Map(), heap = [{ id: sn.id, f: 0 }];
    const push = (it) => { heap.push(it); let i = heap.length-1; while (i>0) { const p=(i-1)>>1; if (heap[p].f<=heap[i].f) break; [heap[p],heap[i]]=[heap[i],heap[p]]; i=p; } };
    const pop = () => { const top=heap[0], last=heap.pop(); if (heap.length) { heap[0]=last; let i=0; while (true) { let s=i,l=i*2+1,r=i*2+2; if (l<heap.length&&heap[l].f<heap[s].f) s=l; if (r<heap.length&&heap[r].f<heap[s].f) s=r; if (s===i) break; [heap[i],heap[s]]=[heap[s],heap[i]]; i=s; } } return top; };
    let found = false, steps = 0;
    while (heap.length && steps++ < 45000) {
      const c = pop(); if (c.id === en.id) { found = true; break; }
      const cd = dist.get(c.id); if (c.f > cd + 1e-6) continue;
      for (const e of this.nodes.get(c.id).edges) {
        const nd = cd + e.cost;
        if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); rd.set(e.to, (rd.get(c.id)||0)+e.dist); prev.set(e.to, c.id); push({ id: e.to, f: nd }); }
      }
    }
    if (!found) return { points: [{x:sx,z:sz},{x:ex,z:ez}], distanceM: Math.hypot(ex-sx,ez-sz), isDirect: true };
    const pts = []; let id = en.id;
    while (id !== undefined) { const n = this.nodes.get(id); if (n) pts.push({x:n.x,z:n.z}); if (id === sn.id) break; id = prev.get(id); }
    pts.reverse(); pts.unshift({x:sx,z:sz}); pts.push({x:ex,z:ez});
    return { points: pts, distanceM: (rd.get(en.id)||0) + Math.hypot(sn.x-sx,sn.z-sz) + Math.hypot(ex-en.x,ez-en.z), isDirect: false };
  }
}