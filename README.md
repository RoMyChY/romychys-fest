# Romychys Fest 🖤

Invitación web para mi fiesta de 30 años, hecha como un perfil de MySpace de mediados de los 2000 con temática emo.

**Verla:** https://romychy.github.io/romychys-fest/

## Qué tiene

- **Entrada:** un aviso en "Mi correo" que abre la invitación. Al tocar "Ver detalles" empieza la música.
- **Perfil:** foto, frase y último acceso.
- **Evento:** fecha, cuenta regresiva, dress code y mapa.
- **Mi playlist:** reproductor de Spotify.
- **Mi top de amigos:** los invitados confirman su asistencia con nickname, nombre real y foto opcional.
- **Mis fotos:** miniaturas con efectos hechos en CSS.

## Cómo está hecho

HTML, CSS y JavaScript, sin frameworks ni instalación. Se publica con GitHub Pages desde la rama `main`.

| Ruta | Contenido |
|---|---|
| `index.html` | Textos y estructura |
| `css/styles.css` | Diseño |
| `js/main.js` | Entrada, menú, cuenta regresiva, música y amigos |
| `apps-script/Codigo.gs` | Script de Google que guarda las confirmaciones |
| `assets/` | Texturas, paleta y tipografías |

Las fotos personales no se suben al repositorio: se enlazan desde Google Drive.

## Verla en tu computadora

```bash
python3 -m http.server 8123 --bind 127.0.0.1
```

Después abre http://127.0.0.1:8123/. En local la música no empieza sola y la ventana de Mi top de amigos aparece siempre, para poder probarla.

**Ojo:** en local también se guardan confirmaciones reales. Borra las de prueba desde el panel.

Al cambiar `styles.css` o `main.js`, sube el número `?v=` de su enlace en `index.html` para que los navegadores carguen la versión nueva.

## Confirmaciones con Google Apps Script

La página no tiene servidor. Un script en una cuenta de Google recibe las confirmaciones, guarda las fotos en Drive y anota todo en una hoja de cálculo que sirve de panel.

### Instalarlo

Conviene usar una cuenta de Google aparte, porque el script pide permiso sobre todo el Drive aunque solo use su propia carpeta.

1. En [script.google.com](https://script.google.com), crea un proyecto y ponle nombre.
2. Pega todo el contenido de `apps-script/Codigo.gs` y guarda.
3. Elige la función `configurar`, toca **Ejecutar** y acepta los permisos. El registro muestra los enlaces del panel y de la carpeta de fotos.
4. Ve a **Implementar → Nueva implementación → Aplicación web**:
   - Ejecutar como: **Yo**
   - Quién tiene acceso: **Cualquier usuario**
5. Copia el enlace que termina en `/exec` y ponlo en `friendsUrl`, dentro de `js/main.js`.

### Actualizarlo

1. Pega el código nuevo y guarda.
2. Ejecuta `configurar` otra vez. No borra nada.
3. Ve a **Implementar → Gestionar implementaciones → Editar → Nueva versión**. Así se conserva el mismo enlace.

### Usar el panel

Es la hoja **Panel de amigos**, en la carpeta **Romychys Fest - Amigos** de Drive.

| Casilla | Qué hace |
|---|---|
| Recibir amigos nuevos | Al desmarcarla, se cierran las confirmaciones |
| Mostrar | Al desmarcarla, oculta a la persona sin borrarla |
| Borrar | Quita a la persona y manda su foto a la papelera, sin preguntar |

### Privacidad

- El nickname y la foto son públicos. El nombre real solo se guarda en el panel.
- El enlace `/exec` es visible en el código de la página. Permite ver la lista pública y agregar personas, pero no entrar al Drive ni al panel.
- No compartas el panel ni el proyecto del script.
- Después de la fiesta, cierra las confirmaciones y borra las fotos que ya no necesites.

## Créditos

Tipografías y licencias en [`assets/fonts/LICENCIAS.txt`](assets/fonts/LICENCIAS.txt). Es un proyecto personal sin fines comerciales, inspirado en MySpace y sin relación con la marca.
