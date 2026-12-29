/**
 * Amigos de Romychys Fest
 * Guarda a los invitados que confirman, con su foto si la suben, y le da la lista a la página.
 * El nombre real solo se guarda en el panel: nunca se manda a la página.
 *
 * 1. Ejecuta "configurar" y acepta los permisos. Se puede repetir sin perder nada.
 * 2. Implementar > Nueva implementación > Aplicación web
 *    Ejecutar como: Yo. Quién tiene acceso: Cualquier usuario.
 *
 * La hoja "Panel de amigos" es tu panel, también desde el celular:
 * - Recibir amigos nuevos: desmárcala para cerrar el registro.
 * - Mostrar: desmárcala para ocultar a alguien sin borrarlo.
 * - Borrar: márcala para quitar a la persona y mandar su foto a la papelera de Drive.
 */

const NOMBRE_CARPETA = "Romychys Fest - Amigos";
const MAX_AMIGOS = 150;
const MAX_NICKNAME = 20;
const MAX_NOMBRE = 60;
const MAX_FOTO = 500000; // caracteres; la página manda fotos de unos 60,000
const INICIO_JPEG = "data:image/jpeg;base64,";

const CELDA_ABIERTO = "B1";
const ENCABEZADOS = ["Mostrar", "Foto", "Nickname", "Fecha", "Borrar", "ID de la foto", "Nombre real"];
const PRIMERA_FILA = 4; // Antes van el interruptor, un renglón de ayuda y los encabezados
const COL = { mostrar: 1, foto: 2, nickname: 3, fecha: 4, borrar: 5, id: 6, nombre: 7 };

/** Crea la carpeta y el panel. Si ya existen, actualiza los encabezados y muestra sus enlaces. */
function configurar() {
  const datos = PropertiesService.getScriptProperties();

  if (!datos.getProperty("panel")) {
    const carpeta = DriveApp.createFolder(NOMBRE_CARPETA);
    const libro = SpreadsheetApp.create("Panel de amigos");
    DriveApp.getFileById(libro.getId()).moveTo(carpeta);

    const hoja = libro.getSheets()[0];
    hoja.getRange("A1").setValue("Recibir amigos nuevos");
    hoja.getRange(CELDA_ABIERTO).insertCheckboxes().setValue(true);
    hoja.getRange("A2").setValue("Al marcar Borrar, la foto se va a la papelera de Drive.");
    hoja.setFrozenRows(3);
    hoja.setColumnWidth(COL.mostrar, 160);

    // Avisa al script cada vez que marcas o desmarcas algo
    ScriptApp.newTrigger("alEditar").forSpreadsheet(libro).onEdit().create();
    datos.setProperties({ carpeta: carpeta.getId(), panel: libro.getId() });
  }

  abrirPanel_().getRange(3, 1, 1, ENCABEZADOS.length).setValues([ENCABEZADOS]).setFontWeight("bold");

  console.log("Tu panel: https://docs.google.com/spreadsheets/d/" + datos.getProperty("panel"));
  console.log("Carpeta de fotos: https://drive.google.com/drive/folders/" + datos.getProperty("carpeta"));
}

/** Se ejecuta solo al editar el panel: borra a quienes tengan marcada la casilla Borrar. */
function alEditar(evento) {
  if (evento.range.getRow() < PRIMERA_FILA) return;

  const turno = LockService.getScriptLock();
  turno.waitLock(20000);
  try {
    const hoja = abrirPanel_();
    const filas = leerFilas_(hoja);
    // De abajo hacia arriba, para que borrar una fila no mueva las que faltan
    for (let i = filas.length - 1; i >= 0; i -= 1) {
      if (filas[i][COL.borrar - 1] !== true) continue;
      if (filas[i][COL.id - 1]) borrarFoto_(filas[i][COL.id - 1]);
      hoja.deleteRow(PRIMERA_FILA + i);
    }
  } finally {
    turno.releaseLock();
  }
}

/** Manda una foto a la papelera, solo si está en la carpeta de la fiesta. */
function borrarFoto_(id) {
  const carpeta = PropertiesService.getScriptProperties().getProperty("carpeta");
  try {
    const archivo = DriveApp.getFileById(id);
    const padres = archivo.getParents();
    while (padres.hasNext()) {
      if (padres.next().getId() === carpeta) {
        archivo.setTrashed(true);
        return;
      }
    }
    console.warn("Ese archivo no es de la fiesta, no se borró: " + id);
  } catch (error) {
    console.warn("La foto ya no estaba en Drive.", error);
  }
}

