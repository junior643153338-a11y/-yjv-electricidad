import { services } from "./operations.js";
import { call } from "./data.js";
import { demo } from "./mode.js";
const $ = (s) => document.querySelector(s);
const scenes = [
  [
    "city",
    "Asunción despierta.",
    "La jornada empieza con los destinos y los horarios de cada empresa.",
  ],
  [
    "prep",
    "Cada sobre en orden.",
    "Preparamos los documentos y agrupamos las entregas por zona.",
  ],
  [
    "ride",
    "En ruta.",
    "De una oficina a otra, seguimos el orden de las visitas programadas.",
  ],
  [
    "handoff",
    "En las manos correctas.",
    "Entregamos la documentación al destinatario y gestionamos el cobro acordado.",
  ],
  [
    "phone",
    "Entrega registrada.",
    "La empresa puede consultar el estado de su envío con el código de seguimiento en el panel.",
  ],
  [
    "end",
    "Cierre de jornada.",
    "Revisamos lo entregado, los cobros por liquidar y las visitas que hay que reprogramar.",
  ],
];
const descriptions = [
  "Trasladamos sobres y paquetes entre tu oficina, sucursales y clientes.",
  "Entregamos facturas y recibos con la referencia de cada documento.",
  "Organizamos listas de destinatarios y agrupamos la documentación por zona.",
  "Registramos los importes cobrados y el saldo por liquidar a tu empresa.",
  "Coordinamos fechas y frecuencias para los recorridos habituales.",
  "Contanos qué necesitás retirar, dónde entregarlo y en qué horarios.",
];
const lead = $("#lead");
lead.service.innerHTML = services
  .map((s) => "<option>" + s + "</option>")
  .join("");
function frequency() {
  const recurring = lead.type.selectedIndex === 1;
  lead.frequency.closest("label").hidden = !recurring;
  lead.frequency.required = recurring;
  lead.frequency.disabled = !recurring;
}
lead.type.onchange = frequency;
frequency();
$("#info").textContent = demo
  ? "Demostración local. Usá datos ficticios. Las solicitudes aparecen en el panel de prueba de este navegador."
  : "Dejanos tus datos para coordinar una propuesta. El servicio recurrente queda sujeto a confirmación.";
if (demo) $("#lead button").textContent = "Guardar prueba ↗";
lead.onsubmit = async (e) => {
  e.preventDefault();
  const button = $("#lead button");
  button.disabled = true;
  try {
    await call("lead", Object.fromEntries(new FormData(lead)));
    lead.reset();
    frequency();
    $("output").textContent = demo
      ? "Guardada en Solicitudes del propietario de prueba."
      : "Solicitud recibida para revisión.";
  } catch (e) {
    $("output").textContent = e.message;
  } finally {
    button.disabled = false;
  }
};
$("#service").innerHTML = services
  .map(
    (s, i) =>
      '<details name="offers" ' +
      (!i ? "open" : "") +
      "><summary>" +
      s +
      '</summary><img loading="lazy" alt="" src="media/' +
      scenes[[2, 3, 1, 4, 0, 5][i]][0] +
      '.webp"><p>' +
      descriptions[i] +
      '</p><a href="#consulta">Solicitar servicio ↗</a></details>',
  )
  .join("");
document.querySelectorAll("details").forEach((d, i) => {
  d.querySelector("a").onclick = () => {
    lead.service.selectedIndex = i;
    lead.type.selectedIndex = i === 4 ? 1 : 0;
    frequency();
  };
  d.ontoggle = () => {
    if (!$("#service [open]")) d.open = true;
  };
});
$("#menu").onclick = () =>
  $("#menu").setAttribute(
    "aria-expanded",
    $("header").classList.toggle("open"),
  );
$("header").addEventListener("click", (e) => {
  if (e.target.closest("a")) {
    $("header").classList.remove("open");
    $("#menu").setAttribute("aria-expanded", false);
  }
});
const motion = !matchMedia("(prefers-reduced-motion:reduce)").matches;
let playing = motion;
const chapters = scenes.map(([file, title, desc], i) => {
  const article = document.createElement("article");
  article.innerHTML =
    '<video data-file="' +
    file +
    '" poster="media/' +
    file +
    '.webp" muted loop playsinline preload="none"></video><div><small>0' +
    (i + 1) +
    " / 06 · Una jornada con DENCAR</small><h2>" +
    title +
    "</h2><p>" +
    desc +
    "</p></div>";
  $("#chapters").append(article);
  const button = document.createElement("button");
  button.setAttribute("aria-label", title);
  button.onclick = () =>
    scrollTo({
      top:
        story.offsetTop + ((story.offsetHeight - stage.offsetHeight) * i) / 5,
    });
  $("#steps").append(button);
  return { article, button, video: article.querySelector("video") };
});
const story = $("#jornada"),
  stage = $(".stage"),
  hero = $(".cover video");
function video(v, active) {
  if (!active || !playing || document.hidden) {
    if (!v.paused) v.pause();
    return;
  }
  if (!v.src) {
    v.muted = true;
    v.src = "media/" + v.dataset.file + ".mp4";
  }
  if (v.paused) v.play().catch(() => {});
}
function draw() {
  $("header").classList.toggle("solid", scrollY > 50);
  const rect = story.getBoundingClientRect();
  const progress = Math.min(
    5,
    Math.max(0, (-rect.top / (rect.height - stage.offsetHeight)) * 5),
  );
  video(hero, rect.top > 0);
  chapters.forEach(({ article, button, video: v }, i) => {
    const current = Math.round(progress) === i;
    const diff = progress - i;
    const fraction = Math.max(0, Math.min(1, (diff + 0.82) / 0.64));
    article.style.opacity = motion
      ? i === 0
        ? 1
        : fraction * fraction * (3 - 2 * fraction)
      : Number(current);
    article.lastChild.style.opacity = motion
      ? Math.max(0, Math.min(1, (0.5 - Math.abs(diff)) * 5))
      : Number(current);
    article.setAttribute("aria-hidden", !current);
    if (motion)
      v.style.transform =
        "scale(" + (1.08 + 0.07 * Math.min(1, Math.max(-1, diff))) + ")";
    button.setAttribute("aria-current", current);
    video(v, current && rect.top < innerHeight && rect.bottom > 0);
  });
  $("#play").textContent = playing ? "Ⅱ" : "▷";
  $("#play").setAttribute(
    "aria-label",
    playing ? "Pausar vídeos" : "Reproducir vídeos",
  );
}
$("#play").onclick = () => {
  playing = !playing;
  draw();
};
let frame;
for (const event of ["scroll", "resize", "pageshow", "visibilitychange"])
  addEventListener(
    event,
    () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    },
    { passive: true },
  );
draw();
