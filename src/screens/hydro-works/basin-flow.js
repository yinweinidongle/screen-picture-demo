import { DataTexture, LinearFilter, RGBAFormat, UnsignedByteType } from 'three';

// Cell centres lie on a 1 m grid. The extra ring supplies boundary samples and
// is not uploaded. RG = vx,vz in m/s, decoded as (rg*255-128)*(12/127).
// B = entrained air and A = buoyant surface foam, both in [0,1].
const X0 = -38,
  Z0 = 44,
  W = 67,
  H = 81;
const PITCH = W + 2,
  SIZE = PITCH * (H + 2);
const STEP = 1 / 12,
  MAX_SPEED = 12;
const dividers = [-27, -12, 3, 18];
const blocks = [-24, -17, -10, -3, 4, 11, 18];

function obstacle(x, z) {
  if (z < 66.5 && dividers.some((w) => Math.abs(x - w) < 0.83)) return true;
  if (z >= 65.2 && z < 68.3 && blocks.some((w) => Math.abs(x - w) <= 1.1)) return true;
  return x >= 23.15 && x <= 24.85 && z <= 72;
}

function jetSpeed(impact) {
  // The depth-averaged surface current mixes the ballistic jet with roughly
  // three metres of tailwater. It cannot exceed the incoming horizontal speed.
  return Math.min(11.4, impact.velocity * 0.8, impact.flow / (Math.max(1, impact.width) * 2.8));
}

function valid(impact) {
  return (
    impact &&
    impact.flow > 0.08 &&
    impact.width > 0 &&
    impact.velocity > 0 &&
    Number.isFinite(impact.x) &&
    Number.isFinite(impact.z) &&
    Number.isFinite(impact.flow + impact.width + impact.velocity)
  );
}

