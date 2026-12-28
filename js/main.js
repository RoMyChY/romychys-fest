// Indica al CSS que hay JavaScript (sin él, el menú queda siempre visible)
document.documentElement.classList.add("js");

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const navLinks = [...mainNav.querySelectorAll("a")];

/* ---------- Menú móvil ---------- */
function setMenu(open) {
  mainNav.classList.toggle("is-open", open);
  menuToggle.setAttribute("aria-expanded", String(open));
}

menuToggle.addEventListener("click", () => {
  setMenu(!mainNav.classList.contains("is-open"));
});

mainNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) setMenu(false);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && mainNav.classList.contains("is-open")) {
    setMenu(false);
    menuToggle.focus();
  }
});

/* ---------- Buscador: lleva a la sección que coincida ---------- */
const searchForm = document.querySelector(".search");
const searchInput = searchForm.querySelector(".search__input");
const searchStatus = searchForm.querySelector(".search__status");

// Ignora mayúsculas y acentos: "musica" encuentra "Música"
const normalize = (text) =>
  text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const query = normalize(searchInput.value);
  if (!query) return;

  const match = navLinks.find((link) => normalize(link.textContent).includes(query));
  searchStatus.textContent = match ? "" : "No encontramos esa sección.";
  if (match) window.location.hash = match.hash;
});

searchInput.addEventListener("input", () => {
  searchStatus.textContent = "";
});

/* ---------- Perfil: "Último acceso" siempre muestra la fecha de hoy ---------- */
document.querySelector(".js-today").textContent = new Date().toLocaleDateString("es-MX", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
});

/* ---------- Música: reproductor de Spotify ---------- */
const spotifyLink = document.querySelector(".js-spotify");

// En local no suena sola, para poder trabajar en silencio
const isLocal = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);

// Spotify llama a esta función cuando su script termina de cargar
window.onSpotifyIframeApiReady = (IFrameAPI) => {
  const options = { url: spotifyLink.href, width: "100%", height: 352 };

  IFrameAPI.createController(spotifyLink, options, (controller) => {
    if (isLocal) return;

    const gestures = ["click", "keydown"];
    const play = () => controller.play();

    // En cuanto suena, deja de insistir: así se respeta la pausa
    const stopTrying = () => {
      gestures.forEach((name) => document.removeEventListener(name, play));
    };

    controller.addListener("ready", () => {
      play(); // Muchos navegadores bloquean este intento...
      gestures.forEach((name) => document.addEventListener(name, play)); // ...y aquí se reintenta al primer toque
    });

    controller.addListener("playback_update", (event) => {
      if (!event.data.isPaused && event.data.position > 0) stopTrying();
    });
  });
};

const spotifyScript = document.createElement("script");
spotifyScript.src = "https://open.spotify.com/embed/iframe-api/v1";
spotifyScript.async = true;
document.head.append(spotifyScript);
