// Columns run from the newest hydraulic boundary condition to the oldest.
// Each row belongs to one gate. Square-root encoding preserves thin flows.
const WIDTH = 512;
const STEP = 0.125;
const FLOW_SCALE = 1024;
const SPEED_SCALE = 20;
const clamp01 = (n) => Math.max(0, Math.min(1, n));
export const waterFieldGLSL = `
uniform sampler2D flowHistory;
uniform float historyOffset;
vec3 dischargeAt(float bay, float ageSeconds) {
  float column = clamp((ageSeconds-historyOffset)*${(1 / STEP).toFixed(1)}, 0.0, ${(WIDTH - 1).toFixed(1)});
  vec3 signal = texture2D(flowHistory, vec2((column+0.5)/${WIDTH.toFixed(1)},(bay+0.5)/3.0)).rgb;
  return vec3(signal.r*signal.r*1024.0,signal.g,signal.b*20.0);
}
`;

export function createDischargeHistory() {
  const data = new Uint8Array(WIDTH * 3 * 4);
  const previous = new Float64Array(9);
  let last = NaN,
    tick = 0;
  function record(row, column, values, fraction) {
    const i = row * 3;
    const blend = (j) => previous[i + j] + (values[i + j] - previous[i + j]) * fraction;
    const offset = 4 * (row * WIDTH + column);
    data[offset] = Math.round(255 * Math.sqrt(clamp01(blend(0) / FLOW_SCALE)));
    data[offset + 1] = Math.round(255 * clamp01(blend(1)));
    data[offset + 2] = Math.round(255 * clamp01(blend(2) / SPEED_SCALE));
    data[offset + 3] = 255;
  }
  function update(time, values, reset = false) {
    const nextTick = Math.floor(time / STEP);
    let changed = false;
    if (reset || !Number.isFinite(last) || time < last || nextTick - tick >= WIDTH) {
      previous.set(values);
      for (let row = 0; row < 3; row++) {
        record(row, 0, values, 1);
        for (let j = 1; j < WIDTH; j++) {
          const start = row * WIDTH * 4;
          data.copyWithin(start + j * 4, start, start + 4);
        }
      }
      changed = true;
    } else if (nextTick > tick) {
      const count = nextTick - tick;
      for (let row = 0; row < 3; row++) {
        const start = row * WIDTH * 4;
        data.copyWithin(start + count * 4, start, start + (WIDTH - count) * 4);
        for (let j = 0; j < count; j++) {
          record(row, j, values, clamp01(((nextTick - j) * STEP - last) / (time - last)));
        }
      }
      changed = true;
    }
    last = time;
    tick = nextTick;
    previous.set(values);
    return changed;
  }
  function sample(row, age, out) {
    const col = Math.max(0, Math.min(WIDTH - 1, (age - (last - tick * STEP)) / STEP));
    const left = Math.floor(col);
    const lo = 4 * (row * WIDTH + left);
    const hi = left < WIDTH - 1 ? lo + 4 : lo;
    const weight = col - left;
    for (let j = 0; j < 3; j++)
      out[j] = (data[lo + j] + (data[hi + j] - data[lo + j]) * weight) / 255;
    out[0] *= out[0] * FLOW_SCALE;
    out[2] *= SPEED_SCALE;
    return out;
  }
  return {
    data,
    width: WIDTH,
    update,
    sample,
    get offset() {
      return last - tick * STEP;
    },
  };
}
