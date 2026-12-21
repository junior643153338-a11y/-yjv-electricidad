import { toggleMenu } from "./menu.js";
import { gsap, ScrollTrigger } from "./lib/vendor.js";
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const anchors = all("nav a");
function navigate() {
  $("header").classList.toggle("scrolled", scrollY > 32);
  const current =
    scrollY + innerHeight >= document.documentElement.scrollHeight - 5
      ? anchors.at(-1)
      : anchors
          .filter(
            (a) => $(a.hash).getBoundingClientRect().top < innerHeight * 0.4,
          )
          .at(-1);
  anchors.forEach((a) => a.classList.toggle("active", a === current));
}
addEventListener("scroll", navigate, { passive: true });
navigate();
const slides = [
  [
    "Industria papelera · Paraguay",
    "El futuro<br>del papel",
    "Transformamos papel recuperado en productos de higiene para los hogares del Paraguay.",
    "Bobina madre",
    "Una gran bobina reúne el papel producido en continuo. En la transformación, el papel se rebobina y se corta para obtener rollos de uso doméstico.",
  ],
  [
    "Planta industrial · Ñemby",
    "El pulso<br>de la planta",
    "Más de 30 años de experiencia en la fabricación de papel sanitario en Paraguay.",
    "Rodillos",
    "En una línea papelera, los rodillos guían la hoja continua y ayudan a retirar el agua antes del secado.",
  ],
  [
    "Reciclaje · Paraguay",
    "Fibras con<br>otra vida",
    "El papel recuperado vuelve a ser materia prima en la planta de Ñemby.",
    "Fibra recuperada",
    "La separación de las fibras permite formar una nueva hoja de papel a partir de material recuperado.",
  ],
];
let slide = 0;
const dialog = $("dialog"),
  body = $("#body");
$("#close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
function showSlide(n) {
  slide = (n + 3) % 3;
  const [top, title, lead, hot] = slides[slide];
  $("#eyebrow").textContent = top;
  $("h1").innerHTML = title + "<span>.</span>";
  $("#lead").textContent = lead;
  $("#hot span").textContent = hot;
  $("#hot").setAttribute("aria-label", hot);
  $(".base strong").textContent = "0" + (slide + 1);
  $(".track").style.setProperty("--progress", ((slide + 1) * 100) / 3 + "%");
  all("#film>img").forEach(
    (img, i) => (img.style.opacity = slide === i + 1 ? 1 : 0),
  );
  if (motion)
    gsap.fromTo(
      ".intro",
      { y: 18, opacity: 0.2 },
      { y: 0, opacity: 1, duration: 0.5, overwrite: true },
    );
}
all(".base button").forEach(
  (b, i) => (b.onclick = () => showSlide(slide + (i ? 1 : -1))),
);
$("#hot").onclick = () => {
  body.innerHTML =
    "<h3>" +
    slides[slide][3] +
    "</h3><p>" +
    slides[slide][4] +
    '</p><a class="cta" href="#fabrica">Ver proceso ↓</a>';
  body.querySelector("a").onclick = () => dialog.close();
  dialog.showModal();
};
if (motion) {
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: "#inicio",
      start: "top top",
      end: "bottom bottom",
      scrub: 0.45,
    },
  });
  timeline
    .to("#film", { scale: 2.5, ease: "power2.in", duration: 1 }, 0)
    .to(".intro,.base,#hot", { y: -60, autoAlpha: 0, duration: 0.6 }, 0)
    .fromTo(
      "#inside",
      { opacity: 0, scale: 1 },
      { opacity: 1, scale: 1.16, duration: 0.52 },
      0.48,
    );
  const canvas = $("#reel canvas"),
    ctx = canvas.getContext("2d"),
    photo = $("#reel img");
  photo.decode().then(() => {
    const texture = document.createElement("canvas");
    texture.width = texture.height = 550;
    texture
      .getContext("2d")
      .drawImage(photo, 1236, 135, 480, 600, 0, 0, 550, 550);
    // Keep the steel axle stationary by sampling paper from the opposite side.
    const face = texture.getContext("2d");
    face.setTransform(-1, 0, 0, 1, 550, 0);
    face.drawImage(photo, 1476, 135, 240, 600, 275, 0, 275, 550);
    let last = 0;
    gsap.ticker.add((time) => {
      if (slide || scrollY > innerHeight || time - last < 0.04) return;
      last = time;
      ctx.setTransform(1, 0, 0, 1.25, 240, 300);
      ctx.rotate(time * 0.42 + scrollY * 0.004);
      ctx.drawImage(texture, -240, -240, 480, 480);
    });
  });
}
const stages = [
  [
    "Papel recuperado",
    "El recorrido empieza con papel usado. Se clasifica el material y se apartan elementos que dificultan su reciclaje.",
  ],
  [
    "Preparación de la pulpa",
    "El agua y la agitación separan las fibras. El filtrado ayuda a retirar impurezas antes de formar la hoja.",
  ],
  [
    "Fabricación",
    "La suspensión de fibras se extiende sobre una malla. El prensado y el secado permiten obtener una hoja continua.",
  ],
  [
    "Transformación",
    "El papel de la bobina madre se rebobina y se corta en rollos. Algunas presentaciones llevan un relieve llamado gofrado.",
  ],
  [
    "Empaquetado",
    "Los rollos se agrupan y se protegen. El catálogo incluye paquetes de cuatro rollos con diferentes metrajes.",
  ],
  [
    "Distribución",
    "El producto envasado queda listo para despacho. Las entregas y el volumen se coordinan con ventas en Ñemby.",
  ],
];
let plant,
  currentStage = 0;
