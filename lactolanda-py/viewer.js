import * as T from "./lib/three.js";

function surface(source) {
  const map = new T.CanvasTexture(source);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return new T.MeshStandardMaterial({ map, roughness: 0.48 });
}
function rear(p) {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 840;
  const c = canvas.getContext("2d");
  c.fillStyle = "#fffdfb";
  c.fillRect(0, 0, 640, 840);
  c.fillStyle = p.color;
  c.fillRect(0, 0, 640, 120);
  c.fillStyle = "white";
  c.textAlign = "center";
  c.font = "bold 38px sans-serif";
  c.fillText("Lactolanda", 320, 76);
  c.fillStyle = "#13294d";
  c.font = "bold 29px sans-serif";
  c.fillText(p.name, 320, 190, 478);
  c.font = "25px sans-serif";
  c.fillText("Porción de " + p.portion, 320, 248);
  let y = 308;
  for (const [k, v] of Object.entries(p.nutrition)) {
    c.textAlign = "left";
    c.fillText(k, 92, y);
    c.textAlign = "right";
    c.fillText(v, 548, y);
    y += 36;
  }
  c.textAlign = "center";
  c.fillText("Vista conceptual", 320, 777);
  return surface(canvas);
}
const solids = {
  2: [1, 2.58, 1],
  3: [1, 2.14, 0.7],
  5: [1, 2.54, 1],
  67: [1, 2.55, 1],
  20: [1, 1.31, 0.76],
  15: [1, 0.91, 0.16],
  17: [1, 1.13, 0.08],
  22: [1, 0.54, 0.43],
  23: [1, 0.54, 0.43],
};
function packageModel(p, photo) {
  const root = new T.Group();
  const front = surface(photo),
    back = rear(p);
  const lid = new T.MeshStandardMaterial({
    color:
      p.model === "bottle" ? (p.id === 60 ? 0x55209f : 0xd61712) : 0xfffdf9,
    roughness: 0.37,
  });
  const side = new T.MeshStandardMaterial({ color: p.color, roughness: 0.52 });
  function add(geometry, material, x = 0, y = 0, z = 0) {
    const mesh = new T.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    root.add(mesh);
    return mesh;
  }
  let width = 1,
    height = photo.height / photo.width;
  if (p.model === "cup" || p.model === "bottle") {
    const bottle = p.model === "bottle";
    const profile = bottle
      ? [
          [0.41, 0],
          [0.47, 0.01],
          [0.49, 0.035],
          [0.49, 0.11],
          [0.425, 0.34],
          [0.478, 0.6],
          [0.48, 0.69],
          [0.46, 0.75],
          [0.388, 0.8],
          [0.25, 0.86],
          [0.238, 0.91],
          [0.25, 0.92],
          [0.25, 0.99],
          [0.22, 1],
        ]
      : [
          [0.31, 0],
          [0.35, 0.03],
          [0.35, 0.12],
          [0.38, 0.19],
          [0.42, 0.75],
          [0.425, 0.87],
          [0.49, 0.9],
          [0.49, 0.97],
          [0.5, 0.98],
          [0.49, 1],
        ];
    for (const [start, mat] of [
      [-Math.PI / 2, front],
      [Math.PI / 2, back],
    ]) {
      const geom = new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, (y - 0.5) * height)),
        64,
        start,
        Math.PI,
      );
      const uv = geom.attributes.uv;
      for (let i = 0; i < uv.count; i++)
        uv.setY(i, profile[i % profile.length][1]);
      add(geom, mat);
    }
    const radius = bottle ? 0.25 : 0.5;
    add(
      new T.CylinderGeometry(radius, radius, height * 0.02, 72),
      bottle ? lid : side,
      0,
      height * 0.499,
    );
    add(new T.CylinderGeometry(0.36, 0.36, 0.015, 64), lid, 0, -height / 2);
    if (bottle) {
      for (let i = 0; i < 64; i++) {
        const angle = (i * Math.PI) / 32;
        add(
          new T.CylinderGeometry(0.008, 0.008, height * 0.062, 5),
          lid,
          Math.sin(angle) * 0.25,
          height * 0.462,
          Math.cos(angle) * 0.25,
        );
      }
    }
  } else if (p.model === "bag") {
    for (const [sign, mat] of [
      [1, front],
      [-1, back],
    ]) {
      const g = new T.PlaneGeometry(width, height, 40, 40);
      const v = g.attributes.position;
      for (let i = 0; i < v.count; i++) {
        const x = v.getX(i),
          y = v.getY(i) / height;
        v.setX(i, x * (1 - 0.15 * Math.cos(Math.PI * y)));
        v.setZ(i, 0.22 * Math.cos(Math.PI * x) * Math.cos(Math.PI * y));
      }
      g.computeVertexNormals();
      add(g, mat).rotation.y = sign === 1 ? 0 : Math.PI;
    }
  } else {
    const dims = solids[p.id];
    height = dims[1];
    const depth = dims[2];
    add(
      new T.RoundedBoxGeometry(
        width,
        height,
        depth,
        4,
        p.model === "carton" ? 0.018 : 0.036,
      ),
      [side, side, lid, lid, front, back],
    );
    if ([2, 5, 67].includes(p.id))
      add(
        new T.CylinderGeometry(0.168, 0.17, 0.11, 48),
        lid,
        0.04,
        height / 2 + 0.052,
        0.1,
      );
  }
  root.scale.setScalar(2.44 / Math.max(width, height));
  return root;
}
export async function display(p, motion) {
  const mount = document.querySelector("#mount");
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: true });
  const image = new Image();
  image.src = "img/t" + p.id + ".webp";
  await image.decode();
  const model = packageModel(p, image);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.1, 50);
  scene.add(model, new T.HemisphereLight(0xffffff, 0xffebe0, 1.94));
  const key = new T.DirectionalLight(0xfffdf6, 1.78);
  key.position.set(4, 6, 6);
  const rim = new T.DirectionalLight(0xe6f8ff, 1.5);
  rim.position.set(-3, 3, -4);
  scene.add(key, rim);
  const canvas = renderer.domElement;
  mount.append(canvas);
  let zoom = 1,
    angle = -0.22,
    tilt = 0.1,
    start,
    manual = false;
  function draw() {
    camera.position.z = 5.55 / Math.min(camera.aspect, 1) / zoom;
    model.rotation.set(tilt, angle, 0, "XYZ");
    renderer.render(scene, camera);
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = mount;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  }
  resize();
  new ResizeObserver(resize).observe(mount);
  document.querySelector(".flat").hidden = true;
  document.querySelector("#hint").textContent = "360° · Arrastrá para girar";
  document.querySelector("#zoom").hidden = false;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    start = { x: e.clientX, y: e.clientY, angle, tilt };
    manual = true;
  };
  canvas.onpointermove = (e) => {
    if (!start) return;
    angle = start.angle + (e.clientX - start.x) * 0.019;
    tilt = Math.max(
      -1.46,
      Math.min(1.46, start.tilt + (e.clientY - start.y) * 0.012),
    );
    draw();
  };
  canvas.onpointercancel = canvas.onpointerup = () => (start = null);
  document.querySelectorAll("#zoom button").forEach(
    (button, i) =>
      (button.onclick = () => {
        if (i === 1) {
          manual = false;
          angle = -0.22;
          tilt = 0.1;
          zoom = 1;
        } else
          zoom = Math.max(0.7, Math.min(2.7, zoom * (i === 2 ? 1.2 : 1 / 1.2)));
        draw();
      }),
  );
  let frame,
    last = 0;
  function move(t) {
    frame = requestAnimationFrame(move);
    if (manual || t - last < 32) return;
    last = t;
    angle = -0.15 + 0.21 * Math.sin(t * 0.00055);
    draw();
  }
  if (motion)
    new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(move);
    }).observe(mount);
}
