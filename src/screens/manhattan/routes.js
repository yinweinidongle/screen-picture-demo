/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { crossings } from './traffic.js';
import { project } from './geography.js';
import { mod } from '../../shared/voyage/math.js';

function lightPaths(ctx, uniforms) {
  // Schematic origins/destinations. The paired currents have independent
  // directions and share the three bridges' simulated pressure values.
  const paths = [
    [
      [-74.012, 40.709, 2.32],
      [-74.006, 40.712, 1.39],
      [-74.0098, 40.7046, 1.29],
    ],
    [
      [-74.01317, 40.713, 4.37],
      [-74.00084, 40.71833, 0.49],
      [-73.9929, 40.727, 0.47],
    ],
    [
      [-73.991, 40.7184, 0.46],
      [-73.988, 40.73, 0.41],
    ],
  ];
  const all = [],
    indices = [],
    attr = [];
  for (const [i, b] of crossings.entries()) {
    for (const [j, [lon, lat, h]] of paths[i].entries()) {
      const [x, z] = project(lon, lat);
      const origin = new T.Vector3(x, h, z),
        finish = new T.Vector3(b.mid[0], 0.49, b.mid[1]);
      const apex = origin.clone().lerp(finish, 0.5);
      apex.y = 3.9 + (j === 1 ? 2.1 : 1.16) + 0.19 * i;
      const curve = new T.QuadraticBezierCurve3(origin, apex, finish);
      const line = new T.TubeGeometry(curve, 64, 0.014, 5, false);
      const p = line.attributes.position,
        uv = line.attributes.uv,
        k = all.length / 3;
      for (let n = 0; n < p.count; n++) {
        all.push(p.getX(n), p.getY(n), p.getZ(n));
        attr.push(uv.getX(n), i, j);
      }
      for (const idx of line.index.array) indices.push(k + idx);
      line.dispose();
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(all, 3));
  geometry.setAttribute('route', new T.Float32BufferAttribute(attr, 3));
  geometry.setIndex(indices);
  const pathsMesh = new T.Mesh(
    geometry,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `attribute vec3 route;varying vec3 track;void main(){track=route;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform float clock,traffic,focusBridge;uniform vec3 pressure;varying vec3 track;
    void main(){
      float along=track.x,id=track.y,side=mod(track.z,2.);
      float amount=pressure[int(id+.5)];
      float selectBridge=focusBridge<0.?1.:1.-step(.2,abs(id-focusBridge))*.83;
      float t=fract(mix(along,1.-along,side)-clock*(.166+.013*id-.035*amount)+track.z*.281+id*.079);
      vec3 ink=mix(vec3(.046,1.091,1.8),vec3(2.,.76,.138),side);
      float power=exp(-14.*t)*2.2+exp(-73.*t)*2.7+.171+.157*amount;
      gl_FragColor=vec4(ink*power,selectBridge*(.51+.38*traffic));
    }`,
    }),
  );
  pathsMesh.renderOrder = 5;
  ctx.scene.add(pathsMesh);
  return pathsMesh;
}

function ferry(ctx, i) {
  const group = new T.Group();
  const make = (shape, tint, x, y, z) => {
    const mesh = new T.Mesh(shape, new T.MeshBasicMaterial({ color: new T.Color(...tint) }));
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  };
  const hull = make(new T.CylinderGeometry(0.087, 0.054, 0.042, 8), [0.089, 0.126, 0.18], 0, 0, 0);
  hull.scale.z = 2.34;
  make(new T.BoxGeometry(0.131, 0.055, 0.224), [0.21, 0.34, 0.46], 0, 0.045, -0.027);
  make(new T.BoxGeometry(0.142, 0.021, 0.157), [1.74, 0.95, 0.34], 0, 0.066, -0.004);
  make(new T.BoxGeometry(0.133, 0.012, 0.194), [0.51, 0.69, 0.81], 0, 0.086, -0.008);
  make(new T.BoxGeometry(0.018, 0.048, 0.021), [2, 0.115, 0.045], 0.058, 0.077, 0);
  make(new T.BoxGeometry(0.018, 0.048, 0.021), [0.086, 1.63, 0.31], -0.058, 0.077, 0);
  const wake = new T.Mesh(
    new T.PlaneGeometry(0.65, 1.85).rotateX(-Math.PI / 2),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 st;void main(){float x=abs(st.x-.5),y=st.y;float edge=x-.12-y*.34;float foam=exp(-edge*edge*1980.)+.55*exp(-x*x*69.);gl_FragColor=vec4(.23,.82,1.,foam*(1.-y)*.74);}`,
    }),
  );
  wake.position.z = -1.025;
  group.add(wake);
  const route =
    i === 0
      ? [
          [-74.023, 40.737],
          [-74.0213, 40.7195],
          [-74.021, 40.7004],
          [-74.016, 40.6932],
        ]
      : [
          [-74.014, 40.695],
          [-73.9988, 40.7027],
          [-73.9967, 40.7062],
          [-73.9904, 40.7072],
          [-73.9802, 40.7102],
          [-73.974, 40.72],
          [-73.9695, 40.734],
        ];
  const path = new T.CatmullRomCurve3(
    route.map(([lon, lat]) => {
      const [x, z] = project(lon, lat);
      return new T.Vector3(x, -0.054, z);
    }),
  );
  ctx.scene.add(group);
  const pos = new T.Vector3(),
    axis = new T.Vector3();
  return (t) => {
    const p = mod(t * 0.0039 + [0.452, 0.353, 0.688][i]);
    const progress = i === 2 ? 1 - p : p;
    path.getPointAt(progress, pos);
    path.getTangentAt(progress, axis);
    group.position.copy(pos);
    if (i === 2) {
      group.position.x -= 0.249;
      axis.negate();
    }
    group.rotation.y = Math.atan2(axis.x, axis.z);
    group.visible = p > 0.015 && p < 0.985;
  };
}

export function routes(ctx, uniforms) {
  const currents = lightPaths(ctx, uniforms);
  const boats = [0, 1, 2].map((i) => ferry(ctx, i));
  return (s) => {
    currents.visible = s.routes;
    for (const update of boats) update(s.t);
  };
}
