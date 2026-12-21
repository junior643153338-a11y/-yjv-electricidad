import { products, byId, search, simulateOrder } from "./catalog.js";
import { gsap, ScrollTrigger } from "./lib/vendor.js";
gsap.registerPlugin(ScrollTrigger);
const $ = (s) => document.querySelector(s),
  all = (s) => [...document.querySelectorAll(s)];
const motion = !matchMedia("(prefers-reduced-motion: reduce)").matches;
const menu = $("#hamburger");
function toggle(open) {
  $("nav").classList.toggle("open", open);
  menu.setAttribute("aria-expanded", String(open));
  menu.textContent = open ? "×" : "☰";
}
menu.onclick = () => toggle(!$("nav").classList.contains("open"));
$("header").addEventListener("click", (e) => {
  if (e.target.closest("a")) toggle(false);
});
function header() {
  $("header").classList.toggle("solid", scrollY > 25);
}
addEventListener("scroll", header, { passive: true });
header();
function campaign() {
  const flavors = [
    [
      "frutilla",
      "#ffe7ed",
      "#ff97bc",
      "#de1642",
      "La cremosidad de siempre, con todo el sabor de la frutilla.",
    ],
    [
      "durazno",
      "#fff1dc",
      "#ffa974",
      "#c74313",
      "La dulzura del durazno en un yoghurt suave y cremoso.",
    ],
    [
      "coco",
      "#dffbff",
      "#66d6ec",
      "#006981",
      "Un toque tropical de coco para tu pausa de cada día.",
    ],
    [
      "vainilla",
      "#fff8dd",
      "#ffdf72",
      "#99500d",
      "El sabor delicado de la vainilla en cada sorbo.",
    ],
  ];
  const video = $("video"),
    bottle = $("#bottle"),
    poster = $("#poster");
  let current = 0,
    visible = true;
  function play() {
    if (visible && motion) video.play().catch(() => {});
    else video.pause();
  }
  new IntersectionObserver(([e]) => {
    visible = e.isIntersecting;
    play();
  }).observe($("#hero"));
  function show(i, animate = true) {
    current = (i + 4) % 4;
    const p = products[current];
    const [name, wash, scene, fruit, desc] = flavors[current];
    const palette = { "--wash": wash, "--scene": scene, "--fruit": fruit };
    if (animate && motion) {
      gsap.to("#hero", { ...palette, duration: 0.48, overwrite: true });
      gsap.fromTo(
        ".copy em,.copy p",
        { opacity: 0.1 },
        { opacity: 1, duration: 0.48, overwrite: true },
      );
      gsap.fromTo(
        bottle,
        { xPercent: -25, rotation: -13, opacity: 0.1 },
        {
          xPercent: -50,
          rotation: 12,
          opacity: 1,
          duration: 0.72,
          overwrite: "auto",
        },
      );
      gsap.fromTo(
        ".stage",
        { opacity: 0.4 },
        { opacity: 1, duration: 0.55, overwrite: "auto" },
      );
    } else gsap.set("#hero", palette);
    $("#discover").href = p.path;
    $(".copy em").textContent = "de " + name;
    $(".copy p").textContent = desc;
    $(".slide strong").textContent = "0" + (current + 1);
    $(".rail").style.setProperty("--fill", (current + 1) * 25 + "%");
    all("#flavors button").forEach((b, j) =>
      b.setAttribute("aria-pressed", j === current),
    );
    bottle.src = "img/" + p.id + ".webp";
    bottle.alt = p.name;
    poster.src = "img/flavor" + current + ".webp";
    if (motion) {
      video.poster = poster.src;
      video.src = "img/flavor" + current + ".mp4";
      play();
    }
  }
  show(0, false);
  all("#flavors button").forEach((b, i) => (b.onclick = () => show(i)));
  all(".slide button").forEach(
    (b, i) => (b.onclick = () => show(current + (i ? 1 : -1))),
  );
  if (motion) {
    gsap.to(bottle, {
      y: 10,
      xPercent: -50,
      yPercent: -50,
      x: 0,
      duration: 2.25,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut",
    });
    ScrollTrigger.matchMedia({
      "(min-height:626px)": () => {
        let last = 0;
        ScrollTrigger.create({
          trigger: "#campaign",
          start: "top top",
          end: "bottom bottom",
          onUpdate: (s) => {
            const next = Math.min(3, Math.floor(s.progress * 4));
            if (next !== last) {
              last = next;
              show(next);
            }
            gsap.set(".stage", {
              scale: 1 + 0.055 * Math.sin(s.progress * Math.PI * 4),
              rotation: -5 * Math.sin(s.progress * Math.PI * 4),
            });
          },
        });
      },
    });
  }
}
function catalog() {
  const input = $("#buscar input"),
    category = $("#category");
  function filter() {
    const matches = search(
      input.value,
      category.selectedIndex ? category.value : "",
    );
    all(".family").forEach((section) => {
      const cards = [...section.querySelectorAll("article")];
      cards.forEach((card) => {
        card.hidden = !matches.has(+card.dataset.id);
      });
      section.hidden = cards.every((c) => c.hidden);
    });
    $("#empty").hidden = !!$(".family:not([hidden])");
    ScrollTrigger.refresh();
  }
  input.oninput = category.onchange = filter;
  $("#clear").onclick = () => {
    input.value = "";
    category.selectedIndex = 0;
    filter();
  };
  if (motion)
    all(".family").forEach((section) => {
      gsap.fromTo(
        section.querySelector("h3 img"),
        { scale: 1.14, yPercent: -5 },
        {
          scale: 1.02,
          yPercent: 0,
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "top top",
            scrub: 0.6,
          },
        },
      );
      gsap.fromTo(
        section.querySelectorAll(".visual img"),
        { rotation: -8, yPercent: 9 },
        {
          rotation: 4,
          yPercent: -5,
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.5,
          },
        },
      );
    });
  const focusSearch = () => {
    if (location.hash === "#buscar") input.focus({ preventScroll: true });
  };
  addEventListener("hashchange", focusSearch);
  focusSearch();
}
const dialog = $("dialog"),
  panel = $("#panel");
