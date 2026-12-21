import * as T from "./lib/three.js";
const lime = 0xbaff45,
  steel = 0x92acb2,
  white = 0xfffdf1,
  green = 0x0097a1,
  dark = 0x17353c;
const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
const cube = new T.BoxGeometry(),
  drum = new T.CylinderGeometry(1, 1, 1, 36);
const materials = new Map();
function material(color) {
  if (typeof color === "object") return color;
  if (!materials.has(color))
    materials.set(
      color,
      new T.MeshStandardMaterial({
        color,
        roughness: 0.56,
        metalness: color === steel ? 0.45 : 0.04,
      }),
    );
  return materials.get(color);
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
function shape(parent, geometry, color, x, y, z, w = 1, h = 1, d = 1) {
  const mesh = new T.Mesh(geometry, material(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  parent.add(mesh);
  return mesh;
}
function box(p, c, x, y, z, w, h, d) {
  return shape(p, cube, c, x, y, z, w, h, d);
}
function cylinder(p, c, x, y, z, r, h, horizontal = false) {
  const piece = shape(p, drum, c, x, y, z, r, h, r);
  if (horizontal) piece.rotation.x = Math.PI / 2;
  return piece;
}
function roll(p, x, y, z, r, h, side = false) {
  const g = group(p, x, y, z);
  if (side) g.rotation.x = Math.PI / 2;
  cylinder(g, white, 0, 0, 0, r, h);
  for (const sign of [-1, 1]) {
    cylinder(g, 0x976748, 0, sign * (h / 2 + 0.002), 0, r * 0.28, 0.008);
    cylinder(g, 0x37271d, 0, sign * (h / 2 + 0.007), 0, r * 0.24, 0.008);
  }
  return g;
}
function view(id, distance, angle, elevation, interactive = true) {
  const el = document.getElementById(id);
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  el.append(renderer.domElement);
  const scene = new T.Scene(),
    root = group(scene),
    camera = new T.PerspectiveCamera(38, 1, 0.05, 150);
  scene.add(new T.HemisphereLight(0xe9f7ff, 0xffe6cf, 1.85));
  const light = new T.DirectionalLight(0xfff5df, 2.35);
  light.position.set(4, 8, 5);
  scene.add(light);
  const rim = new T.DirectionalLight(0xbbeeff, 2.1);
  rim.position.set(-5, 3, -6);
  scene.add(rim);
  const state = {
    angle,
    elevation,
    zoom: 1,
    manual: false,
    target: new T.Vector3(),
    tick: () => {},
    project: () => {},
    pick: () => {},
  };
  let visible = false,
    previous = 0,
    elapsed = 0,
    frame;
  function render(now) {
    if (!visible) return;
    frame = requestAnimationFrame(render);
    if (now - previous < 30) return;
    elapsed += Math.min(0.06, (now - previous) / 1000);
    previous = now;
    state.tick(reduced ? 0 : elapsed);
    const range = distance / Math.min(camera.aspect, 1) / state.zoom;
    const radius = range * Math.cos(state.elevation);
    camera.position
      .set(
        radius * Math.sin(state.angle),
        range * Math.sin(state.elevation),
        radius * Math.cos(state.angle),
      )
      .add(state.target);
    camera.lookAt(state.target);
    renderer.render(scene, camera);
    state.project(camera);
  }
  new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = el;
    if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }).observe(el);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    cancelAnimationFrame(frame);
    if (visible) frame = requestAnimationFrame(render);
  }).observe(el);
  if (interactive) {
    const canvas = renderer.domElement;
    let start;
    canvas.onpointerdown = (e) => {
      canvas.setPointerCapture(e.pointerId);
      start = {
        x: e.clientX,
        y: e.clientY,
        angle: state.angle,
        tilt: state.elevation,
      };
      state.manual = true;
    };
    canvas.onpointermove = (e) => {
      if (!start) return;
      state.angle = start.angle - (e.clientX - start.x) * 0.012;
      state.elevation = Math.min(
        1.36,
        Math.max(0.06, start.tilt + (e.clientY - start.y) * 0.009),
      );
    };
    canvas.onpointercancel = () => (start = null);
    canvas.onpointerup = (e) => {
      if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 6) {
        const rect = canvas.getBoundingClientRect(),
          ray = new T.Raycaster();
        ray.setFromCamera(
          {
            x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
            y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
          },
          camera,
        );
        state.pick(ray);
      }
      start = null;
    };
  }
  return { root, state, el };
}
const packaging = {
  Breeze: ["#e8fafb", "#009dd3"],
  Cacia: ["#fff7fd", "#e73b8f"],
  Box: ["#adce43", "#6439aa"],
  Perla: ["#f3f5ff", "#317dbb"],
  Sol: ["#ffffff", "#ffc900"],
  Express: ["#ffe51c", "#111827"],
  Lalas: ["#ffffff", "#203586"],
  Velvet: ["#bc1045", "#0079ac"],
};
function labelTexture(name, color, format) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 768;
  const ctx = canvas.getContext("2d");
  const [paper, accent] = packaging[name];
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, 768, 768);
  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, 500);
  ctx.quadraticCurveTo(380, 665, 768, 480);
  ctx.lineTo(768, 768);
  ctx.lineTo(0, 768);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(384, -146, 580, 316, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = "bold 35px sans-serif";
  ctx.fillText("PAPEL HIGIÉNICO", 384, 112);
  ctx.beginPath();
  ctx.roundRect(86, 597, 596, 94, 47);
  ctx.fill();
  ctx.fillStyle = "#0c2334";
  ctx.font = "bold 42px sans-serif";
  ctx.fillText(format, 384, 658, 542);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const logo = new Image();
  logo.onload = () => {
    ctx.drawImage(logo, 0, 178, 768, 390);
    map.needsUpdate = true;
  };
  logo.src = "marcas/" + name.toLowerCase() + ".webp";
  return new T.MeshStandardMaterial({ map, roughness: 0.57 });
}
let productView;
export function product([name, color, count, format]) {
  document.querySelector(".catalog").style.setProperty("--brand", color);
  productView ??= view("productModel", 5.35, -0.32, 0.3);
  const { root, state } = productView;
  root.traverse((o) => {
    const faces = Array.isArray(o.material) ? o.material : [o.material];
    for (const face of new Set(faces)) {
      if (face?.map) {
        face.map.dispose();
        face.dispose();
      }
    }
    if (o.geometry && o.geometry !== cube && o.geometry !== drum)
      o.geometry.dispose();
  });
  root.clear();
  state.manual = false;
  state.elevation = 0.3;
  state.zoom = count ? 1 : 1.16;
  const width = count ? 2.35 : 1.85,
    height = count ? 2.3 : 1.84,
    depth = count ? 1.19 : 1.85;
  if (count) {
    for (const x of [-0.58, 0.58])
      for (const y of [-0.56, 0.56]) roll(root, x, y, 0, 0.575, 1.11);
  } else roll(root, 0, 0, 0, 0.92, 1.82);
  const tex = labelTexture(name, color, format);
  if (count) {
    const side = material(packaging[name][1]);
    const top = material(white);
    shape(
      root,
      new T.RoundedBoxGeometry(width, height - 0.23, depth, 6, 0.22),
      [side, side, top, top, tex, tex],
      0,
      0,
      0,
    );
  } else {
    shape(
      root,
      new T.CylinderGeometry(0.925, 0.925, 1.54, 72, 1, true),
      color,
      0,
      0,
      0,
    );
    for (const angle of [0, Math.PI])
      shape(
        root,
        new T.CylinderGeometry(
          0.93,
          0.93,
          1.54,
          64,
          1,
          true,
          angle - 1.09,
          2.18,
        ),
        tex,
        0,
        0,
        0,
      );
  }
  state.tick = (t) => {
    if (!state.manual) state.angle = -0.18 + 0.35 * Math.sin(t * 0.67);
  };
}
export function factory(select) {
  const { root, state, el } = view("factory", 19, 0.46, 0.54);
  const groups = [],
    pins = [],
    spinners = [];
  box(root, dark, 0, -0.4, 0, 12, 0.5, 7.8);
  box(root, steel, 0, -0.14, 0, 11.95, 0.06, 7.75);
  for (let i = 0; i < 6; i++) {
    const x = (i < 3 ? i - 1 : 4 - i) * 3.85,
      z = i < 3 ? -1.9 : 1.9;
    const g = group(root, x, 0, z);
    groups.push(g);
    box(g, 0x36545b, 0, 0, 0, 3.71, 0.22, 3.55);
    for (const side of [-1, 1]) {
      box(g, lime, 0, 0.12, side * 1.54, 3.38, 0.02, 0.035);
      box(g, dark, side * 1.44, 0.21, 0, 0.18, 0.18, 2.72);
    }
    const pin = document.createElement("button");
    pin.className = "pin";
    pin.textContent = "0" + (i + 1);
    pin.onclick = () => select(i);
    el.append(pin);
    pins.push(pin);
  }
  const [bales, tank, press, cutter, pack, truck] = groups;
  // Pipe runs, joints and a safety rail along the rear service aisle.
  for (const [y, r] of [
    [0.84, 0.1],
    [1.22, 0.07],
  ]) {
    cylinder(root, steel, 0, y, -3.63, r, 11.3).rotation.z = Math.PI / 2;
    for (let x = -5.6; x <= 5.6; x += 1.4) {
      cylinder(root, dark, x, y, -3.63, r + 0.04, 0.09).rotation.z =
        Math.PI / 2;
      if (y < 1) box(root, green, x, 0.6, -3.67, 0.09, 1.5, 0.1);
    }
  }
  for (let x = -5.8; x < 6; x += 0.95)
    box(root, lime, x, 0.38, 3.55, 0.037, 0.77, 0.037);
  for (const y of [0.38, 0.76])
    box(root, lime, 0, y, 3.55, 11.62, 0.035, 0.035);
  for (const g of [cutter, press, pack]) {
    box(g, dark, 1.45, 0.73, 1.28, 0.13, 1.36, 0.13);
    box(g, steel, 1.45, 1.57, 1.28, 0.49, 0.41, 0.16);
    box(g, 0x103041, 1.45, 1.6, 1.37, 0.4, 0.21, 0.05);
    box(g, lime, 1.34, 1.45, 1.37, 0.07, 0.05, 0.05);
  }
  for (let i = 0; i < 5; i++) {
    const x = i < 4 ? ((i % 2) - 0.5) * 1.45 : 0,
      y = i === 4 ? 1.36 : 0.55,
      z = i === 4 ? 0 : i < 2 ? -0.64 : 0.64;
    for (let j = 0; j < 5; j++)
      box(
        bales,
        j % 2 ? 0xc7a679 : 0xe8cb97,
        x,
        y + j * 0.15 - 0.3,
        z,
        1.31,
        0.14,
        1.08,
      );
    for (const off of [-0.36, 0.36])
      box(bales, dark, x + off, y, z, 0.05, 0.78, 1.11);
  }
  cylinder(tank, green, 0, 0.9, 0, 1.23, 1.52);
  cylinder(tank, steel, 0, 1.66, 0, 1.28, 0.14);
  cylinder(tank, 0x90d5cf, 0, 1.74, 0, 1.12, 0.04);
  cylinder(tank, dark, 0, 1.95, 0, 0.13, 0.5);
  spinners.push(box(tank, lime, 0, 1.84, 0, 1.94, 0.09, 0.14));
  for (const sign of [-1, 1])
    cylinder(tank, steel, sign * 1.38, 1, 0, 0.1, 1.8);
  for (const g of [press, cutter, pack]) {
    box(g, dark, 0, 0.55, 0, 3.48, 0.55, 1.89);
    for (let i = -5; i <= 5; i++)
      cylinder(g, steel, i * 0.302, 0.89, 0, 0.137, 1.76, true);
    for (const side of [-1, 1]) {
      for (const x of [-1.55, 1.55])
        box(g, green, x, 0.85, side * 1.06, 0.2, 1.47, 0.2);
      box(g, lime, 0, 1.53, side * 1.06, 3.35, 0.07, 0.07);
    }
  }
  for (const x of [-1, 0, 1])
    cylinder(press, steel, x, 1.54, 0, 0.49, 1.83, true);
  box(press, white, 0, 2.045, 0, 3.3, 0.035, 1.6);
  for (const x of [-1, 1]) cylinder(press, green, x, 2.32, 0, 0.28, 2, true);
  const parent = roll(cutter, -0.6, 1.87, 0, 0.81, 1.96, true);
  spinners.push(parent);
  box(parent, steel, 0, 0, 0.81, 0.03, 1.88, 0.02);
  for (const z of [-0.6, 0, 0.6]) roll(cutter, 0.94, 1.43, z, 0.4, 0.53, true);
  for (const z of [-1, 1]) box(pack, green, 0, 1.61, z, 0.68, 1.44, 0.2);
  box(pack, green, 0, 2.34, 0, 0.68, 0.2, 2.2);
  for (const x of [-1.05, 1.05])
    box(pack, x < 0 ? 0xffa724 : white, x, 1.55, 0, 1, 1, 1);
  box(truck, white, 0.38, 1.28, 0, 2.41, 1.62, 1.45);
  box(truck, green, -1.26, 1, 0, 0.8, 1.18, 1.38);
  box(truck, dark, -1.28, 1.3, 0, 0.82, 0.41, 1.41);
  box(truck, lime, 0.38, 0.92, 0, 2.45, 0.12, 1.47);
  for (const x of [-1.17, 1.02])
    for (const side of [-1, 1]) {
      cylinder(truck, 0x10191d, x, 0.46, side * 0.66, 0.35, 0.24, true);
      cylinder(truck, steel, x, 0.46, side * 0.79, 0.15, 0.04, true);
    }
  let focus = -1,
    scroll = 0,
    zoom = 1;
  state.pick = (ray) => {
    let obj = ray.intersectObjects(groups, true)[0]?.object;
    while (obj && obj.parent !== root) obj = obj.parent;
    if (obj) select(groups.indexOf(obj));
  };
  state.project = (camera) => {
    groups.forEach((g, i) => {
      const v = g.position.clone();
      v.y = 2.95;
      v.project(camera);
      const pin = pins[i];
      pin.style.left = (v.x + 1) * 50 + "%";
      pin.style.top = (1 - v.y) * 50 + "%";
      pin.classList.toggle("active", i === focus);
    });
  };
  const center = new T.Vector3(0, 0.85, 0);
  state.tick = (t) => {
    for (const spinner of spinners) spinner.rotation.y = t * 1.6;
    if (!state.manual) state.angle = 0.75 - scroll * 0.94;
    state.zoom += (zoom - state.zoom) * (reduced ? 1 : 0.12);
    state.target.lerp(
      focus < 0
        ? center
        : groups[focus].position.clone().add(center).multiplyScalar(0.74),
      reduced ? 1 : 0.13,
    );
  };
  return {
    focus(i) {
      focus = i;
      zoom = i < 0 ? 1 : 1.8;
    },
    scroll(p) {
      scroll = p;
    },
    zoom(factor) {
      zoom = Math.min(3, Math.max(0.65, zoom * factor));
    },
    reset() {
      state.manual = false;
      state.elevation = 0.54;
      focus = -1;
      zoom = 1;
    },
  };
}
export function cycle() {
  const { root, state } = view("cycle", 8, 0, 0.38, false);
  const ring = shape(
    root,
    new T.TorusGeometry(1.88, 0.016, 8, 100),
    lime,
    0,
    0,
    0,
  );
  ring.rotation.x = Math.PI / 2;
  const paper = group(root, 0, 0, 1.88),
    fibers = group(root, 1.63, 0, -0.94);
  const tissue = roll(root, -1.63, 0, -0.94, 0.7, 1.4);
  for (let i = 0; i < 15; i++)
    box(
      paper,
      i % 2 ? white : 0xd8cba9,
      0,
      i * 0.045 - 0.29,
      0,
      1.45,
      0.037,
      1.05,
    ).rotation.y = Math.sin(i) * 0.25;
  for (let i = 0; i < 65; i++) {
    const dot = box(
      fibers,
      i % 2 ? lime : white,
      0.66 * Math.sin(i * 4),
      0.6 * Math.cos(i * 8),
      0.62 * Math.cos(i),
      0.22,
      0.045,
      0.12,
    );
    dot.rotation.z = i;
  }
  let step = 0;
  state.tick = (t) => {
    root.rotation.y +=
      ((-step * 2 * Math.PI) / 3 - root.rotation.y) * (reduced ? 1 : 0.09);
    fibers.rotation.y = t;
    tissue.position.y = 0.14 * Math.sin(t * 2);
    paper.children.forEach(
      (s, i) => (s.position.y = i * (0.045 + 0.013 * Math.sin(t * 2)) - 0.3),
    );
  };
  return (i) => (step = i);
}
