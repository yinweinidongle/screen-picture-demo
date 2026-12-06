import * as T from 'three';

// Capture the actual concrete, machinery and banks beneath the water. Only the
// primary camera can use its depth buffer; reflection cameras use the cube probe.
export function createWaterOptics(renderer, scene, camera, surfaces) {
  const solids = new T.WebGLRenderTarget(1, 1, {
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
    depthBuffer: true,
  });
  solids.depthTexture = new T.DepthTexture(1, 1, T.UnsignedIntType);
  const probeTarget = new T.WebGLCubeRenderTarget(128, {
    generateMipmaps: true,
    minFilter: T.LinearMipmapLinearFilter,
  });
  const probe = new T.CubeCamera(0.6, 4200, probeTarget);
  probe.position.set(-4, 6.8, 55);
  const matrix = new T.Matrix4(),
    inverse = new T.Matrix4(),
    texel = new T.Vector2(1, 1),
    lastEye = new T.Vector3(1e6, 0, 0),
    lastRotation = new T.Quaternion();
  const shared = {
    opaqueScene: { value: solids.texture },
    opaqueDepth: { value: solids.depthTexture },
    opaqueMatrix: { value: matrix },
    opaqueInverse: { value: inverse },
    opaqueTexel: { value: texel },
    environmentMap: { value: probeTarget.texture },
    opticsReady: { value: 0 },
  };
  for (const surface of surfaces)
    surface.traverse((mesh) => {
      if (!mesh.material?.uniforms) return;
      Object.assign(mesh.material.uniforms, shared);
      const before = mesh.onBeforeRender;
      mesh.onBeforeRender = function (renderer, scene, eye, ...args) {
        shared.opticsReady.value = eye === camera ? 1 : 0;
        before.call(this, renderer, scene, eye, ...args);
      };
    });
  const oldVisibility = [];
  let last = -Infinity,
    lastFov = 0,
    lastEpoch = -1,
    probeAt = -Infinity;
  function capture(now, w, h, epoch, active) {
    const scale = Math.min(0.68, Math.sqrt(600000 / (w * h)));
    const rw = Math.max(1, Math.round(w * scale)),
      rh = Math.max(1, Math.round(h * scale));
    const resize = solids.width !== rw || solids.height !== rh;
    if (resize) {
      solids.setSize(rw, rh);
      texel.set(1 / rw, 1 / rh);
    }
    const moved =
      lastEye.distanceToSquared(camera.position) > 0.016 ||
      lastRotation.angleTo(camera.quaternion) > 0.0005 ||
      Math.abs(camera.fov - lastFov) > 0.02;
    // A second probe captures the decoded surface photographs and GLB once.
    const updateProbe = probeAt === -Infinity || (probeAt !== Infinity && now - probeAt > 1600);
    if (
      !updateProbe &&
      !resize &&
      lastEpoch === epoch &&
      (!active || now - last < (moved ? 42 : 330))
    )
      return;
    const oldTarget = renderer.getRenderTarget(),
      shadow = renderer.shadowMap.needsUpdate;
    for (const [i, s] of surfaces.entries()) {
      oldVisibility[i] = s.visible;
      s.visible = false;
    }
    try {
      camera.updateMatrixWorld();
      if (updateProbe) {
        probe.update(renderer, scene);
        probeAt = probeAt === -Infinity ? now : Infinity;
      }
      renderer.setRenderTarget(solids);
      renderer.render(scene, camera);
      matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      inverse.copy(matrix).invert();
      lastEye.copy(camera.position);
      lastRotation.copy(camera.quaternion);
      lastEpoch = epoch;
      lastFov = camera.fov;
      last = now;
    } finally {
      renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.needsUpdate = shadow;
      for (const [i, s] of surfaces.entries()) s.visible = oldVisibility[i];
    }
  }
  return {
    capture,
    dispose() {
      solids.dispose();
      probeTarget.dispose();
    },
  };
}
