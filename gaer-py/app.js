const $ = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia("(prefers-reduced-motion:reduce)").matches;
const header = $("header");
function toggleMenu(open) {
  header.classList.toggle("open", open);
  $("#menu").setAttribute("aria-expanded", open);
}
$("#menu").onclick = () => toggleMenu(!header.classList.contains("open"));
header.addEventListener("click", (e) => {
  if (e.target.closest("a")) toggleMenu(false);
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") toggleMenu(false);
});
function updateHeader() {
  header.classList.toggle("solid", scrollY > 46);
}
addEventListener("scroll", updateHeader, { passive: true });
updateHeader();

function film() {
  const video = $("video");
  const play = $("#play");
  let enabled = !reduced;
  let visible = true;
  video.src = matchMedia("(max-width:650px) and (orientation:portrait)").matches
    ? "media/movil.mp4"
    : "media/casa.mp4";
  function label() {
    play.textContent = video.paused ? "▷" : "Ⅱ";
    play.setAttribute(
      "aria-label",
      video.paused ? "Reproducir vídeo" : "Pausar vídeo",
    );
  }
  function sync() {
    if (enabled && visible && !document.hidden) video.play().catch(label);
    else video.pause();
  }
  video.onplay = video.onpause = label;
  const reveal = () => {
    video.style.opacity = 1;
  };
  if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(reveal);
  else video.onplaying = reveal;
  video.onerror = () => {
    video.hidden = true;
    $(".film").hidden = true;
  };
  video.ontimeupdate = () => {
    $("progress").value = video.currentTime;
    $("#shot").textContent = ["Exterior", "Interior", "Noche"][
      Math.floor((video.currentTime + 0.65) / 7) % 3
    ];
  };
  play.onclick = () => {
    enabled = video.paused;
    sync();
  };
  label();
  document.addEventListener("visibilitychange", sync);
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    sync();
  }).observe(video);
}
function story() {
  const section = $("#recorrido");
  const stage = $(".stage");
  const layers = all(".scene");
  const buttons = all(".steps button");
  const distance = () => section.offsetHeight - stage.offsetHeight;
  const limit = (n) => Math.max(0, Math.min(n, 1));
  let scheduled = false;
  function draw() {
    scheduled = false;
    const position =
      limit(-section.getBoundingClientRect().top / distance()) *
      (layers.length - 1);
    layers.forEach((layer, i) => {
      const offset = position - i;
      const active = Math.round(position) === i;
      const mix = limit((offset + 0.82) / 0.64);
      layer.style.opacity = reduced
        ? Number(active)
        : i === 0
          ? 1
          : mix * mix * (3 - 2 * mix);
      layer.setAttribute("aria-hidden", !active);
      buttons[i].setAttribute("aria-current", active);
      if (Math.abs(offset) < 1.1 && !reduced) {
        layer.querySelector("img").style.transform =
          "scale(" + (1.06 + 0.055 * offset) + ")";
        const caption = layer.querySelector("div");
        caption.style.transform = "translateY(" + -offset * 70 + "px)";
        caption.style.opacity = limit((0.5 - Math.abs(offset)) * 4);
      }
    });
  }
  function schedule() {
    if (!scheduled) {
      requestAnimationFrame(draw);
      scheduled = true;
    }
  }
  buttons.forEach(
    (button, i) =>
      (button.onclick = () =>
        scrollTo({
          top: section.offsetTop + (distance() * i) / (layers.length - 1),
        })),
  );
  addEventListener("scroll", schedule, { passive: true });
  addEventListener("resize", schedule);
  draw();
}
function catalog() {
  const filters = all(".filters button");
  filters.forEach(
    (filter, index) =>
      (filter.onclick = () => {
        filters.forEach((btn) =>
          btn.setAttribute("aria-pressed", btn === filter),
        );
        $(".grid").classList.toggle("single", index !== 0);
        all(".grid a").forEach(
          (project, i) => (project.hidden = index !== 0 && index !== i + 1),
        );
      }),
  );
  const services = all("details");
  services.forEach((service) =>
    service.addEventListener("toggle", () => {
      if (service.open)
        services.forEach((other) => {
          if (other !== service) other.open = false;
        });
      else if (!services.some((item) => item.open)) service.open = true;
    }),
  );
}
function gallery() {
  const images = all(".slide");
  const [prev, next, expand] = all(".bar button");
  let current = 0;
  function move(step) {
    current = (current + step + images.length) % images.length;
    images.forEach((img, i) => {
      img.classList.toggle("active", i === current);
      img.setAttribute("aria-hidden", i !== current);
    });
    $(".bar span").textContent = current + 1 + " / " + images.length;
  }
  move(0);
  prev.onclick = () => move(-1);
  next.onclick = () => move(1);
  expand.onclick = () => {
    const zoom = document.body.classList.toggle("zoomed");
    expand.textContent = zoom ? "×" : "⛶";
    expand.setAttribute(
      "aria-label",
      zoom ? "Cerrar imagen" : "Ampliar imagen",
    );
    $(".spec").inert = $("footer").inert = $(".next").inert = zoom;
  };
  addEventListener("keydown", (e) => {
    if ($("dialog").open) return;
    if (e.key === "ArrowRight") move(1);
    if (e.key === "ArrowLeft") move(-1);
    if (e.key === "Escape" && document.body.classList.contains("zoomed"))
      expand.click();
  });
  let start;
  $(".project").ontouchstart = (e) => (start = e.touches[0]);
  $(".project").ontouchend = (e) => {
    const end = e.changedTouches[0];
    const dx = end.clientX - start.clientX;
    if (Math.abs(dx) > Math.max(55, Math.abs(end.clientY - start.clientY)))
      move(dx < 0 ? 1 : -1);
  };
}
function inquiry() {
  const dialog = $("dialog");
  const form = $("form");
  const result = $("dialog section");
  function preview(show) {
    form.hidden = show;
    result.hidden = !show;
    $("#copy").textContent = "Copiar consulta";
  }
  all(".brief").forEach(
    (button) =>
      (button.onclick = () => {
        $("select").selectedIndex = Number(button.dataset.index || 0);
        preview(false);
        dialog.showModal();
      }),
  );
  $("#close").onclick = () => dialog.close();
  $("#edit").onclick = () => preview(false);
  $("textarea").oninput = (e) =>
    e.target.setCustomValidity(
      e.target.value.trim() ? "" : "Describí tu proyecto",
    );
  form.onsubmit = (e) => {
    e.preventDefault();
    $("#draft").textContent =
      "Hola, GAER. Me interesa el servicio de " +
      $("select").value.toLowerCase() +
      " en " +
      $("input").value.trim() +
      ".\n\n" +
      $("textarea").value.trim();
    preview(true);
    $("#copy").focus();
  };
  $("#copy").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("#draft").textContent);
      $("#copy").textContent = "Copiado";
    } catch {
      getSelection().selectAllChildren($("#draft"));
      $("#copy").textContent = "Seleccionado para copiar";
    }
  };
}
if ($(".hero")) {
  film();
  story();
  catalog();
} else gallery();
inquiry();
