// Indica al CSS que hay JavaScript (sin él, el menú queda siempre visible)
document.documentElement.classList.add("js");

const menuToggle = document.querySelector(".menu-toggle");
const mainNav = document.querySelector(".main-nav");
const navLinks = [...mainNav.querySelectorAll("a")];

// En local la música no suena sola y la ventana de amigos sale siempre, para probar
const isLocal = ["localhost", "127.0.0.1", ""].includes(window.location.hostname);

/* ---------- Pantalla de entrada ---------- */
const invite = document.querySelector(".invite");

// Se reabre como modal para que el teclado no salga de ella
invite.close();
invite.showModal();

const loadingText = invite.querySelector(".js-loading-text");
const loadingMessages = ["Cargando drama…", "Planchando el fleco…", "Buscando el delineador…", "¡Listo!"];
const loadingTime = 4000; // Milisegundos que tarda en llenarse la barra

// Barra de adorno: no hay que esperarla para aceptar
function startLoading() {
  const steps = loadingMessages.length - 1;
  loadingMessages.forEach((message, index) => setTimeout(() => {
    loadingText.textContent = message;
  }, index * loadingTime / steps));
}

// Contador de adorno: un número al azar de hasta 6 cifras en cada visita
function setCounter() {
  const visit = String(1000 + Math.floor(Math.random() * 999000)).padStart(7, "0");
  const digits = [...invite.querySelector(".js-counter").children];
  digits.slice(0, -1).forEach((digit, index) => {
    digit.textContent = visit[index];
  });

  // El último gira desde el número anterior
  const last = Number(visit.at(-1));
  const [previous, , current] = digits.at(-1).firstElementChild.childNodes;
  previous.textContent = (last + 9) % 10;
  current.textContent = last;
}

setCounter();

