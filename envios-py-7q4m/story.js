const byId = (id) => document.getElementById(id);
const stories = {
  truck: [
    ["Tu camión en Madrid", "Preparamos el vehículo para su viaje a Paraguay."],
    [
      "Pieza a pieza",
      "Separamos la cabina y las ruedas del chasis para aprovechar el espacio.",
    ],
    ["Al contenedor", "Colocamos y sujetamos las piezas para la travesía."],
    [
      "Rumbo a Sudamérica",
      "El contenedor cruza el Atlántico y continúa su camino hasta Paraguay.",
    ],
    [
      "De vuelta al taller",
      "En Paraguay descargamos las piezas y volvemos a montar el camión.",
    ],
    [
      "Listo para rodar",
      "Coordinamos la entrega del camión en la dirección que indiques.",
    ],
  ],
  box: [
    [
      "La caja llega a casa",
      "Pedí tus cajas vacías en Madrid y alrededores. Cada una mide 55 × 55 × 80 cm.",
    ],
    [
      "Llénala a tu ritmo",
      "Guardá la ropa y los regalos para los tuyos. Avisanos cuando esté lista.",
    ],
    [
      "Pasamos a recogerla",
      "Recogemos la caja cerrada en tu domicilio y la cargamos en el contenedor.",
    ],
    [
      "Al otro lado del mar",
      "Tus cajas cruzan el Atlántico y siguen viaje hasta Paraguay.",
    ],
    [
      "Ya en Paraguay",
      "Descargamos las cajas y organizamos el reparto según la dirección de destino.",
    ],
    [
      "En manos de los tuyos",
      "Entregamos la caja en la dirección que elegiste en Paraguay.",
    ],
  ],
};
let mode = "truck";
const section = byId("viaje");
const stage = section.querySelector(".stage");
const slider = section.querySelector("input");
const ramp = (value, start, end) =>
  Math.max(0, Math.min(1, (value - start) / (end - start)));
function move(id, x, y, scale = 1, opacity = 1) {
  const style = byId(id).style;
  style.transform = `translate(${x}%,${y}%) scale(${scale})`;
  style.opacity = opacity;
}
function render(t) {
  const step = Math.round(t);
  slider.value = Math.round(t * 100);
  byId("step").textContent = "0" + (step + 1) + " / 06";
  const [title, detail] = stories[mode][step];
  byId("title").textContent = title;
  byId("detail").textContent = detail;
  byId("prev").disabled = step === 0;
  byId("next").disabled = step === 5;
  // Reverse the loading sequence on arrival.
  const phase = Math.min(t, 6 - t);
  const load = ramp(phase, 1.2, 2);
  const lid = ramp(phase, 2, 2.35);
  const sea = ramp(phase, 2.35, 2.8);
  const separate =
    ramp(t, 0.15, 1) * (1 - ramp(t, 4, 4.85)) * (1 - load * 0.72);
  const arrival = ramp(t, 4, 5);
  move(
    "truck",
    0,
    0,
    1 - 0.29 * separate - 0.52 * load,
    mode === "truck" ? 1 - lid : 0,
  );
  move("cab", 10 * separate, -27 * separate);
  move("front", 12 * separate, 22 * separate);
  move("back", -12 * separate, 22 * separate);
  move("box", 0, -7, 1 - 0.42 * load, mode === "box" ? 1 - lid : 0);
  move("ropa", 0, -72 + 57 * ramp(t, 0.3, 1), 0.69, ramp(t, 0.05, 0.35));
  move("oso", 4, -80 + 58 * ramp(t, 0.9, 1.38), 0.48, ramp(t, 0.68, 0.92));
  move("closed", 0, 0, 1, ramp(t, 1.35, 1.56));
  move(
    "container",
    -120 * (1 - load) + 55 * arrival,
    -5,
    1 - 0.75 * sea,
    load * (1 - sea),
  );
  byId("container").firstElementChild.style.transform =
    "translateY(" + (-100 + lid * 100) + "%)";
  byId("ocean").style.opacity = sea;
  move("ship", (t - 3) * 60, Math.sin(t * 12) * 2, 0.86, sea);
}
function distance() {
  return Math.max(1, section.offsetHeight - stage.offsetHeight);
}
function jump(step) {
  window.scrollTo(0, section.offsetTop + (distance() * step) / 5);
  render(step);
}
function update() {
  const progress = ramp(-section.getBoundingClientRect().top, 0, distance());
  render(progress * 5);
}
window.addEventListener("scroll", update, { passive: true });
window.addEventListener("resize", update);
slider.oninput = () => jump(slider.value / 100);
byId("next").onclick = () =>
  jump(Math.min(5, Math.round(slider.value / 100) + 1));
byId("prev").onclick = () =>
  jump(Math.max(0, Math.round(slider.value / 100) - 1));
function selectMode(value) {
  mode = value;
  document
    .querySelectorAll(".tabs button")
    .forEach((button) =>
      button.setAttribute("aria-pressed", button.dataset.mode === mode),
    );
  update();
}
document.querySelectorAll("[data-mode]").forEach(
  (button) =>
    (button.onclick = () => {
      selectMode(button.dataset.mode);
      jump(0);
    }),
);
selectMode(mode);
const menu = byId("menu");
menu.onclick = () =>
  menu.setAttribute(
    "aria-expanded",
    document.querySelector("nav").classList.toggle("show"),
  );
document.querySelector("nav").onclick = () => {
  document.querySelector("nav").classList.remove("show");
  menu.setAttribute("aria-expanded", "false");
};
// Scrub the journey by moving across the illustration with a mouse.
byId("scene").addEventListener("pointermove", (event) => {
  if (
    event.pointerType !== "mouse" ||
    Math.abs(stage.getBoundingClientRect().top) > 1
  )
    return;
  const bounds = byId("scene").getBoundingClientRect();
  jump(5 * ramp(event.clientX, bounds.left + 20, bounds.right - 20));
});

const reviewExamples = [
  byId("reviewText").textContent,
  "Me trajeron la caja a Getafe y pasaron a buscarla cuando la tuve lista.",
  "Me avisaron al entregar la moto en Asunción. Muy buena atención.",
];
let reviewIndex = 0;
function changeReview(direction) {
  reviewIndex =
    (reviewIndex + direction + reviewExamples.length) % reviewExamples.length;
  byId("reviewText").textContent = reviewExamples[reviewIndex];
}
byId("previousReview").onclick = () => changeReview(-1);
byId("nextReview").onclick = () => changeReview(1);
