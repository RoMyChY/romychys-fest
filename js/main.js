// Indica al CSS que hay JavaScript (sin él, el menú queda siempre visible)
document.documentElement.classList.add("js");

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const navLinks = [...mainNav.querySelectorAll("a")];

/* ---------- Pantalla de entrada ---------- */
const invite = document.querySelector(".invite");

// Se reabre como modal para que el teclado no salga de ella
invite.close();
invite.showModal();

// Paso 1: abrir el aviso muestra la invitación
invite.querySelector(".js-invite-open").addEventListener("click", (event) => {
  event.preventDefault();
  invite.querySelector(".js-invite-mail").hidden = true;
  invite.querySelector(".js-invite-event").hidden = false;
  invite.querySelector(".js-invite-accept").focus();
});

// Paso 2: aceptar entra a la página
invite.querySelector(".js-invite-accept").addEventListener("click", () => invite.close());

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

/* ---------- Evento: cuenta regresiva ---------- */
const eventDate = new Date(document.querySelector(".event__date time").dateTime).getTime();
const countdown = document.querySelector(".js-countdown");

function updateCountdown() {
  const seconds = Math.max(0, Math.floor((eventDate - Date.now()) / 1000));
  const values = {
    days: Math.floor(seconds / 86400),
    hours: Math.floor(seconds / 3600) % 24,
    minutes: Math.floor(seconds / 60) % 60,
    seconds: seconds % 60,
  };

  for (const [unit, value] of Object.entries(values)) {
    countdown.querySelector(`[data-unit="${unit}"]`).textContent =
      unit === "days" ? value : String(value).padStart(2, "0");
  }

  countdown.hidden = seconds === 0;
  document.querySelector(".js-countdown-done").hidden = seconds > 0;
}

updateCountdown();
setInterval(updateCountdown, 1000);

/* ---------- Música: reproductor de Spotify ---------- */
const spotifyLink = document.querySelector(".js-spotify");

// En local no suena sola, para poder trabajar en silencio
const isLocal = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);

// Spotify llama a esta función cuando su script termina de cargar
window.onSpotifyIframeApiReady = (IFrameAPI) => {
  const options = { url: spotifyLink.href, width: "100%", height: 352, theme: "dark" };

  IFrameAPI.createController(spotifyLink, options, (controller) => {
    // Spotify lo carga hasta que está a la vista; aquí se carga desde el inicio
    document.querySelector(".music__player iframe").loading = "eager";

    if (isLocal) return;

    const gestures = ["click", "keydown"];
    const play = () => {
      if (!invite.open) controller.play(); // La música empieza al aceptar, no antes
    };

    // En cuanto suena, deja de insistir: así se respeta la pausa
    const stopTrying = () => {
      gestures.forEach((name) => document.removeEventListener(name, play));
    };

    controller.addListener("ready", () => {
      gestures.forEach((name) => document.addEventListener(name, play)); // Suena con el primer toque
      play(); // Ya habían entrado cuando Spotify terminó de cargar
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
