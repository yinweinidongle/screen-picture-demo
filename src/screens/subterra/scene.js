/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { mesh } from '../../shared/voyage/fabric.js';
import { lightField, keyLight } from '../../shared/voyage/atmosphere.js';
import { mix, blendPose } from '../../shared/voyage/math.js';
import { district } from './district.js';
import { pipeGallery, house, offsetOf, zOf } from './pipes.js';
import { detention } from './rain.js';
import { branches, types } from './network.js';
function ground(ctx) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying vec2 loc;
 void main(){loc=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 loc;
 void main(){
  vec2 q=loc*.17;
  vec2 d=abs(fract(q-.5)-.5)/max(vec2(.0001),fwidth(q));
  float g=1.-smoothstep(.0,.93,min(d.x,d.y));
  float fade=exp(-length(loc)*.013);
  vec3 c=vec3(.001,.005,.012)+fade*vec3(.003,.036,.056);
  c+=fade*g*vec3(.034,.107,.127);
  gl_FragColor=vec4(c,1.);
 }`,
  });
  const plane = mesh(ctx.scene, new T.PlaneGeometry(1800, 1800), mat, 0, -15.07, 0, false);
  plane.rotation.x = -Math.PI / 2;
}
export function create(ctx, s) {
  const { scene, settings } = ctx;
  lightField(scene, true);
  scene.environmentIntensity = 0.368;
  scene.background = new T.Color(0x04121e);
  ground(ctx);
  keyLight(ctx, {
    pos: [-21, 61, 31],
    target: [0, 0, 0],
    radius: 43,
    resolution: 2048,
    strength: 2.46,
    normalBias: 0.043,
  });
  const ambient = new T.HemisphereLight(0x9ccdfc, 0x5288ae, 0.78);
  scene.add(ambient);
  const cold = new T.DirectionalLight(0x5097ff, 1.83);
  cold.position.set(21, 7, -24);
  scene.add(cold);
  const city = district(ctx),
    pipes = pipeGallery(ctx),
    station = house(ctx),
    rain = detention(ctx);
  const glow = new T.PointLight(0x009aff, 156, 18, 1.68);
  glow.position.set(-21, -0.5, 14);
  scene.add(glow);
  settings.bloom = 0.204;
  settings.ao = 1.14;
  settings.exposure = 0.82;
  let lift = s.lift;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return {
    dissolve: (from, to) =>
      from <= 1 !== to <= 1 || (from === 3 && to === 4) || (from === 4 && to === 3),
    camera(s, m) {
      const r = 0.054 * Math.sin(s.t * 0.13);
      switch (s.view) {
        case 1:
          return [-0.7, 2.36, -1, -0.42 + r, 0.774, 99, 40];
        case 2:
          return [
            branches[s.zone][0] + offsetOf(s.selected),
            types[s.selected][3],
            1.6,
            0.31 + r,
            0.81,
            46,
            40,
          ];
        case 3:
          return [-24, -3.65, 14.57, 0.41 + r, 0.33, 19.17, 37];
        case 4:
          return [18.5, -9.07, 7.62, 0.28 + r, 0.55, 24.1, 39];
        default:
          return [0.8, -0.012 + lift * 0.18, 0.68, 0.394 + r, 0.37 + r * 0.36, 102.4, 40];
      }
    },
    limits: (s) => (s.view === 2 ? [0.25, 1.49] : [0.066, 1.51]),
    blend(a, b, t) {
      const p = blendPose(a, b, t);
      p[4] += 0.25 * Math.sin(t * Math.PI);
      return p;
    },
    pick(ray, s) {
      if (station.root.visible && ray.intersectObject(station.root).length) return 'view:3';
      if (rain.basin.visible && ray.intersectObject(rain.basin).length) return 'view:4';
      if (city.root.visible && ray.intersectObject(city.root).length) return 'view:1';
      let best = Infinity,
        cmd;
      for (const [idx, item] of pipes.mains.entries()) {
        if (!item.parent.visible) continue;
        const hit = ray.intersectObject(item.parent)[0];
        if (!hit || hit.distance > best) continue;
        const sector = branches.reduce(
          (a, b, i) =>
            Math.abs(b[0] - hit.point.x) < Math.abs(branches[a][0] - hit.point.x) ? i : a,
          0,
        );
        cmd = 'pipe:' + (idx * 4 + sector);
        best = hit.distance;
      }
      return cmd;
    },
    frame(s, m, dt) {
      const goal = s.view === 1 ? 0 : s.lift;
      lift = mix(lift, goal, reduced.matches ? 1 : 1 - Math.exp(-dt * 5));
      if (Math.abs(lift - goal) < 0.012) lift = goal;
      const up = lift;
      city.root.visible = s.view <= 1;
      city.update(s.t, up, s.view === 1);
      station.root.visible = s.view === 0 || s.view === 3;
      station.update(s, m);
      rain.basin.visible = s.view === 0 || s.view === 4;
      rain.update(s, m);
      pipes.update(s, m, up);
      return lift !== goal;
    },
    labels(s, m) {
      if (s.view === 0)
        return [
          { id: 'station', name: '供水泵房', at: [-24, -1.78, 14.6], cmd: 'view:3' },
          { id: 'storage', name: '调蓄池', at: [18, -6.73, 7.13], cmd: 'view:4', tone: 'gold' },
        ];
      if (s.view === 1)
        return branches.map(([x, name], i) => ({
          id: 'zone' + i,
          name,
          at: [x, 10, -6.5],
          cmd: 'zone:' + i,
        }));
      if (s.view === 2)
        return [
          {
            id: 'flow',
            name: branches[s.zone][1],
            at: [
              branches[s.zone][0] + offsetOf(s.selected),
              types[s.selected][3] + 0.54,
              zOf(s.selected),
            ],
            sub: m.sector.toFixed(1) + ' m³/h',
            cmd: 'view:0',
          },
        ];
      if (s.view === 4)
        return [
          {
            id: 'storageLevel',
            name: '蓄水量',
            sub: Math.round(m.storage * 1600) + ' m³',
            at: [18, -7.65, 6],
            cmd: 'view:0',
            tone: 'gold',
          },
        ];
      return [];
    },
  };
}
