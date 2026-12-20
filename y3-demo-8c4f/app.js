const find = (selector) => document.querySelector(selector);
const all = (selector) => [...document.querySelectorAll(selector)];
const slides = all(".slides img");
let current = 0;
function changeSlide(step) {
  slides[current].classList.remove("active");
  current = (current + step + slides.length) % slides.length;
  slides[current].classList.add("active");
  find(".pager strong").textContent = "0" + (current + 1);
  find(".track").style.setProperty(
    "--progress",
    ((current + 1) * 100) / slides.length + "%",
  );
}
find("#prev").onclick = () => changeSlide(-1);
find("#next").onclick = () => changeSlide(1);
function menu(open) {
  find("nav").classList.toggle("open", open);
  find("#menu").setAttribute("aria-expanded", open);
  find("#menu").textContent = open ? "×" : "☰";
}
find("#menu").onclick = () => menu(!find("nav").classList.contains("open"));
find("header").addEventListener("click", (event) => {
  if (event.target.closest("a")) menu(false);
});
all(".close").forEach(
  (button) => (button.onclick = () => button.closest("dialog").close()),
);
all(".gallery button").forEach((button) => {
  button.onclick = () => {
    find("#photo img").src = button.querySelector("img").src;
    find("#photo h3").textContent = button.textContent;
    find("#photo").showModal();
  };
});
const form = find("form");
const [service, area, date] = form.elements;
all("summary").forEach((item) => service.add(new Option(item.textContent)));
all(".quote").forEach((button) => {
  button.onclick = () => {
    const detail = button.closest("details");
    if (detail) service.value = detail.querySelector("summary").textContent;
    find("output").textContent = "";
    find("#budget").showModal();
  };
});
form.oninput = () => (find("output").textContent = "");
form.onsubmit = (event) => {
  event.preventDefault();
  find("output").textContent =
    "Solicitud de ejemplo · " +
    service.value +
    " en Madrid, " +
    area.value +
    " m². Inicio: " +
    date.value +
    ".";
};