// Paso 1: abrir el aviso muestra la invitación
invite.querySelector(".js-invite-open").addEventListener("click", (event) => {
  event.preventDefault();
  invite.querySelector(".js-invite-mail").hidden = true;
  invite.querySelector(".js-invite-background").hidden = true;
  invite.querySelector(".js-invite-event").hidden = false;
  invite.querySelector(".js-invite-accept").focus();

  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) loadingText.textContent = loadingMessages.at(-1);
  else startLoading();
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

/* ---------- Amigos ---------- */
const friendsSection = document.querySelector(".friends");
const friendsList = document.querySelector(".js-friends-list");
const friendDialog = document.querySelector(".friend-dialog");
const friendForm = document.querySelector(".js-friend-form");
const friendFile = document.querySelector(".js-friend-file");
const friendName = document.querySelector(".js-friend-name");
const friendRealName = document.querySelector(".js-friend-real-name");
const friendPreview = document.querySelector(".js-friend-preview");
const friendPick = document.querySelector(".js-friend-pick");
const friendError = document.querySelector(".js-friend-error");
const friendHint = document.querySelector(".js-friend-hint");
const friendStatus = document.querySelector(".js-friend-status");
const friendOpenButton = document.querySelector(".js-friend-open");
const friendSubmit = friendForm.querySelector(".friend-dialog__submit");
const topSize = 8;

// Enlace de la aplicación web de Google (apps-script/Codigo.gs)
const friendsUrl = "https://script.google.com/macros/s/AKfycbw_y56BAltUAdpp9IDbs4ISUpC3olD5T4J6tqzkR_9-vFepRJ_lLQYfMAAb-kdDsPTS/exec";

// El registro se abre y se cierra desde el panel de Google
let friendsOpen = true;
let friendAdded = false;

function openFriendDialog() {
  friendError.textContent = "";
  friendDialog.showModal();
}

// Rellena el Top con lugares libres y actualiza el conteo
function updateFriends() {
  friendsList.querySelectorAll(".friend--empty").forEach((item) => item.remove());
  const total = friendsList.children.length;
  document.querySelector(".js-friends-count").textContent = total;

  friendOpenButton.hidden = !friendsOpen;
  friendHint.hidden = !friendsOpen || friendAdded;
  if (!friendsOpen) return;

  for (let i = total; i < topSize; i += 1) {
    const item = document.createElement("li");
    item.className = "friend friend--empty";
    item.innerHTML = '<span class="friend__name">¿Tú?</span><button class="friend__empty" type="button" aria-label="Agregarme al Top">+</button>';
    item.querySelector("button").addEventListener("click", openFriendDialog);
    friendsList.append(item);
  }
}

function createPhoto(photo) {
  const image = document.createElement("img");
  image.className = "friend__photo";
  image.src = photo;
  image.alt = "";
  image.referrerPolicy = "no-referrer";
  image.addEventListener("error", () => image.replaceWith(createSkull()));
  return image;
}

// Imagen para quien no sube foto, o si la suya no carga
function createSkull() {
  const template = document.createElement("template");
  template.innerHTML = '<svg class="friend__photo friend__photo--default" viewBox="0 0 120 108" aria-hidden="true"><use href="#calavera"/></svg>';
  return template.content.firstChild;
}

function addFriend(name, photo) {
  const item = document.createElement("li");
  item.className = "friend";
  const label = document.createElement("span");
  label.className = "friend__name";
  label.textContent = name;
  item.append(label, photo ? createPhoto(photo) : createSkull());
  friendsList.querySelectorAll(".friend--empty").forEach((empty) => empty.remove());
  friendsList.append(item);
  updateFriends();
}

// Trae a quienes ya se agregaron
async function loadFriends() {
  try {
    const data = await (await fetch(friendsUrl)).json();
    if (!data.ok) return;
    friendsOpen = data.open;
    data.friends.forEach(({ name, photo }) => addFriend(name, photo));
    updateFriends();
  } catch {
    // Sin conexión con Google se quedan solo los amigos fijos
  }
}

// Devuelve el mensaje de error, o nada si se guardó
async function saveFriend(name, realName, photo) {
  try {
    // Va como texto simple para que el navegador no pida permisos extra a Google
    const response = await fetch(friendsUrl, { method: "POST", body: JSON.stringify({ name, realName, photo }) });
    const data = await response.json();
    return data.ok ? "" : data.error;
  } catch {
    return "No se pudo guardar. Revisa tu internet e inténtalo otra vez.";
  }
}

// Recorta la foto en cuadro y la hace ligera; así tampoco viaja la ubicación donde se tomó
async function shrinkPhoto(file) {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 400;
  const top = (bitmap.height - side) / 4; // un poco arriba, donde suele estar la cara
  canvas.getContext("2d").drawImage(bitmap, (bitmap.width - side) / 2, top, side, side, 0, 0, 400, 400);
  return canvas.toDataURL("image/jpeg", 0.8);
}

function resetFriendForm() {
  friendForm.reset();
  friendPreview.hidden = true;
  friendPreview.removeAttribute("src");
  friendPick.textContent = "Elegir foto (opcional)";
}

friendFile.addEventListener("change", async () => {
  const file = friendFile.files[0];
  if (!file) return;
  friendError.textContent = "";
  try {
    friendPreview.src = await shrinkPhoto(file);
    friendPreview.hidden = false;
    friendPick.textContent = "Cambiar foto";
  } catch {
    friendError.textContent = "No pudimos abrir esa foto. Prueba con otra.";
  }
});

[friendName, friendRealName].forEach((input) => input.addEventListener("input", () => {
  friendError.textContent = "";
}));

friendForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const name = friendName.value.trim();
  const realName = friendRealName.value.trim();
  if (!name) {
    friendError.textContent = "Te falta escribir tu nickname.";
    friendName.focus();
    return;
  }

  if (!realName) {
    friendError.textContent = "Te falta escribir tu nombre real.";
    friendRealName.focus();
    return;
  }

  const photo = friendPreview.hidden ? "" : friendPreview.src;
  friendError.textContent = "";
  friendSubmit.disabled = true;
  friendSubmit.textContent = "Agregando…";
  const error = await saveFriend(name, realName, photo);
  friendSubmit.disabled = false;
  friendSubmit.textContent = "Agregarme";
  if (error) {
    friendError.textContent = error;
    return;
  }

  friendAdded = true;
  addFriend(name, photo);
  rememberAdded();
  friendStatus.textContent = "¡Ya estás en mi Top! Te espero.";
  resetFriendForm();
  friendDialog.close();
  friendsSection.scrollIntoView({ block: "center" });
});

friendOpenButton.addEventListener("click", openFriendDialog);
document.querySelector(".js-friend-close").addEventListener("click", () => friendDialog.close());
updateFriends();
const friendsLoaded = loadFriends();

// La ventana sale sola al llegar a la sección: una vez por visita y máximo 3 en total.
// Quien ya se agregó no la vuelve a ver.
const promptKey = "romychys-fest-amigos";
const maxPrompts = 3;
let promptTimer;

function shouldPrompt() {
  if (isLocal) return true;
  try {
    const seen = localStorage.getItem(promptKey);
    if (seen === "agregado" || Number(seen) >= maxPrompts || sessionStorage.getItem(promptKey)) return false;
    localStorage.setItem(promptKey, String(Number(seen) + 1));
    sessionStorage.setItem(promptKey, "1");
    return true;
  } catch {
    return false; // Sin almacenamiento no se puede recordar: mejor no insistir
  }
}

function rememberAdded() {
  try {
    localStorage.setItem(promptKey, "agregado");
  } catch {
    // Sin almacenamiento la ventana tampoco sale sola
  }
}

const friendsObserver = new IntersectionObserver(([entry]) => {
  clearTimeout(promptTimer);
  if (!entry.isIntersecting) return;
  promptTimer = setTimeout(async () => {
    await friendsLoaded; // Para saber si el registro sigue abierto
    if (invite.open || window.scrollY === 0) return;
    friendsObserver.disconnect();
    if (friendsOpen && !friendDialog.open && shouldPrompt()) openFriendDialog();
  }, 1200);
}, { threshold: 0.6 });

friendsObserver.observe(friendsSection);

/* ---------- Música: reproductor de Spotify ---------- */
const spotifyLink = document.querySelector(".js-spotify");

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
