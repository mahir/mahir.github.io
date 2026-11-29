/* Sketch · A sculpture, off its pedestal — the studio.
   The first stops happen in a studio like Brancusi's at the impasse Ronsin: grey plaster, a skylight overhead,
   a shaft of daylight on the floor and the dust of carving turning in it. Drawn in code, not copied from a photograph. */

export function createStudio(K) {
  const { THREE, scene, C, glowTex } = K;
  const group = new THREE.Group(); group.name = 'studio'; scene.add(group);

  // the shaft: a soft cone of light from a skylight high to the left, landing beside the stack
  const top = new THREE.Vector3(-2.6, 11, -1.2), foot = new THREE.Vector3(.4, 0, .5);
  const len = top.distanceTo(foot);
  const shaftGeo = new THREE.CylinderGeometry(1.05, 1.7, len, 48, 1, true);
  const shaftMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
    uniforms: { op: { value: 0 }, col: { value: C('#fff1d6') } },
    vertexShader: `varying vec2 vUv; varying float vFace;
      void main() { vUv = uv; vec3 n = normalize(normalMatrix * normal); vec4 mv = modelViewMatrix * vec4(position, 1.);
        vFace = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform float op; uniform vec3 col; varying vec2 vUv; varying float vFace;
      void main() { float a = op * pow(vFace, 2.2) * smoothstep(0., .25, vUv.y) * (.35 + .65 * vUv.y) * smoothstep(1., .82, vUv.y);
        gl_FragColor = vec4(col * a, a); }`,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.position.copy(top).lerp(foot, .5);
  shaft.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), top.clone().sub(foot).normalize());
  shaft.renderOrder = 8; group.add(shaft);

  // dust in the light
  const N = 420, pos = new Float32Array(N * 3), seed = new Float32Array(N * 3);
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) { seed[i * 3] = rnd(); seed[i * 3 + 1] = rnd(); seed[i * 3 + 2] = rnd(); }
  const dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const dustMat = new THREE.PointsMaterial({ color: C('#fff4df'), map: glowTex, size: .075, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const dust = new THREE.Points(dustGeo, dustMat); dust.renderOrder = 9; group.add(dust);
  const axis = new THREE.Vector3(), p = new THREE.Vector3();

  function update(w, t, still) {
    group.visible = w > .005;
    if (!group.visible) return;
    shaftMat.uniforms.op.value = w * .42;
    dustMat.opacity = w;
    const tt = still ? 0 : t;
    for (let i = 0; i < N; i++) {
      const a = seed[i * 3], b = seed[i * 3 + 1], c = seed[i * 3 + 2];
      // each mote rides slowly up and down the shaft, turning around its axis
      const h = (a + tt * (.004 + c * .006)) % 1, k = h * .82 + .04;
      axis.copy(foot).lerp(top, k);
      const r = Math.sqrt(b) * (1.6 - .55 * k) * .85, ang = b * 40 + tt * (.05 + c * .1) * (c > .5 ? 1 : -1);
      p.set(axis.x + Math.cos(ang) * r, axis.y + Math.sin(tt * .3 + a * 20) * .05, axis.z + Math.sin(ang) * r);
      pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z;
    }
    dustGeo.attributes.position.needsUpdate = true;
  }
  return { update };
}