$(".close").onclick = () => dialog.close();
dialog.onclick = (e) => {
  if (e.target === dialog && e.clientX < dialog.getBoundingClientRect().left)
    dialog.close();
};
function openPanel(content) {
  toggle(false);
  panel.innerHTML = content;
  if (!dialog.open) dialog.showModal();
  dialog.scrollTop = 0;
}
let cart = [],
  selection = [];
try {
  cart = JSON.parse(sessionStorage.getItem("lacto-order")) || [];
  selection = JSON.parse(sessionStorage.getItem("lacto-compare")) || [];
} catch {}
cart = Array.isArray(cart)
  ? cart.filter(
      (line) =>
        Number.isSafeInteger(line?.id) &&
        Number.isSafeInteger(line.qty) &&
        line.qty > 0 &&
        Number.isInteger(line.format) &&
        byId(line.id)?.formats[line.format],
    )
  : [];
selection = Array.isArray(selection)
  ? selection.filter((id) => Number.isInteger(id) && byId(id)).slice(0, 3)
  : [];
function update() {
  try {
    sessionStorage.setItem("lacto-order", JSON.stringify(cart));
    sessionStorage.setItem("lacto-compare", JSON.stringify(selection));
  } catch {}
  $("#badge").textContent = cart.length;
  $("header .order").setAttribute("aria-label", "Mi pedido (" + cart.length + ")");
  if ($("#compareList"))
    $("#compareList span").textContent = "(" + selection.length + ")";
  all(".compare").forEach((btn) => {
    const chosen = selection.includes(
      Number(btn.closest("[data-id]").dataset.id),
    );
    btn.classList.toggle("chosen", chosen);
    btn.textContent = chosen ? "Ver comparación" : "+ Comparar";
  });
}
function compare() {
  const list = selection.map(byId);
  const keys = [...new Set(list.flatMap((p) => Object.keys(p.nutrition)))];
  const table = list.length
    ? '<div class="table"><table><thead><tr><th>Producto</th>' +
      list.map((p) => "<th>" + p.name + "</th>").join("") +
      "</tr></thead><tbody>" +
      ["Porción", ...keys]
        .map(
          (k) =>
            "<tr><td>" +
            k +
            "</td>" +
            list
              .map(
                (p) =>
                  "<td>" +
                  (k === "Porción" ? p.portion : p.nutrition[k] || "—") +
                  "</td>",
              )
              .join("") +
            "</tr>",
        )
        .join("") +
      "</tbody></table></div>"
    : "";
  openPanel(
    "<h3>Comparar productos</h3><p>Valores por porción publicada. Revisá la cantidad y la unidad antes de comparar. El guion indica que falta el dato.</p>" +
      table +
      list
        .map(
          (p) =>
            '<div class="line"><span>' +
            p.name +
            '</span><button data-remove="' +
            p.id +
            '">Quitar</button></div>',
        )
        .join("") +
      (list.length < 3
        ? '<label>Añadir producto<select id="another"><option value="">Elegir producto</option>' +
          products
            .filter((p) => !list.includes(p))
            .map((p) => '<option value="' + p.id + '">' + p.name + "</option>")
            .join("") +
          "</select></label>"
        : "<p>Quitá uno para comparar otro producto.</p>"),
  );
  all("[data-remove]").forEach(
    (b) =>
      (b.onclick = () => {
        selection = selection.filter((id) => id !== +b.dataset.remove);
        update();
        compare();
      }),
  );
  if ($("#another"))
    $("#another").onchange = (e) => {
      if (e.target.value) {
        selection.push(+e.target.value);
        update();
        compare();
      }
    };
}
all(".compare").forEach(
  (b) =>
    (b.onclick = () => {
      const id = +b.closest("[data-id]").dataset.id;
      if (!selection.includes(id) && selection.length < 3) selection.push(id);
      update();
      compare();
    }),
);
if ($("#compareList")) $("#compareList").onclick = compare;
function order() {
  const lines = cart
    .map(({ id, format, qty }, i) => {
      const p = byId(id);
      return (
        '<div class="line"><img alt="" src="img/' +
        id +
        '.webp"><span>' +
        p.name +
        "<br>" +
        p.formats[format] +
        " × " +
        qty +
        '</span><button data-index="' +
        i +
        '">Quitar</button></div>'
      );
    })
    .join("");
  openPanel(
    "<h3>Mi pedido</h3><p>Simulación mayorista · Sin envío de datos</p>" +
      (lines || "<p>Tu pedido está vacío.</p>") +
      '<a class="link" href="./#productos">+ Elegir productos</a>' +
      (cart.length
        ? '<form id="send"><label>Perfil<select><option>Distribuidor</option><option>Comercio</option><option>Importador</option></select></label><label>Empresa<input required maxlength="80"></label><label>Ciudad y país<input required maxlength="100"></label><label>Correo comercial<input required type="email"></label><button class="primary">Simular solicitud</button></form>'
        : ""),
  );
  panel.querySelector("a").onclick = () => dialog.close();
  all("[data-index]").forEach(
    (b) =>
      (b.onclick = () => {
        cart.splice(+b.dataset.index, 1);
        update();
        order();
      }),
  );
  if ($("#send"))
    $("#send").onsubmit = (e) => {
      e.preventDefault();
      const blank = all("#send input").find((input) => !input.value.trim());
      if (blank) {
        blank.value = "";
        blank.reportValidity();
        return;
      }
      const receipt = simulateOrder(cart);
      cart = [];
      update();
      openPanel(
        "<h3>Solicitud simulada</h3><p>Presentaciones: " +
          receipt.length +
          ". No se enviaron datos ni se registró un pedido real.</p>" +
          lines.replace(/<button[^>]*>Quitar<\/button>/g, ""),
      );
    };
}
all(".order").forEach((b) => (b.onclick = order));
function detail() {
  const p = byId(document.body.dataset.id);
  if ($("#variant"))
    $("#variant").onchange = (e) => location.assign(e.target.value);
  $("#add").onsubmit = (e) => {
    e.preventDefault();
    const format = $("#format").selectedIndex,
      qty = $("#quantity").valueAsNumber;
    const line = cart.find((x) => x.id === p.id && x.format === format);
    if (line) line.qty += qty;
    else cart.push({ id: p.id, format, qty });
    update();
    order();
  };
  import("./viewer.js")
    .then((m) => m.display(p, motion))
    .catch(() => {
      $("#mount").hidden = true;
      $(".flat").hidden = false;
      $("#zoom").hidden = true;
      $("#hint").textContent = "Vista del envase";
    });
}
addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
update();
if ($("#hero")) {
  campaign();
  catalog();
} else detail();
