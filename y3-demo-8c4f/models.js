const stage = find("#stage");
const world = find("#world");
const viewer = find("#viewer");
const tabs = all("#tabs button");
const stone = "#e1d7c3",
  oak = "#ab7140",
  black = "#272727";
const glass = "linear-gradient(145deg,#91acb3,#3c555d 60%,#ba905c)";
const timber =
  "repeating-linear-gradient(90deg,#905533 0px,#ae7346 4px,#75472a 5px)";

// Each box is centred at (x, y, z), with positive y pointing upwards.
function box(x, y, z, width, height, depth, material) {
  function face(w, h, rotation, distance, shade) {
    const plane = document.createElement("div");
    Object.assign(plane.style, {
      width: w + "px",
      height: h + "px",
      left: -w / 2 + "px",
      top: -h / 2 + "px",
      transform:
        "translate3d(" +
        x +
        "px," +
        -y +
        "px," +
        z +
        "px) " +
        rotation +
        " translateZ(" +
        distance +
        "px)",
      background: material,
      filter: "brightness(" + shade + ")",
      boxShadow: "inset 0 0 1px #0003",
    });
    world.append(plane);
  }
  face(width, height, "", depth / 2, 1);
  face(width, height, "rotateY(180deg)", depth / 2, 0.72);
  face(depth, height, "rotateY(90deg)", width / 2, 0.78);
  face(depth, height, "rotateY(-90deg)", width / 2, 0.89);
  face(width, depth, "rotateX(90deg)", height / 2, 1.14);
  face(width, depth, "rotateX(-90deg)", height / 2, 0.57);
}
function villa() {
  box(0, -86, 0, 410, 13, 320, "#747952");
  box(0, -77, 5, 364, 6, 270, stone);
  box(30, -73, 99, 270, 3, 68, "linear-gradient(120deg,#2c818e,#84d2d2)");
  for (let level = 0; level < 2; level++) {
    const y = -37 + level * 82;
    const x = level ? 14 : -14;
    box(x, y, -34, 290, 74, 154, glass);
    box(x, y + 41, -34, 332, 9, 186, stone);
    box(x - 144, y, -33, 12, 75, 182, stone);
    box(x + 144, y, -33, 12, 75, 182, stone);
    box(x - 82, y, 46, 70, 74, 7, timber);
    for (let i = 0; i < 7; i++) box(x - 46 + i * 30, y, 44, 2, 74, 3, black);
    box(x + 151, y, -68, 3, 74, 68, oak);
    for (let i = 0; i < 5; i++) box(x + 100 + i * 9, y, 53, 4, 74, 12, oak);
  }
  for (let i = 0; i < 3; i++) {
    box(-151, -70, 79 + i * 22, 48, 8, 17, oak);
    box(-151, -64, 79 + i * 22, 46, 5, 16, "#fff7e3");
  }
  for (let i = 0; i < 8; i++)
    box(-186, -64, -96 + i * 22, 24, 23 + (i % 3) * 6, 21, "#53613d");
}
function room() {
  box(0, -94, 0, 350, 10, 256, timber);
  box(0, 6, -124, 350, 190, 8, stone);
  box(-171, 6, 4, 8, 190, 248, stone);
  box(-166, 12, 0, 3, 151, 172, glass);
  for (let z = -85; z <= 85; z += 42.5) box(-163, 12, z, 4, 152, 4, black);
}
function lounge() {
  room();
  box(0, -88, 32, 232, 3, 148, "#c4ae95");
  box(-22, -64, -51, 202, 40, 69, "#a29686");
  box(-22, -38, -82, 202, 55, 14, "#c2b49e");
  for (let i = 0; i < 3; i++) {
    box(-85 + 63 * i, -39, -46, 61, 15, 55, "#e9dcc6");
    box(-85 + 63 * i, -21, -68, 60, 36, 14, "#eee0ca");
  }
  box(-15, -57, 43, 118, 7, 55, oak);
  box(-15, -73, 43, 76, 26, 37, black);
  box(-40, -51, 48, 29, 5, 20, stone);
  box(120, -6, -88, 59, 165, 49, oak);
  for (let i = 0; i < 5; i++) box(120, -67 + i * 32, -62, 50, 26, 4, "#523421");
  box(-19, 40, -118, 110, 75, 4, black);
  box(
    -19,
    40,
    -115,
    104,
    69,
    3,
    "linear-gradient(45deg,#c08046,#eddcc8 52%,#666954 53%)",
  );
}
function kitchen() {
  room();
  for (let i = 0; i < 7; i++) {
    const x = -141 + i * 44;
    box(x, -55, -93, 43, 68, 52, oak);
    box(x, 58, -101, 43, 66, 36, "#dfcdb3");
    box(x, -29, -66, 26, 2, 2, black);
  }
  box(0, -18, -93, 327, 6, 56, "#f4efe6");
  box(105, -14, -93, 68, 3, 39, black);
  box(0, -55, 29, 186, 68, 67, timber);
  box(0, -17, 37, 204, 8, 91, "#eee7d8");
  for (let x of [-61, 0, 61]) {
    box(x, -65, 92, 5, 48, 5, black);
    box(x, -86, 92, 28, 5, 28, black);
    box(x, -39, 92, 36, 6, 29, oak);
  }
}
let yaw, tilt, zoom;
function draw() {
  const scale =
    zoom * Math.min(stage.clientWidth / 550, stage.clientHeight / 440);
  world.style.transform =
    "scale3d(" +
    [scale, scale, scale].join(",") +
    ") rotateX(" +
    tilt +
    "deg) rotateY(" +
    yaw +
    "deg)";
}
function reset() {
  yaw = -29;
  tilt = -24;
  zoom = 1;
  draw();
}
function loadModel(index) {
  tabs.forEach((tab, i) => tab.setAttribute("aria-pressed", i === index));
  world.replaceChildren();
  [villa, lounge, kitchen][index]();
  reset();
}
find(".explore").onclick = () => {
  viewer.showModal();
  loadModel(current);
};
tabs.forEach((tab, i) => (tab.onclick = () => loadModel(i)));
let start;
stage.onpointerdown = (event) => {
  stage.setPointerCapture(event.pointerId);
  start = { x: event.clientX, y: event.clientY, yaw, tilt };
};
stage.onpointermove = (event) => {
  if (!stage.hasPointerCapture(event.pointerId)) return;
  yaw = start.yaw + (event.clientX - start.x) * 0.55;
  tilt = Math.max(
    -85,
    Math.min(-3, start.tilt - (event.clientY - start.y) * 0.4),
  );
  draw();
};
all("#controls button").forEach(
  (button, i) =>
    (button.onclick = () => {
      if (i === 1) return reset();
      zoom = Math.max(0.6, Math.min(1.6, zoom + (i - 1) * 0.2));
      draw();
    }),
);
new ResizeObserver(() => {
  if (viewer.open) draw();
}).observe(stage);
