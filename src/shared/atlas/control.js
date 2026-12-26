/* SPDX-License-Identifier: MIT */
import * as T from 'three';
import { room, svg, command, clamp } from '../atelier/control.js';
export * from '../atelier/control.js';

export const panIcon = 'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4m12-8 4 4-4 4';
const needle = svg(
  '0 0 50 50',
  '<circle cx="25" cy="25" r="23" opacity=".44" fill="none" stroke="currentColor" stroke-width=".6"/><path d="M25 1v5M49 25h-4M25 49v-4M1 25h4" stroke="currentColor"/><path d="M25 8l7 19-7-3-7 3Z" fill="currentColor"/><path d="M25 42l-7-14 7-3 7 3Z" fill="currentColor" opacity=".45"/>',
  'compass',
);

export function mapRoom(options) {
  room({
    ...options,
    initial: { pan: false, ...options.initial },
    switches: ['pan', ...options.switches],
    tools: command('pan', '平移', panIcon, 'drag-mode') + (options.tools || ''),
    overlay: '<div class="survey-tip" hidden></div>' + (options.overlay || ''),
    ground:
      '<div class="orientation">' +
      needle +
      '<div><b>N</b><span data-out="bearing"></span>°</div></div>' +
      (options.ground || ''),
    init(u) {
      const link = u.$('.emblem');
      link.href = 'home.html?filter=atlas';
      link.title = '返回地图孪生展厅';
      link.setAttribute('aria-label', link.title);
      const pan = u.$('.drag-mode');
      pan.title = '切换平移与旋转，按住 Shift 拖动也可平移';
      u.$('.world').setAttribute(
        'aria-label',
        '三维地图，拖动旋转，Shift 拖动平移，滚轮缩放，单击探查，双击复位',
      );
      options.init?.(u);
    },
    update(s, m, u) {
      const mode = s.pan ? 'pan' : 'orbit';
      if (u.root.dataset.mode !== mode) u.root.dataset.mode = mode;
      u.text('bearing', String(s.bearing ?? 0).padStart(3, '0'));
      options.update(s, m, u);
    },
  });
}

// +X is east and −Z is north. At +90° orbit yaw we face west, with north
// to the right on screen. The north-up locator needs the opposite angle.
export function mapControls(ctx, bounds, probe) {
  const { ui, cam } = ctx,
    world = ui.$('.world'),
    tip = ui.$('.survey-tip');
  const ray = new T.Raycaster(),
    cursor = new T.Vector2(),
    point = new T.Vector2();
  const compass = ui.$('.compass');
  let pending = false,
    inside = false,
    last = -100,
    placeX = 0,
    placeZ = 0;
  const hide = () => {
    pending = inside = false;
    tip.hidden = true;
    probe(null);
    ctx.invalidate();
  };
  function hover(e) {
    if (e.buttons || e.pointerType === 'touch' || ui.s.immersive || ui.s.pan) return;
    const rect = world.getBoundingClientRect();
    point.set(e.clientX - rect.left, e.clientY - rect.top);
    cursor.set((point.x / rect.width) * 2 - 1, 1 - (point.y / rect.height) * 2);
    pending = inside = true;
    ctx.invalidate();
  }
  ui.listen(world, 'pointermove', hover);
  ui.listen(world, 'pointerleave', hide);
  ui.listen(world, 'pointerdown', hide);
  function drag(ray, s, e) {
    if (!s.pan && !e.shiftKey) return;
    const ref = new T.Vector3(),
      p = new T.Vector3(),
      plane = new T.Plane(new T.Vector3(0, 1, 0), -s.plane);
    if (!ray.ray.intersectPlane(plane, ref)) return;
    const fixed = cam.clone(),
      originX = placeX,
      originZ = placeZ,
      rect = world.getBoundingClientRect();
    const cursor = new T.Vector2(),
      probeRay = new T.Raycaster();
    return {
      move(_next, event) {
        cursor.set(
          (2 * (event.clientX - rect.left)) / rect.width - 1,
          1 - (2 * (event.clientY - rect.top)) / rect.height,
        );
        probeRay.setFromCamera(cursor, fixed);
        if (!probeRay.ray.intersectPlane(plane, p)) return;
        placeX = clamp(originX + ref.x - p.x, bounds[0], bounds[1]);
        placeZ = clamp(originZ + ref.z - p.z, bounds[2], bounds[3]);
      },
    };
  }
  function frame(pose, s) {
    const degrees = (pose[3] * 180) / Math.PI;
    s.bearing = ((-Math.round(degrees) % 360) + 360) % 360;
    ui.text('bearing', String(s.bearing).padStart(3, '0'));
    s.plane = pose[1];
    compass.style.transform = 'rotate(' + degrees + 'deg)';
    if (!inside) return;
    if (s.pan || s.immersive || s.drawer) {
      hide();
      return;
    }
    const now = performance.now();
    // A fixed screen position samples different features as the view glides.
    if (!pending && (s.paused || now - last < 145)) return;
    if (pending && !s.paused && now - last < 54) return;
    last = now;
    pending = false;
    ray.setFromCamera(cursor, cam);
    const line = probe(ray);
    if (line) {
      tip.textContent = line;
      tip.hidden = false;
      tip.style.transform = `translate(${point.x}px,${point.y}px) translate(${cursor.x > 0 ? 'calc(-100% - 16px)' : '16px'},${cursor.y > 0 ? '14px' : 'calc(-100% - 14px)'})`;
    } else tip.hidden = true;
  }
  return {
    drag,
    frame,
    dispose() {
      // Context loss keeps the dashboard and its world element alive.
      // Detach the probe before replacing the interactive map with a still.
      world.removeEventListener('pointermove', hover);
      world.removeEventListener('pointerleave', hide);
      world.removeEventListener('pointerdown', hide);
      ui.s.pan = false;
      tip.hidden = true;
      tip.textContent = '';
    },
    apply(pose) {
      pose[0] += placeX;
      pose[2] += placeZ;
      return pose;
    },
    reset() {
      placeX = placeZ = 0;
      hide();
    },
  };
}