function stage(i, focus = true) {
  currentStage = (i + 6) % 6;
  $("#number").textContent = "Estación 0" + (currentStage + 1) + " / 06";
  $("#stage").textContent = stages[currentStage][0];
  $("#description").textContent = stages[currentStage][1];
  if (focus) plant?.focus(currentStage);
}
stage(0, false);
all(".floor .controls button").forEach(
  (b, i) => (b.onclick = () => stage(currentStage + (i ? 1 : -1))),
);
all(".zoom button").forEach(
  (b, i) =>
    (b.onclick = () =>
      i === 2 ? plant?.reset() : plant?.zoom(i ? 0.8 : 1.25)),
);
const brands = all(".brands a");
for (const brand of brands) {
  const mark = document.createElement("img");
  mark.src = "marcas/" + brand.textContent.toLowerCase() + ".webp";
  mark.alt = "";
  brand.prepend(mark);
}
let selected, renderProduct;
function choose(a) {
  selected = a;
  brands.forEach((b) => b.classList.toggle("active", b === a));
  $("#name").textContent = a.textContent;
  $("#format").textContent = a.dataset.format;
  $("#details").textContent = a.dataset.details;
  $("#info").href = a.href;
  $("#unit").textContent =
    a.dataset.rolls === "4" ? "Cantidad de paquetes" : "Cantidad de rollos";
  $("#qty").value = 1;
  displayModel(a);
}
function displayModel(a) {
  renderProduct?.([
    a.textContent,
    a.dataset.color,
    +a.dataset.rolls,
    a.dataset.format,
  ]);
}
brands.forEach(
  (a) =>
    (a.onclick = (e) => {
      e.preventDefault();
      choose(a);
    }),
);
const query = new URLSearchParams(location.search);
choose(
  brands.find((a) => a.textContent === query.get("producto")) || brands[0],
);
const qty = $("#qty");
all(".quantity button").forEach(
  (b, i) => (b.onclick = () => (i ? qty.stepUp() : qty.stepDown())),
);
let basket = {};
try {
  basket = JSON.parse(sessionStorage.getItem("cartonbox")) || {};
} catch {}
function update() {
  const count = Object.keys(basket).length;
  $("#count").textContent = count ? "(" + count + ")" : "";
  try {
    sessionStorage.setItem("cartonbox", JSON.stringify(basket));
  } catch {}
}
update();
function lines() {
  const container = $("#lines");
  container.replaceChildren();
  brands.forEach((a) => {
    const name = a.textContent;
    if (!basket[name]) return;
    const row = document.createElement("div");
    row.className = "row";
    row.textContent =
      name +
      " · " +
      basket[name] +
      (a.dataset.rolls === "4" ? " paq." : " rollos") +
      " · " +
      a.dataset.format;
    const remove = document.createElement("button");
    remove.textContent = "Quitar";
    remove.onclick = () => {
      delete basket[name];
      update();
      lines();
    };
    row.append(remove);
    container.append(row);
  });
  $("#send").hidden = !container.children.length;
  if ($("#send").hidden) container.textContent = "Tu lista está vacía.";
}
function quote() {
  toggleMenu(false);
  body.replaceChildren($("#request").content.cloneNode(true));
  lines();
  $("#more").onclick = () => {
    dialog.close();
    $("#catalogo").scrollIntoView();
  };
  $("#send").onsubmit = (e) => {
    e.preventDefault();
    $("#send").remove();
    $("#more").remove();
    all(".row button").forEach((b) => b.remove());
    $("dialog h3").textContent = "Consulta simulada";
    $("dialog p").textContent =
      "Simulación completada. No se enviaron datos ni se generó un pedido.";
    basket = {};
    update();
    dialog.scrollTop = 0;
  };
  dialog.showModal();
  dialog.scrollTop = 0;
}
all(".quote").forEach((b) => (b.onclick = quote));
$("#add").onsubmit = (e) => {
  e.preventDefault();
  const name = selected.textContent;
  basket[name] = (basket[name] || 0) + qty.valueAsNumber;
  update();
  quote();
};
if (location.hash === "#presupuesto") quote();
const eco = [
  "La recolección separada permite aprovechar el papel descartado.",
  "Al deshacer el papel en agua se liberan las fibras que pueden volver a utilizarse.",
  "Las fibras forman otra hoja. Tras el secado y el corte, se obtiene un nuevo producto sanitario.",
];
let spin,
  step = 0;
