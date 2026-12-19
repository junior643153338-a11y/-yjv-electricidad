const originals = [
  { title: "Nuestro equipo y la carga", file: "equipo" },
  { title: "Campaña de recogida en Madrid · Archivo", file: "recogida" },
  { title: "Ñande Envíos Paraguay", file: "rutas" },
];
function videoStore(action) {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open("nande.demo.videos", 1);
    open.onupgradeneeded = () =>
      open.result.createObjectStore("clips", {
        keyPath: "id",
        autoIncrement: true,
      });
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const db = open.result;
      const tx = db.transaction("clips", "readwrite");
      const request = action(tx.objectStore("clips"));
      tx.oncomplete = () => {
        resolve(request.result);
        db.close();
      };
      tx.onabort = () => {
        reject(tx.error);
        db.close();
      };
    };
  });
}
const gallery = el("gallery");
function appendClip(clip) {
  const card = document.createElement("figure");
  const video = document.createElement("video");
  video.playsInline = true;
  video.controls = true;
  video.preload = clip.file ? "none" : "metadata";
  if (clip.file) video.poster = clip.file + ".webp";
  video.src = clip.file ? clip.file + ".mp4" : URL.createObjectURL(clip.blob);
  video.onplay = () =>
    gallery.querySelectorAll("video").forEach((other) => {
      if (video !== other) other.pause();
    });
  const title = document.createElement("figcaption");
  title.textContent = clip.title;
  card.append(video, title);
  gallery.append(card);
}
if (gallery) {
  originals.forEach(appendClip);
  videoStore((store) => store.getAll())
    .then((clips) => clips.reverse().forEach(appendClip))
    .catch(() => {});
} else {
  el("media").onclick = async () => {
    show(
      "Vídeos de envíos",
      `<form><label>Título<input name="title" required maxlength="80"></label>
 <label>Archivo MP4 o WebM · hasta 50 MB<input type="file" name="clip" accept="video/mp4,video/webm" required></label>
 <button class="primary">Añadir en este navegador</button></form><p role="status"></p><div id="clips"></div><a href="./?v=5#videos" class="secondary">Ver galería ↗</a>`,
    );
    const status = content.querySelector("[role=status]");
    const list = el("clips");
    async function refresh() {
      list.replaceChildren();
      try {
        const clips = await videoStore((store) => store.getAll());
        for (const clip of clips) {
          const row = document.createElement("p");
          const button = document.createElement("button");
          button.textContent = " · Quitar";
          button.onclick = async () => {
            if (!confirm("¿Quitar este vídeo de la demo local?")) return;
            await videoStore((store) => store.delete(clip.id));
            refresh();
          };
          row.append(clip.title, button);
          list.append(row);
        }
      } catch {
        status.textContent = "Almacenamiento de vídeo no disponible.";
      }
    }
    const form = content.querySelector("form");
    form.onsubmit = async (event) => {
      event.preventDefault();
      const blob = form.elements.clip.files[0];
      if (
        !["video/mp4", "video/webm"].includes(blob.type) ||
        !blob.size ||
        blob.size > 50 * 1024 * 1024
      ) {
        status.textContent = "Elegí un MP4 o WebM de hasta 50 MB.";
        return;
      }
      const button = form.querySelector("button");
      button.disabled = true;
      try {
        await videoStore((store) =>
          store.add({ title: form.elements.title.value, blob }),
        );
        form.reset();
        status.textContent = "Añadido a la galería local.";
        await refresh();
      } catch {
        status.textContent =
          "No se pudo guardar. Revisá el espacio disponible.";
      } finally {
        button.disabled = false;
      }
    };
    refresh();
  };
}