/** La página pide la lista de amigos y si el registro está abierto. */
function doGet() {
  try {
    const hoja = abrirPanel_();
    const amigos = leerFilas_(hoja)
      .filter((fila) => fila[COL.mostrar - 1] === true && fila[COL.nickname - 1] !== "")
      .map((fila) => ({
        name: String(fila[COL.nickname - 1]).replace(/^'/, ""),
        photo: fila[COL.id - 1] ? enlaceFoto_(fila[COL.id - 1], 400) : "", // Sin foto, la página pone la calavera
      }));
    return responder_({ ok: true, open: estaAbierto_(hoja), friends: amigos });
  } catch (error) {
    console.error(error);
    return responder_({ ok: false, error: "No pudimos cargar la lista." });
  }
}

/** La página manda un amigo nuevo. */
function doPost(evento) {
  const turno = LockService.getScriptLock();
  try {
    const { name, realName, photo } = JSON.parse(evento.postData.contents);

    const nickname = limpiar_(name);
    if (!nickname || nickname.length > MAX_NICKNAME) {
      return responder_({ ok: false, error: "Revisa tu nickname: máximo " + MAX_NICKNAME + " letras." });
    }

    const nombre = limpiar_(realName);
    if (!nombre || nombre.length > MAX_NOMBRE) {
      return responder_({ ok: false, error: "Revisa tu nombre." });
    }

    // La foto es opcional
    const bytes = photo ? leerFoto_(photo) : null;
    if (photo && !bytes) {
      return responder_({ ok: false, error: "No pudimos leer esa foto. Prueba con otra." });
    }

    turno.waitLock(20000); // Si dos personas suben a la vez, van una por una
    const hoja = abrirPanel_();
    if (!estaAbierto_(hoja)) {
      return responder_({ ok: false, error: "El Top ya está cerrado." });
    }
    if (leerFilas_(hoja).length >= MAX_AMIGOS) {
      return responder_({ ok: false, error: "El Top ya está lleno." });
    }

    agregarFila_(hoja, nickname, nombre, bytes ? guardarFoto_(bytes) : "");
    return responder_({ ok: true });
  } catch (error) {
    console.error(error);
    return responder_({ ok: false, error: "Algo falló al guardar. Inténtalo otra vez." });
  } finally {
    turno.releaseLock();
  }
}

function limpiar_(texto) {
  return String(texto || "").replace(/\s+/g, " ").trim();
}

/** Devuelve los bytes de la foto, o null si no es un JPEG válido. */
function leerFoto_(foto) {
  if (typeof foto !== "string" || !foto.startsWith(INICIO_JPEG) || foto.length > MAX_FOTO) return null;
  const bytes = Utilities.base64Decode(foto.slice(INICIO_JPEG.length));
  // Todo JPEG empieza con FF D8; Apps Script usa bytes con signo
  return (bytes[0] & 255) === 0xff && (bytes[1] & 255) === 0xd8 ? bytes : null;
}

function guardarFoto_(bytes) {
  const carpeta = PropertiesService.getScriptProperties().getProperty("carpeta");
  const archivo = DriveApp.getFolderById(carpeta)
    .createFile(Utilities.newBlob(bytes, "image/jpeg", "amigo-" + Date.now() + ".jpg"));
  archivo.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return archivo.getId();
}

function agregarFila_(hoja, nickname, nombre, id) {
  const fila = Math.max(hoja.getLastRow() + 1, PRIMERA_FILA);
  hoja.getRange(fila, COL.mostrar).insertCheckboxes().setValue(true);
  // El apóstrofo evita que un texto como "=1+1" se vuelva fórmula
  hoja.getRange(fila, COL.nickname).setValue("'" + nickname);
  hoja.getRange(fila, COL.nombre).setValue("'" + nombre);
  hoja.getRange(fila, COL.fecha).setValue(new Date());
  hoja.getRange(fila, COL.borrar).insertCheckboxes();
  if (!id) return;
  hoja.getRange(fila, COL.foto).setFormula('=IMAGE("' + enlaceFoto_(id, 200) + '")');
  hoja.getRange(fila, COL.id).setValue(id);
  hoja.setRowHeight(fila, 90);
}

function abrirPanel_() {
  const id = PropertiesService.getScriptProperties().getProperty("panel");
  return SpreadsheetApp.openById(id).getSheets()[0];
}

function estaAbierto_(hoja) {
  return hoja.getRange(CELDA_ABIERTO).getValue() === true;
}

/** Todas las filas de amigos, sin el interruptor ni los encabezados. */
function leerFilas_(hoja) {
  return hoja.getDataRange().getValues().slice(PRIMERA_FILA - 1);
}

function enlaceFoto_(id, ancho) {
  return "https://drive.google.com/thumbnail?id=" + id + "&sz=w" + ancho;
}

function responder_(contenido) {
  return ContentService.createTextOutput(JSON.stringify(contenido))
    .setMimeType(ContentService.MimeType.JSON);
}