export function createBasinFlow() {
  const bytes = new Uint8Array(W * H * 4);
  const texture = new DataTexture(bytes, W, H, RGBAFormat, UnsignedByteType);
  texture.name = 'Stilling basin surface velocity, air and foam';
  texture.magFilter = texture.minFilter = LinearFilter;
  texture.generateMipmaps = false;
  const field = () => new Float32Array(SIZE);
  let u = field(),
    v = field(),
    air = field(),
    foam = field();
  let nextU = field(),
    nextV = field(),
    nextAir = field(),
    nextFoam = field();
  let pressure = field(),
    scratch = field();
  const divergence = field(),
    curl = field();
  const fluid = new Uint8Array(SIZE).fill(1),
    cells = [];
  const L = new Int32Array(SIZE),
    R = new Int32Array(SIZE),
    U = new Int32Array(SIZE),
    D = new Int32Array(SIZE);
  const weight = field();
  let last = NaN,
    credit = 0,
    active = false;

  for (let iz = 1; iz <= H; iz++)
    for (let ix = 1; ix <= W; ix++) {
      const i = iz * PITCH + ix;
      if (obstacle(X0 + ix - 0.5, Z0 + iz - 0.5)) fluid[i] = 0;
      else cells.push(i);
    }
  const wetCells = new Int32Array(cells);
  for (const i of wetCells) {
    L[i] = fluid[i - 1] ? i - 1 : i;
    R[i] = fluid[i + 1] ? i + 1 : i;
    U[i] = fluid[i - PITCH] ? i - PITCH : i;
    D[i] = fluid[i + PITCH] ? i + PITCH : i;
    weight[i] = 1 / (fluid[i - 1] + fluid[i + 1] + fluid[i - PITCH] + fluid[i + PITCH]);
  }

  function pack() {
    let alive = false;
    for (let z = 1; z <= H; z++)
      for (let x = 1; x <= W; x++) {
        const i = z * PITCH + x,
          j = ((z - 1) * W + x - 1) * 4;
        const sx = Math.round(128 + (u[i] * 127) / MAX_SPEED),
          sz = Math.round(128 + (v[i] * 127) / MAX_SPEED);
        const a = Math.round(255 * air[i]),
          f = Math.round(255 * foam[i]);
        bytes[j] = sx;
        bytes[j + 1] = sz;
        bytes[j + 2] = a;
        bytes[j + 3] = f;
        if (sx !== 128 || sz !== 128 || a || f) alive = true;
      }
    active = alive;
    texture.needsUpdate = true;
  }

  // A preset has a pre-existing discharge. Initialize its established plume in
  // one pass; ordinary gate changes only inject momentum at the impact footprint.
  function prime(impacts) {
    u.fill(0);
    v.fill(0);
    air.fill(0);
    foam.fill(0);
    pressure.fill(0);
    scratch.fill(0);
    for (const jet of impacts) {
      if (!valid(jet)) continue;
      const speed = jetSpeed(jet),
        dose = Math.min(1, Math.sqrt(jet.flow / 530));
      for (let z = 1; z <= H; z++) {
        const dz = Z0 + z - 0.5 - jet.z;
        if (dz < -2) continue;
        const down = Math.max(0, dz),
          halfWidth = Math.max(1, jet.width * 0.48) + Math.max(0, Z0 + z - 66) * 0.13;
        const fade = 1 / (1 + down * 0.019),
          entry = Math.min(1, (dz + 2) * 0.5);
        const age = down / (Math.max(0.55, speed) * fade);
        const aerated = dose * Math.exp(-age * 0.35),
          residue = dose * Math.exp(-age * 0.115);
        for (let x = 1; x <= W; x++) {
          const i = z * PITCH + x;
          if (!fluid[i]) continue;
          const offset = X0 + x - 0.5 - jet.x;
          if (Z0 + z - 0.5 < 66.5 && Math.abs(offset) >= 7.5) continue;
          const dx = offset / halfWidth;
          if (Math.abs(dx) > 2) continue;
          const q = Math.exp(-dx * dx * dx * dx * 1.25) * entry;
          v[i] = Math.min(11.4, v[i] + speed * fade * q);
          air[i] = Math.min(1, air[i] + aerated * q);
          foam[i] = Math.min(1, foam[i] + residue * q * 0.92);
        }
      }
    }
  }

  function inject(impacts, t) {
    for (const jet of impacts) {
      if (!valid(jet)) continue;
      const speed = jetSpeed(jet),
        halfWidth = Math.max(0.65, jet.width * 0.5);
      const strength = Math.min(1, Math.sqrt(jet.flow / 530));
      const x1 = Math.max(1, Math.floor(jet.x - halfWidth - X0)),
        x2 = Math.min(W, Math.ceil(jet.x + halfWidth - X0 + 1));
      const z1 = Math.max(1, Math.floor(jet.z - 2.5 - Z0)),
        z2 = Math.min(H, Math.ceil(jet.z + 3.5 - Z0 + 1));
      for (let z = z1; z <= z2; z++) {
        const dz = Z0 + z - 0.5 - jet.z,
          along = Math.max(0, 1 - Math.abs(dz - 0.3) / 3.2);
        const skew = 0.26 * Math.sin(t * 1.16 + jet.x * 0.84 - dz * 0.59);
        for (let x = x1; x <= x2; x++) {
          const i = z * PITCH + x;
          if (!fluid[i]) continue;
          const dx = (X0 + x - 0.5 - jet.x - skew) / halfWidth;
          const q = along * Math.max(0, 1 - dx * dx * dx * dx);
          if (q <= 0) continue;
          const coupling = q * 0.68;
          const transverse =
            speed * (0.065 * dx + 0.09 * Math.sin(dx * 4.9 + jet.x * 0.36 + t * 1.27));
          nextU[i] += (transverse - nextU[i]) * coupling;
          nextV[i] += (speed - nextV[i]) * coupling;
          nextAir[i] += (0.96 - nextAir[i]) * q * 0.55 * strength;
          nextFoam[i] += (0.91 - nextFoam[i]) * q * 0.26 * strength;
        }
      }
    }
  }

  function project() {
    for (let n = 0; n < wetCells.length; n++) {
      const i = wetCells[n];
      // Reflect normal velocity across submerged concrete. At the downstream
      // outlet, continue the exiting velocity into the ghost row.
      pressure[i] *= 0.7;
      divergence[i] =
        0.5 *
        ((R[i] === i ? -nextU[i] : nextU[R[i]]) -
          (L[i] === i ? -nextU[i] : nextU[L[i]]) +
          (D[i] === i ? -nextV[i] : i >= H * PITCH ? nextV[i] : nextV[D[i]]) -
          (U[i] === i ? -nextV[i] : nextV[U[i]]));
    }
    for (let pass = 0; pass < 7; pass++) {
      for (let n = 0; n < wetCells.length; n++) {
        const i = wetCells[n];
        const neighbours = pressure[L[i]] + pressure[R[i]] + pressure[U[i]] + pressure[D[i]];
        const solidFaces = 4 - (fluid[i - 1] + fluid[i + 1] + fluid[i - PITCH] + fluid[i + PITCH]);
        scratch[i] =
          0.24 * pressure[i] +
          0.76 * (neighbours - solidFaces * pressure[i] - divergence[i]) * weight[i];
      }
      [pressure, scratch] = [scratch, pressure];
    }
    for (let n = 0; n < wetCells.length; n++) {
      const i = wetCells[n];
      let vx = nextU[i] - 0.5 * (pressure[R[i]] - pressure[L[i]]);
      let vz = nextV[i] - 0.5 * (pressure[D[i]] - pressure[U[i]]);
      if ((vx < 0 && L[i] === i) || (vx > 0 && R[i] === i)) vx = 0;
      if ((vz < 0 && U[i] === i) || (vz > 0 && D[i] === i)) vz = 0;
      const speed2 = vx * vx + vz * vz;
      if (speed2 > MAX_SPEED * MAX_SPEED) {
        const cap = MAX_SPEED / Math.sqrt(speed2);
        vx *= cap;
        vz *= cap;
      }
      nextU[i] = vx;
      nextV[i] = vz;
    }
  }

  function step(impacts, t) {
    for (let n = 0; n < wetCells.length; n++) {
      const i = wetCells[n];
      curl[i] = 0.5 * (v[i + 1] - v[i - 1] - u[i + PITCH] + u[i - PITCH]);
    }
    for (let n = 0; n < wetCells.length; n++) {
      const i = wetCells[n];
      // CFL <= 1 by construction. Moving at most a cell per step also keeps
      // the backtrace on the same side of every two-cell pier.
      const dx = -u[i] * STEP,
        dz = -v[i] * STEP;
      const j = i + (dx < 0 ? -1 : 0) + (dz < 0 ? -PITCH : 0);
      const fx = dx < 0 ? 1 + dx : dx,
        fz = dz < 0 ? 1 + dz : dz;
      const a = (1 - fx) * (1 - fz),
        b = fx * (1 - fz),
        c = (1 - fx) * fz,
        d = fx * fz;
      const k = j + 1,
        l = j + PITCH,
        m = l + 1;
      let vx = u[j] * a + u[k] * b + u[l] * c + u[m] * d;
      let vz = v[j] * a + v[k] * b + v[l] * c + v[m] * d;
      const transportedAir = air[j] * a + air[k] * b + air[l] * c + air[m] * d;
      const transportedFoam = foam[j] * a + foam[k] * b + foam[l] * c + foam[m] * d;
      // Vorticity confinement returns sub-cell angular energy lost to bilinear
      // transport. It draws from the measured shear, including baffle edges.
      const gx = Math.abs(curl[i + 1]) - Math.abs(curl[i - 1]);
      const gz = Math.abs(curl[i + PITCH]) - Math.abs(curl[i - PITCH]);
      const spin = (0.028 * curl[i]) / Math.sqrt(gx * gx + gz * gz + 0.025);
      vx += gz * spin;
      vz -= gx * spin;
      nextU[i] =
        vx * 0.987 + 0.016 * (0.25 * (u[i - 1] + u[i + 1] + u[i - PITCH] + u[i + PITCH]) - vx);
      nextV[i] =
        vz * 0.987 + 0.016 * (0.25 * (v[i - 1] + v[i + 1] + v[i - PITCH] + v[i + PITCH]) - vz);
      const nearWall = weight[i] > 0.251;
      const reentry = nearWall ? Math.min(0.075, Math.abs(curl[i]) * 0.006) : 0;
      const entrained = Math.min(1, transportedAir * 0.971 + reentry);
      nextAir[i] = entrained;
      nextFoam[i] = Math.min(
        1,
        transportedFoam * 0.988 + (1 - transportedFoam) * entrained * 0.058,
      );
    }
    inject(impacts, t);
    project();
    [u, nextU] = [nextU, u];
    [v, nextV] = [nextV, v];
    [air, nextAir] = [nextAir, air];
    [foam, nextFoam] = [nextFoam, foam];
  }

  function update(seconds, impacts, reset = false) {
    if (!Number.isFinite(seconds)) return;
    const elapsed = seconds - last;
    if (reset || !Number.isFinite(last) || elapsed < 0 || elapsed > 1.5) {
      // No forcing record exists across a suspended frame interval. Resume
      // wetted presets from equilibrium, but let residual water decay if shut.
      if (!reset && elapsed > 1.5 && !impacts.some(valid)) {
        const momentum = Math.exp(-elapsed * 0.18),
          bubbles = Math.exp(-elapsed * 0.4),
          surface = Math.exp(-elapsed * 0.19);
        for (let n = 0; n < wetCells.length; n++) {
          const i = wetCells[n];
          u[i] *= momentum;
          v[i] *= momentum;
          air[i] *= bubbles;
          foam[i] *= surface;
        }
        pressure.fill(0);
      } else {
        prime(impacts);
        if (impacts.some(valid)) step(impacts, seconds);
      }
      last = seconds;
      credit = 0;
      pack();
      return;
    }
    last = seconds;
    if (!active && !impacts.some(valid)) {
      credit = 0;
      return;
    }
    credit += elapsed;
    let advanced = false;
    while (credit + 1e-9 >= STEP) {
      credit -= STEP;
      step(impacts, seconds - credit);
      advanced = true;
    }
    if (advanced) pack();
  }
  pack();
  return {
    texture,
    update,
    dispose() {
      texture.dispose();
    },
  };
}