function change(i) {
  step = i;
  $("#ecoText").textContent = eco[i];
  all("#steps button").forEach((b, j) => b.classList.toggle("active", j === i));
  spin?.(i);
}
change(0);
all("#steps button").forEach((b, i) => (b.onclick = () => change(i)));
function load(id, init) {
  const el = $(id);
  const observer = new IntersectionObserver(
    async ([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      try {
        init(await import("./models.js?v=3"));
      } catch (error) {
        console.error(error);
        el.innerHTML = "<p>Activá WebGL para explorar el modelo 3D.</p>";
      }
    },
    { rootMargin: "600px" },
  );
  observer.observe(el);
}
load("#factory", (m) => {
  plant = m.factory(stage);
  if (motion)
    ScrollTrigger.create({
      trigger: "#fabrica",
      start: "top bottom",
      end: "bottom top",
      onUpdate: (s) => plant.scroll(s.progress),
    });
});
load("#productModel", (m) => {
  renderProduct = m.product;
  displayModel(selected);
});
load("#cycle", (m) => {
  spin = m.cycle();
  spin(step);
  if (motion)
    ScrollTrigger.create({
      trigger: "#ciclo",
      start: "top 65%",
      end: "bottom 45%",
      onUpdate: (s) => change(Math.min(2, Math.floor(s.progress * 3))),
    });
});
all(".showcase a").forEach((link) => {
  link.onclick = (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    const brand = brands.find(
      (a) => a.textContent === link.querySelector("img").alt,
    );
    choose(brand);
    history.replaceState(null, "", link.href);
    $("#catalogo").scrollIntoView();
  };
});
