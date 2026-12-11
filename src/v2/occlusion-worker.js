// Runs in a dedicated worker. All inputs are snapshots from the main camera pass.
export function occlusionWorker(channel) {
  const planes = new Map(), geometry = new Map();
  let nearby = [], eye, frustum, epoch = -1, wide=false;
  // Each blocker is a single rendered triangle. A tile is only a lookup index.
  // Membership never authorizes hiding geometry across a gap between triangles.
  function prepare(raw) {
    const rects=new Map();
    for (let k = 0; k < raw.length; k += 12) {
      const [axis, d, front, side, source, first, ax, az, bx, bz, cx, cz] = raw.subarray(k, k + 12), u = (axis + 1) % 3, v = (axis + 2) % 3;
      const key = axis + ':' + d;
      let layer = planes.get(key);
      if (!layer) {
        layer = { axis, u, v, d, tiles: new Map() };
        planes.set(key, layer);
      }
      const winding = Math.sign((bx - ax) * (cz - az) - (bz - az) * (cx - ax));
      const edge = (x, z, j, l) => { const dx = j - x, dz = l - z, s = winding / Math.hypot(dx, dz), nx = -dz * s, nz = dx * s; return [nx, nz, -nx * x - nz * z - .035]; };
      const patch = { front, side, source, first, edges: [edge(ax, az, bx, bz), edge(bx, bz, cx, cz), edge(cx, cz, ax, az)] };
      if(wide){
       const lo=Math.min(ax,bx,cx),hi=Math.max(ax,bx,cx),bt=Math.min(az,bz,cz),tp=Math.max(az,bz,cz),bits=(x,z)=>(x===hi?1:0)+(z===tp?2:0);
       if(hi>lo&&tp>bt&&[ax,bx,cx].every(x=>x===lo||x===hi)&&[az,bz,cz].every(z=>z===bt||z===tp)){
        const ids=new Set([bits(ax,az),bits(bx,bz),bits(cx,cz)]);
        if(ids.size===3){const missing=[0,1,2,3].find(i=>!ids.has(i)),key=[axis,d,front,side,source,lo,hi,bt,tp].join('|');
         let slots=rects.get(key);if(!slots)rects.set(key,slots=[]);const other=slots[3^missing];
         if(other){const f=Math.min(other.first,first),last=Math.max(other.first,first)+3;
          const rect={front,side,source,first:f,last,edges:[[1,0,-lo-.035],[-1,0,hi-.035],[0,1,-bt-.035],[0,-1,tp-.035]]};
          for(let x=Math.floor(lo/6);x<=Math.floor(hi/6);x++){let zs=layer.tiles.get(x);if(!zs)layer.tiles.set(x,zs=new Map());for(let z=Math.floor(bt/6);z<=Math.floor(tp/6);z++){let bin=zs.get(z);if(!bin)zs.set(z,bin=[]);bin.push(rect);}}
          rects.delete(key);
         }else slots[missing]=patch;
        }
       }
      }
      for (let x = Math.floor(Math.min(ax, bx, cx) / 6); x <= Math.floor(Math.max(ax, bx, cx) / 6); x++) {
        let zs = layer.tiles.get(x);
        if (!zs) {
          zs = new Map();
          layer.tiles.set(x, zs);
        }
        for (let z = Math.floor(Math.min(az, bz, cz) / 6); z <= Math.floor(Math.max(az, bz, cz) / 6); z++) {
          let bin = zs.get(z);
          if (!bin) {
            bin = [];
            zs.set(z, bin);
          }
          bin.push(patch);
        }
      }
    }
  }
  function view(data) {
    epoch = data.epoch;
    eye = data.eye;
    frustum = data.frustum;
    nearby = [];
    for (const l of planes.values()) {
      const delta = eye[l.axis] - l.d, abs = Math.abs(delta);
      if (abs < .85 || abs > (wide?128:32))
        continue;
      l.sign = Math.sign(delta);
      l.min = abs - data.half;
      l.max = abs + data.half;
      l.half = data.half;
      nearby.push(l);
    }
    nearby.sort((a, b) => a.min - b.min);
  }
  const b = new Float64Array(6), mat = new Float64Array(16);
  function worldBox(boxes, j, m) {
    for (let i = 0; i < 3; i++) {
      let lo = m[12 + i], hi = lo;
      for (let k = 0; k < 3; k++) {
        const val = m[i + k * 4], x = val * boxes[j + k], y = val * boxes[j + k + 3];
        lo += Math.min(x, y);
        hi += Math.max(x, y);
      }
      b[i] = lo;
      b[i + 3] = hi;
    }
  }
  function outside() {
    for (const p of frustum)
      if (p[0] * b[p[0] > 0 ? 3 : 0] + p[1] * b[p[1] > 0 ? 4 : 1] + p[2] * b[p[2] > 0 ? 5 : 2] + p[3] < -.05)
        return true;
    return false;
  }
  // At the blocker plane, the ray from eye E to target B is their weighted
  // average. Bound each edge at the whole eye cell and at the whole target
  // box. The lower bound of the weighted sum must be positive on all edges.
  function hiddenBox(scope, witness) {
    for (const l of nearby) {
      const { axis: h, u, v, d, sign } = l, near = sign > 0 ? d - b[h + 3] : b[h] - d;
      if (!(near > .08))
        continue;
      const far = sign > 0 ? d - b[h] : b[h + 3] - d;
      const weight = (eye[h] - d) / (eye[h] - (b[h] + b[h + 3]) * .5), eu = eye[u], ev = eye[v];
      const tile = l.tiles.get(Math.floor((eu + weight * ((b[u] + b[u + 3]) * .5 - eu)) / 6))?.get(Math.floor((ev + weight * ((b[v] + b[v + 3]) * .5 - ev)) / 6));
      if (!tile)
        continue;
      for (const t of tile) {
        if (t.side === 0 && t.front * sign < 0 || t.side === 1 && t.front * sign > 0)
          continue;
        const ranges = scope.get(t.source);
        if (!ranges)
          continue;
        let on = false;
        for (let j = 0; j < ranges.length; j += 2)
          if (ranges[j] <= t.first && ranges[j + 1] >= (t.last??t.first+3)) {
            on = true;
            break;
          }
        if (!on)
          continue;
        let inside = true;
        for (const [nx, nz, k] of t.edges) {
          const fe = nx * eu + nz * ev + k - l.half * (Math.abs(nx) + Math.abs(nz)), fb = nx * b[u + (nx >= 0 ? 0 : 3)] + nz * b[v + (nz >= 0 ? 0 : 3)] + k;
          if (!((fe < 0 ? far : near) * fe + (fb < 0 ? l.max : l.min) * fb > 0)) {
            inside = false;
            break;
          }
        }
        if (inside) {
          witness.add(t);
          return true;
        }
      }
    }
    return false;
  }
  function affine(matrix, start) { return matrix[start + 3] === 0 && matrix[start + 7] === 0 && matrix[start + 11] === 0 && matrix[start + 15] === 1; }
  function test(job, scope) {
    const tree = geometry.get(job.geo), witness = new Set();
    if (!tree)
      return null;
    function visit(node, lo, width, world) {
      const j = node * 6;
      if (lo >= job.end || lo + width <= job.first || tree.boxes[j] === Infinity)
        return true;
      worldBox(tree.boxes, j, world);
      if(job.pad)for(let i=0;i<3;i++){b[i]-=job.pad;b[i+3]+=job.pad;}
      if (outside() || hiddenBox(scope, witness))
        return true;
      if (node >= tree.leaves)
        return false;
      const half = width / 2;
      return visit(node * 2, lo, half, world) && visit(node * 2 + 1, lo + half, half, world);
    }
    const w = job.world, a = job.slots;
    if (!affine(w, 0))
      return null;
    for (let i = 0; i < (a ? a.length / 16 : 1); i++) {
      if (a) {
        if (!affine(a, i * 16))
          return null;
        for (let col = 0; col < 4; col++)
          for (let r = 0; r < 4; r++) {
            const j = i * 16 + col * 4;
            mat[col * 4 + r] = w[r] * a[j] + w[4 + r] * a[j + 1] + w[8 + r] * a[j + 2] + w[12 + r] * a[j + 3];
          }
      }
      if (!visit(1, 0, tree.leaves * tree.stride, a ? mat : w))
        return null;
    }
    // Many covered leaves can use the same floor. Store one conservative
    // requirement per active submitted range, then validate it on the main thread.
    const required = new Map();
    for (const t of witness) {
      const ranges = scope.get(t.source);
      for (let j = 0; j < ranges.length; j += 2)
        if (ranges[j] <= t.first && ranges[j + 1] >= (t.last??t.first+3)) {
          const key = t.source + ':' + j;
          let pair = required.get(key);
          if (!pair) {
            pair = [t.source, t.first, t.last??t.first+3];
            required.set(key, pair);
          }
          else {
            pair[1] = Math.min(pair[1], t.first);
            pair[2] = Math.max(pair[2], t.last??t.first+3);
          }
          break;
        }
    }
    return [...required.values()].flat();
  }
  // ---- Block masks (view-clip.js), in a second instance of this worker (role 'masks'). For an eye region (a box of
  // half-size `half` round `eye`) and a blocker scope (the index ranges of the band merges shown, floor-occlusion.js),
  // one flag per node of a merged draw's tree from its 1,024-triangle nodes up: 1 every eye in the region sees none of
  // it, 0 not proved, 2 its children differ. A node is hidden when, on one blocker plane between the region and its box,
  // the box of every crossing of a ray from the region to the box (MARGIN wider) lies inside one fused region: blocker
  // triangles of one draw (`fuse`: the same arrays, material and matrix) that face the region and are in the scope,
  // joined only across edges two of them share exactly, one on each side. Such an edge is drawn without a crack (the
  // same vertices, the same program), so the union of a fused region is solid inside its boundary edges (any other edge);
  // the box of crossings is inside it when its centre is in one of its triangles and no boundary edge touches it.
  // Every ray to the node then passes through that blocker first, at least NEAR_BOX metres before the node, so no sample
  // of the node reaches the picture while the blocker is drawn. Measured 2026-12-05 (1920x1080, 1,024-triangle nodes):
  // 2.5 of 5.0 million deck-kind triangles at the Deck 16 gaming lounge, 2.2 at the Deck 15 Quiet Grove, against 1.2-1.4
  // for one triangle covering the box alone (the floors' test above): the floors and ceilings are many triangles.
  const TILE = 2, MARGIN = .035, NEAR_BOX = .08, PLANE_MIN = .6, PLANE_MAX = 32, SPAN = 1024 * 3;
  let mraw = null, mfuse = null, mByAxis = null, mscope = new Map(), mscopeId = -1;
  const mtrees = new Map();
  function prepareMasks(raw, fuse) {
    mraw = raw;
    mfuse = fuse;
    const planes = new Map();
    for (let k = 0; k < raw.length; k += 12) {
      const key = raw[k] + ':' + raw[k + 1];
      let p = planes.get(key);
      if (!p)
        planes.set(key, p = { h: raw[k], d: raw[k + 1], rows: [], regions: [null, null] });
      p.rows.push(k);
    }
    mByAxis = [[], [], []];
    for (const p of planes.values())
      mByAxis[p.h].push(p);
    for (const a of mByAxis)
      a.sort((x, y) => x.d - y.d);
  }
  const shownRow = (rows, first) => {
    for (let j = 0; j < rows.length; j += 2)
      if (rows[j] <= first && rows[j + 1] >= first + 3)
        return true;
    return false;
  };
  // The fused regions of plane p seen from side `sign`, for the current scope: per draw, its triangles, its boundary
  // edges, and both by TILE-metre tile. Kept through a new scope while the plane's rows in it are the same ones.
  function regionsOf(p, sign) {
    let r = p.regions[sign > 0 ? 0 : 1];
    if (r && r.scope === mscopeId)
      return r;
    const used = [];
    for (const k of p.rows) {
      const front = mraw[k + 2], side = mraw[k + 3];
      if (side === 0 && front * sign <= 0 || side === 1 && front * sign >= 0)
        continue;
      const rows = mscope.get(mraw[k + 4]);
      if (rows && shownRow(rows, mraw[k + 5]))
        used.push(k);
    }
    if (r && r.used.length === used.length && r.used.every((k, i) => k === used[i])) {
      r.scope = mscopeId;
      return r;
    }
    const groups = new Map(), bb = [Infinity, Infinity, -Infinity, -Infinity];
    for (const k of used) {
      const fuse = mfuse[mraw[k + 4]];
      let g = groups.get(fuse);
      if (!g)
        groups.set(fuse, g = { tris: [], edges: new Map(), boundary: [] });
      const t = mraw.subarray(k + 6, k + 12);
      g.tris.push(t);
      for (let e = 0; e < 3; e++) {
        let px = t[e * 2], py = t[e * 2 + 1], qx = t[(e + 1) % 3 * 2], qy = t[(e + 1) % 3 * 2 + 1];
        const rx = t[(e + 2) % 3 * 2], ry = t[(e + 2) % 3 * 2 + 1];
        if (qx < px || qx === px && qy < py) {
          [px, qx] = [qx, px];
          [py, qy] = [qy, py];
        }
        // Which side of the edge (from its lower end) the triangle lies on.
        const s = Math.sign((qx - px) * (ry - py) - (qy - py) * (rx - px)), ek = px + ',' + py + ',' + qx + ',' + qy;
        let E = g.edges.get(ek);
        if (!E)
          g.edges.set(ek, E = { p: [px, py, qx, qy], n: 0, s1: 0, s2: 0 });
        if (++E.n === 1)
          E.s1 = s;
        else
          E.s2 = s;
      }
      for (let i = 0; i < 6; i += 2) {
        bb[0] = Math.min(bb[0], t[i]);
        bb[1] = Math.min(bb[1], t[i + 1]);
        bb[2] = Math.max(bb[2], t[i]);
        bb[3] = Math.max(bb[3], t[i + 1]);
      }
    }
    const tTiles = new Map(), eTiles = new Map(), cell = n => Math.floor(n / TILE);
    for (const g of groups.values()) {
      // Inside a fused region only where exactly two of its triangles share the edge, one on each side.
      for (const E of g.edges.values())
        if (!(E.n === 2 && E.s1 * E.s2 < 0))
          g.boundary.push(E.p);
      g.edges = null;
      for (const t of g.tris)
        for (let x = cell(Math.min(t[0], t[2], t[4])); x <= cell(Math.max(t[0], t[2], t[4])); x++)
          for (let y = cell(Math.min(t[1], t[3], t[5])); y <= cell(Math.max(t[1], t[3], t[5])); y++) {
            const k = x * 65536 + y;
            let l = tTiles.get(k);
            if (!l)
              tTiles.set(k, l = []);
            l.push(g, t);
          }
      for (const e of g.boundary)
        for (let x = cell(Math.min(e[0], e[2])); x <= cell(Math.max(e[0], e[2])); x++)
          for (let y = cell(Math.min(e[1], e[3])); y <= cell(Math.max(e[1], e[3])); y++) {
            const k = x * 65536 + y;
            let m = eTiles.get(k);
            if (!m)
              eTiles.set(k, m = new Map());
            let l = m.get(g);
            if (!l)
              m.set(g, l = []);
            l.push(e);
          }
    }
    p.regions[sign > 0 ? 0 : 1] = r = { bb, tTiles, eTiles, empty: !groups.size, used, scope: mscopeId };
    return r;
  }
  const inTriangle = (t, x, y) => {
    const d1 = (t[2] - t[0]) * (y - t[1]) - (t[3] - t[1]) * (x - t[0]), d2 = (t[4] - t[2]) * (y - t[3]) - (t[5] - t[3]) * (x - t[2]), d3 = (t[0] - t[4]) * (y - t[5]) - (t[1] - t[5]) * (x - t[4]);
    return d1 >= 0 && d2 >= 0 && d3 >= 0 || d1 <= 0 && d2 <= 0 && d3 <= 0;
  };
  // Whether segment e meets the closed rectangle (Liang-Barsky).
  function touches(e, x0, y0, x1, y1) {
    let t0 = 0, t1 = 1;
    const dx = e[2] - e[0], dy = e[3] - e[1];
    for (const [q, s] of [[-dx, e[0] - x0], [dx, x1 - e[0]], [-dy, e[1] - y0], [dy, y1 - e[1]]]) {
      if (q === 0) {
        if (s < 0)
          return false;
        continue;
      }
      const t = s / q;
      if (q < 0) {
        if (t > t1)
          return false;
        if (t > t0)
          t0 = t;
      }
      else {
        if (t < t0)
          return false;
        if (t < t1)
          t1 = t;
      }
    }
    return t0 <= t1;
  }
  function covered(r, x0, y0, x1, y1) {
    if (r.empty || x0 < r.bb[0] || y0 < r.bb[1] || x1 > r.bb[2] || y1 > r.bb[3])
      return false;
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, l = r.tTiles.get(Math.floor(cx / TILE) * 65536 + Math.floor(cy / TILE));
    if (!l)
      return false;
    const tried = new Set();
    for (let j = 0; j < l.length; j += 2) {
      const g = l[j];
      if (tried.has(g) || !inTriangle(l[j + 1], cx, cy))
        continue;
      tried.add(g);
      let crossed = false;
      for (let x = Math.floor(x0 / TILE); x <= Math.floor(x1 / TILE) && !crossed; x++)
        for (let y = Math.floor(y0 / TILE); y <= Math.floor(y1 / TILE) && !crossed; y++) {
          const es = r.eTiles.get(x * 65536 + y)?.get(g);
          if (es)
            for (const e of es)
              if (touches(e, x0, y0, x1, y1)) {
                crossed = true;
                break;
              }
        }
      if (!crossed)
        return true;
    }
    return false;
  }
  const lower = (a, x) => {
    let lo = 0, hi = a.length;
    while (lo < hi) {
      const m = (lo + hi) >> 1;
      if (a[m].d < x)
        lo = m + 1;
      else
        hi = m;
    }
    return lo;
  };
  // The world box b (from worldBox) seen from the region round `at`: hidden behind one fused region, nearest plane first.
  function hiddenFrom(at, half) {
    for (let h = 0; h < 3; h++) {
      const planes = mByAxis[h], u = (h + 1) % 3, v = (h + 2) % 3;
      if (!planes.length)
        continue;
      // Planes below the region with the box below them (nearest first), then planes above with the box above them.
      for (const down of [true, false]) {
        let i0, i1;
        if (down) {
          i0 = lower(planes, b[h + 3] + NEAR_BOX);
          i1 = lower(planes, at[h] - half - PLANE_MIN + 1e-9);
        }
        else {
          i0 = lower(planes, at[h] + half + PLANE_MIN);
          i1 = lower(planes, b[h] - NEAR_BOX);
        }
        for (let j = i0; j < i1; j++) {
          const p = planes[down ? i1 - 1 - (j - i0) : j], abs = Math.abs(at[h] - p.d), sign = down ? 1 : -1;
          const amin = abs - half, amax = abs + half;
          if (!(amin >= PLANE_MIN) || amax > PLANE_MAX)
            continue;
          const near = down ? p.d - b[h + 3] : b[h] - p.d, far = down ? p.d - b[h] : b[h + 3] - p.d;
          if (!(near > NEAR_BOX))
            continue;
          // A crossing is the weighted mean of an eye point and a box point, the box's weight t = a / (a + c) for an
          // eye a and a box point c metres from the plane: the extremes of each axis at the extremes of t.
          const tlo = amin / (amin + far), thi = amax / (amax + near);
          const span = (lo, hi, blo, bhi, out) => {
            out[0] = Math.min(lo + tlo * (blo - lo), lo + thi * (blo - lo)) - MARGIN;
            out[1] = Math.max(hi + tlo * (bhi - hi), hi + thi * (bhi - hi)) + MARGIN;
          };
          span(at[u] - half, at[u] + half, b[u], b[u + 3], su);
          span(at[v] - half, at[v] + half, b[v], b[v + 3], sv);
          if (covered(regionsOf(p, sign), su[0], sv[0], su[1], sv[1]))
            return true;
        }
      }
    }
    return false;
  }
  const su = [0, 0], sv = [0, 0];
  // Flags for one tree under world matrix `world`, or null. Top down: a node hidden behind a plane has every node inside
  // its box hidden behind it too (a smaller box farther past the plane: its crossings lie inside the larger box's), so
  // its subtree is marked without a test, as testing each would mark it.
  function maskOf(job, at, half) {
    const tree = mtrees.get(job.tree);
    if (!tree || !affine(job.world, 0))
      return null;
    const n = tree.blocks, flags = new Uint8Array(2 * n);
    const fill = (node, value) => {
      for (let lo = node, hi = node; lo < 2 * n; lo *= 2, hi = hi * 2 + 1)
        flags.fill(value, lo, hi + 1);
      return value;
    };
    const visit = node => {
      // An empty box: no triangles under it.
      if (tree.boxes[node * 6] === Infinity)
        return fill(node, 1);
      worldBox(tree.boxes, node * 6, job.world);
      if (hiddenFrom(at, half))
        return fill(node, 1);
      if (node >= n)
        return flags[node] = 0;
      const x = visit(node * 2), y = visit(node * 2 + 1);
      return flags[node] = x === y && x !== 2 ? x : 2;
    };
    visit(1);
    return flags;
  }
  function masks(data) {
    for (const t of data.trees || [])
      mtrees.set(t.id, t);
    for (const id of data.retired || [])
      mtrees.delete(id);
    // Every job is answered, null where nothing is proved (a scope other than the last one sent: asked again).
    const started = performance.now(), answers = [], transfer = [], current = data.scope === mscopeId && !!mByAxis;
    for (const job of data.jobs || []) {
      const flags = current ? maskOf(job, data.eye, data.half) : null;
      answers.push([job.id, job.ticket, flags]);
      if (flags)
        transfer.push(flags.buffer);
    }
    channel.postMessage({ masks: answers, scope: data.scope, eye: data.eye, half: data.half, ms: performance.now() - started }, transfer);
  }
  channel.onmessage = ({ data }) => {
    if (data.anchors && data.role === 'masks') {
      prepareMasks(data.anchors, data.fuse);
      channel.postMessage({ ready: true });
      return;
    }
    if (data.blockerScope) {
      mscope = new Map();
      const r = data.blockerScope.ranges;
      for (let i = 0; i < r.length; i += 3) {
        let rows = mscope.get(r[i]);
        if (!rows)
          mscope.set(r[i], rows = []);
        rows.push(r[i + 1], r[i + 2]);
      }
      mscopeId = data.blockerScope.id;
      return;
    }
    if (data.masks) {
      masks(data);
      return;
    }
    if (data.anchors) {
      wide=data.guideWalls===true;prepare(data.anchors);
      channel.postMessage({ ready: true });
      return;
    }
    if (data.view && data.view.epoch !== epoch)
      view(data.view);
    for (const g of data.trees)
      geometry.set(g.id, g);
    const scope = new Map(), answers = [];
    let previous = 0;
    for (const job of data.jobs) {
      while (previous < job.scope) {
        const id = data.scope[previous++], first = data.scope[previous++], end = data.scope[previous++];
        let rows = scope.get(id);
        if (!rows) {
          rows = [];
          scope.set(id, rows);
        }
        rows.push(first, end);
      }
      answers.push([job.id, job.version, test(job, scope)]);
    }
    for (const id of data.retired || [])
      geometry.delete(id);
    channel.postMessage({ epoch, answers });
  };
}
