import * as T from "./vendor/three.module.min.js";
import { car, truck, parcel, vessel, group } from "./models.js";

const find = (id) => document.getElementById(id);
const intro = find("inicio");
const wrap = find("experience");
const studio = find("studio");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const clamp = (value) => Math.min(1, Math.max(0, value));
const smooth = (value, start, end) => T.MathUtils.smoothstep(value, start, end);

function route() {
  // Natural Earth public domain coastline. Equirectangular bounds -94..26, 62..-48.
  const canvas = find("map");
  const ctx = canvas.getContext("2d");
  const land = new Image();
  land.src = "atlantic.webp";
  const line = new Path2D(
    "M903 216 Q850 246 841 296 C590 415 385 519 544 831 Q460 925 350 854",
  );
  let last = -1;
  function draw(t) {
    if (t === last) return;
    last = t;
    ctx.clearRect(0, 0, 1200, 1100);
    ctx.globalAlpha = 0.44;
    if (land.naturalWidth) ctx.drawImage(land, 0, 0);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = "#ffffff88";
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 15]);
    ctx.stroke(line);
    ctx.setLineDash([1200 * t, 1500]);
    ctx.strokeStyle = "#fc3752";
    ctx.lineWidth = 10;
    ctx.stroke(line);
    ctx.setLineDash([]);
    for (const [x, y, label] of [
      [903, 216, "Madrid"],
      [350, 854, "Paraguay"],
    ]) {
      ctx.beginPath();
      ctx.arc(x, y, 19, 0, 2 * Math.PI);
      ctx.fillStyle = "#fc3752";
      ctx.fill();
      ctx.fillStyle = "white";
      ctx.font = "bold 55px Arial";
      ctx.fillText(label, x - 98, y - 41);
    }
  }
  land.onload = () => {
    last = -1;
    draw(1);
  };
  draw(1);
  return draw;
}
const drawRoute = route();
function initialize() {
  const renderer = new T.WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "low-power",
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.23;
  studio.append(renderer.domElement);
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(32, 1, 0.1, 100);
  const world = group(scene);
  const freight = truck(world);
  const vehicle = car(world);
  const boxes = [
    parcel(world, 0, 0, 0),
    parcel(world, 0, 0, 0),
    parcel(world, 0, 0, 0),
  ];
  const boat = vessel(world);
  const floor = new T.Mesh(
    new T.PlaneGeometry(80, 80),
    new T.ShadowMaterial({ opacity: 0.55 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  scene.add(new T.HemisphereLight(0xe8f4ff, 0x7785a2, 1.55));
  const sun = new T.DirectionalLight(0xfff3dd, 3.1);
  sun.position.set(-7, 11, 6);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -10,
    right: 10,
    top: 10,
    bottom: -10,
    near: 0.1,
    far: 40,
  });
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.normalBias = 0.025;
  scene.add(sun);
  const rim = new T.DirectionalLight(0x76bfff, 4);
  rim.position.set(4, 6, -7);
  scene.add(rim);

  let target = 0,
    progress = 0,
    rotation = 0,
    turn = 0,
    hover = 0,
    frame = 0;
  let previousStep = -1;
  const captions = [
    [
      "Envíos a<br>Paraguay<span>.</span>",
      "Enviá tus cajas, coches, motos y camiones desde Madrid y alrededores hasta la puerta de tu familia.",
    ],
    [
      "Todo a bordo",
      "Recogemos tus cajas y preparamos los vehículos para el transporte en contenedor.",
    ],
    ["Por el Atlántico", "El contenedor viaja por mar hasta Sudamérica."],
    [
      "Madrid a Paraguay",
      "Desde la costa, la carga continúa hasta Paraguay. Ruta ilustrativa.",
    ],
    [
      "¡Llegamos a Paraguay!",
      "De Asunción al interior del país, llevamos tus cajas y vehículos hasta donde nos indiques.",
    ],
  ];
  function render() {
    frame = 0;
    progress += (target - progress) * (reduced.matches ? 1 : 0.125);
    rotation += (turn + hover - rotation) * 0.15;
    const t = progress;
    const step = Math.round(t);
    if (step !== previousStep) {
      previousStep = step;
      intro.querySelector("h1").innerHTML = captions[step][0];
      intro.querySelector(".hero p").textContent = captions[step][1];
      find("leg").textContent = step
        ? "0" +
          step +
          " / 04 · " +
          ["", "Carga", "Travesía", "Ruta", "Entrega"][step]
        : "Madrid → Paraguay";
      intro.classList.toggle("sailing", step === 2);
      intro.classList.toggle("arrived", step === 4);
      intro.classList.toggle("mapping", step === 3);
      intro.classList.toggle("started", step !== 0);
      intro.querySelector(".hero").animate(
        [
          { opacity: 0.35, transform: "translateY(12px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: reduced.matches ? 0 : 370 },
      );
    }
    const load = smooth(t, 0.46, 1.49) * (1 - smooth(t, 3.44, 3.96));
    const approach = smooth(t, 0.08, 0.8) * (1 - smooth(t, 1, 1.56));
    const ocean = smooth(t, 1.46, 1.91) * (1 - smooth(t, 2.44, 2.92));
    const land = 1 - smooth(t, 1.46, 1.92) + smooth(t, 3.38, 3.91);
    freight.body.scale.setScalar(land);
    freight.body.position.set(-0.65 * approach, 0, -1 + 1.1 * approach);
    const open = smooth(load, 0, 0.18) * (1 - smooth(load, 0.84, 1));
    freight.door.position.y = open * 1.39;
    freight.door.scale.y = 1 - open;
    const lift = smooth(load, 0.12, 0.42);
    const inside = smooth(load, 0.42, 0.84);
    const height = lift * 1.24;
    const depth = freight.body.position.z;
    vehicle.position.set(
      -1.45 + lift * 1.43,
      height,
      2.6 + (depth - 2.6) * inside,
    );
    vehicle.scale.setScalar((1 - 0.18 * lift) * land);
    vehicle.rotation.y = 0.12 * (1 - lift);
    boxes.forEach((box, i) => {
      box.position.set(
        1.88 + (i % 2) * 0.85 + lift * 0.5,
        Math.floor(i / 2) * 1.045 + height,
        3 + (depth - 3) * inside,
      );
      box.scale.setScalar(land);
    });
    boat.visible = ocean > 0.3;
    boat.scale.setScalar(ocean);
    boat.position.set((2 - t) * 3, -0.19, 0);
    boat.rotation.z = Math.sin(t * 11) * 0.024;
    world.rotation.y =
      0.49 +
      rotation -
      0.76 * approach +
      0.26 * ocean -
      0.7 * smooth(t, 3.4, 4);
    const distance = Math.max(15.2, 24 / camera.aspect) - 1.5 * approach;
    camera.position.set(0, 6.8 + approach * 2.7 - ocean * 2, distance);
    camera.lookAt(0, 1.6, 0.5);
    find("line").style.transform = "scaleX(" + t / 4 + ")";
    drawRoute(step === 3 ? clamp((t - 2.45) * 2) : 1);
    renderer.render(scene, camera);
    if (
      Math.abs(target - progress) > 0.0002 ||
      Math.abs(turn + hover - rotation) > 0.001
    )
      schedule();
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(render);
  }
  function scroll() {
    target =
      4 *
      clamp(
        -wrap.getBoundingClientRect().top /
          Math.max(1, wrap.offsetHeight - intro.offsetHeight),
      );
    schedule();
  }
  function resize() {
    const w = studio.clientWidth,
      h = studio.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    scroll();
  }
  let lastX = null;
  studio.onpointerdown = (e) => {
    lastX = e.clientX;
    studio.setPointerCapture(e.pointerId);
  };
  studio.onlostpointercapture = () => {
    lastX = null;
  };
  studio.onpointermove = (e) => {
    if (lastX !== null) {
      turn += (e.clientX - lastX) * 0.012;
      lastX = e.clientX;
    } else if (!reduced.matches && e.pointerType === "mouse") {
      hover = 0.42 * (e.offsetX / studio.clientWidth - 0.5);
    }
    schedule();
  };
  studio.onpointerleave = () => {
    hover = 0;
    schedule();
  };
  studio.onkeydown = (e) => {
    if (!["ArrowRight", "ArrowLeft"].includes(e.key)) return;
    e.preventDefault();
    turn += e.key === "ArrowRight" ? 0.35 : -0.35;
    schedule();
  };
  find("explore").onclick = (e) => {
    e.preventDefault();
    const next = Math.min(4, Math.floor(target + 0.12) + 1);
    window.scrollTo({
      top:
        wrap.offsetTop + ((wrap.offsetHeight - intro.offsetHeight) * next) / 4,
      behavior: reduced.matches ? "instant" : "smooth",
    });
  };
  window.addEventListener("scroll", scroll, { passive: true });
  new ResizeObserver(resize).observe(studio);
  renderer.domElement.addEventListener("webglcontextlost", () =>
    wrap.classList.remove("immersive"),
  );
  T.DefaultLoadingManager.onLoad = schedule;
  wrap.classList.add("immersive");
  resize();
}
if (!navigator.connection?.saveData && !reduced.matches) {
  try {
    initialize();
  } catch (error) {
    console.warn("Recorrido ligero", error);
  }
}
