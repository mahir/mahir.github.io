/* Sketch · A sculpture, off its pedestal — the kit on the floor.
   At the first stops the kit's pieces lie on the floor beside your stack, the way Brancusi's lay around his studio.
   Pick one up and set it on your stack; it goes on top. The DOM kit stays as the keyboard path. */

export function createHandKit(K) {
  const { THREE, scene, pieceGeometry, physical, fade, clamp, lerp, smoothstep, C, blobTex } = K;
  const KIT = window.KIT || {};
  const TYPES = Object.keys(KIT);
  const group = new THREE.Group(); group.name = 'handkit'; scene.add(group);
  const items = new Map();
  // laid out in a loose arc to the right of the work, oldest forms nearest
  TYPES.forEach((t, i) => {
    const k = KIT[t], g = new THREE.Group(); g.userData.type = t;
    const holder = new THREE.Group(); g.add(holder);
    const mat = physical(k.mat); mat.transparent = true; mat.opacity = 0;
    const mesh = new THREE.Mesh(pieceGeometry(t, k.h, k.w, .4), mat); mesh.castShadow = true; mesh.customDepthMaterial = mat.userData.depth; holder.add(mesh);
    // a tall piece lies on its side, as it would on a studio floor
    const lie = k.h > 1.2; if (lie) { holder.rotation.z = Math.PI / 2; holder.position.set(k.h / 2, k.w * .9, 0); }
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, opacity: 0, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.position.y = .012; const bw = lie ? k.h * 1.3 : k.w * 3; blob.scale.set(bw, lie ? k.w * 3 : bw, 1); if (lie) blob.position.x = k.h / 2; g.add(blob);
    // a loose row on the floor in front of the stack and to its right
    g.userData.home = new THREE.Vector3(1.3 + i * .62, 0, 1.0 + (i % 2) * .55 - i * .08);
    g.rotation.y = lie ? -Math.PI / 2 + .25 : (i * 1.7) % 1 - .5;
    g.scale.setScalar(.88); g.visible = false; group.add(g);
    items.set(t, { g, holder, mat, blob, k, lie, hover: 0, w: 0 });
  });

  // the piece in hand: a copy that follows the pointer over the floor
  let carry = null, carryG = null, hoverT = null;
  const tmp = new THREE.Vector3();
  function setCarry(type, ground, over, y) {
    if (!type) { if (carryG) carryG.visible = false; carry = null; return; }
    if (!carryG || carryG.userData.type !== type) {
      if (carryG) group.remove(carryG);
      const k = KIT[type], mat = physical(k.mat); mat.transparent = true; mat.opacity = .85; mat.emissive.setRGB(1, .8, .55); mat.emissiveIntensity = .12;
      carryG = new THREE.Group(); carryG.userData.type = type; carryG.add(new THREE.Mesh(pieceGeometry(type, k.h, k.w, .4), mat)); group.add(carryG);
    }
    carry = { type, ground, over }; carryG.visible = !!ground;
    if (ground) { carryG.position.set(ground[0], y ?? .35, ground[1]); carryG.children[0].material.emissiveIntensity = over ? .35 : .12; }
  }

  function update(w, X) {
    group.visible = w > .002 || !!carry;
    for (const [t, it] of items) {
      it.hover = lerp(it.hover, hoverT === t ? 1 : 0, .25);
      const away = carry && carry.type === t ? .35 : 1; // the one you hold is still on the floor, faintly
      const rise = smoothstep(0, .8, w);
      it.g.visible = w > .002;
      it.g.position.copy(it.g.userData.home); it.g.position.x += X.workHalfW > .5 ? (X.workHalfW - .5) * 1.4 : 0;
      it.holder.scale.y = it.lie ? 1 : Math.max(.001, rise); it.holder.position.y = it.lie ? it.k.w * .9 * rise : 0;
      fade(it.mat, smoothstep(0, .5, w) * away, .5); it.mat.userData.u.uShadow.value = it.mat.opacity;
      it.mat.emissive.setRGB(1, .8, .55); it.mat.emissiveIntensity = it.hover * .18;
      it.blob.material.opacity = w * .55 * away;
    }
    group.updateMatrixWorld(true);
    // where each piece is on screen, for the hint
    const out = [];
    if (w > .3) for (const [t, it] of items) { it.g.localToWorld(tmp.set(it.lie ? it.k.h / 2 : 0, 0, 0)); tmp.project(X.camera); out.push({ type: t, u: (tmp.x + 1) / 2, v: (1 - tmp.y) / 2, a: w, hover: it.hover }); }
    return out;
  }

  const ray = new THREE.Raycaster();
  function pick(ndc, camera) {
    if (!group.visible) return null;
    // the pieces are small: a near miss still counts
    const objs = [...items.values()].filter(it => it.g.visible && it.mat.opacity > .3).map(it => it.holder), d = .018;
    for (const [dx, dy] of [[0, 0], [d, 0], [-d, 0], [0, d], [0, -d]]) {
      ray.setFromCamera(new THREE.Vector2(ndc.x + dx, ndc.y + dy), camera);
      for (const h of ray.intersectObjects(objs, true)) { let o = h.object; while (o && !o.userData.type) o = o.parent; if (o) return o.userData.type; }
    }
    return null;
  }
  return { group, update, pick, setHover: t => { hoverT = t; }, setCarry };
}
