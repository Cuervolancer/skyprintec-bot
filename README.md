# Asistente de WhatsApp Skyprintec — Guía de instalación

Este proyecto conecta **Meta WhatsApp Cloud API** con **Claude (Anthropic)** usando el guion de
Skyprintec como base de conocimiento. Sigue los pasos EN ORDEN.

---

## Parte 1 — Crear la cuenta y la app en Meta

1. Entra a **business.facebook.com** y crea (o verifica) tu cuenta de Meta Business con los datos
   legales de Skyprintec.
2. Entra a **developers.facebook.com** → "Mis apps" → "Crear app" → tipo **Business**.
3. Dentro de tu app, busca el producto **WhatsApp** y haz clic en "Configurar".
4. Meta te asigna automáticamente un **número de prueba** para que hagas pruebas sin usar tu
   número real todavía. Ahí mismo verás:
   - `Phone Number ID` (un ID, no tu número) → esto va en `WHATSAPP_PHONE_NUMBER_ID`
   - Un botón para **generar un token de acceso** temporal (dura 24h) → luego generaremos uno
     permanente.
5. Cuando quieras usar tu número real de negocio, en la misma sección puedes agregarlo y
   verificarlo (te llega un código por SMS o llamada).

### Generar un token permanente (para no reconectar cada 24h)
En el panel de tu app: **Configuración de la app → Básica**, y en la sección de "Usuarios del
sistema" dentro de Meta Business Manager, crea un **token de sistema** con permisos
`whatsapp_business_messaging` y `whatsapp_business_management`, sin fecha de expiración.
Ese es el que va en `WHATSAPP_TOKEN`.

---

## Parte 2 — Preparar el proyecto

1. Necesitas tener instalado **Node.js** (versión 18 o superior) en tu computador.
2. Descarga esta carpeta completa (`skyprintec-bot/`).
3. Abre una terminal dentro de la carpeta y ejecuta:
   ```
   npm install
   ```
4. Copia `.env.example` y renómbralo a `.env`. Completa los valores:
   - `WHATSAPP_TOKEN`: el token permanente que generaste en la Parte 1
   - `WHATSAPP_PHONE_NUMBER_ID`: el ID que viste en el panel de Meta
   - `VERIFY_TOKEN`: cualquier palabra que inventes (ej. `skyprintec2026`), la usarás en el paso 3
     de la Parte 3
   - `ANTHROPIC_API_KEY`: tu clave de **console.anthropic.com** (Configuración → API Keys)

5. Para probar en tu computador que el servidor arranca bien:
   ```
   npm start
   ```
   Deberías ver: `🚀 Servidor escuchando en el puerto 3000`

---

## Parte 3 — Publicar el servidor en internet (Meta exige una URL pública HTTPS)

Tu computador no sirve como servidor público. Necesitas subir este proyecto a un servicio de
hosting. La opción más simple y gratuita para empezar es **Render.com**:

1. Crea una cuenta en **render.com** y conecta tu repositorio de GitHub (sube esta carpeta a un
   repo de GitHub primero — puedo ayudarte con eso si no sabes cómo).
2. En Render, crea un **"Web Service"** nuevo apuntando a ese repositorio.
3. En "Environment Variables" de Render, agrega las mismas 4 variables que pusiste en tu `.env`.
4. Al desplegar, Render te entrega una URL pública tipo:
   `https://skyprintec-bot.onrender.com`

### Conectar esa URL con Meta
1. Vuelve a tu app en developers.facebook.com → **WhatsApp → Configuración**.
2. En "Webhook", haz clic en **Editar** y pon:
   - **URL de devolución de llamada:** `https://skyprintec-bot.onrender.com/webhook`
   - **Token de verificación:** el mismo valor que pusiste en `VERIFY_TOKEN`
3. Haz clic en "Verificar y guardar" — si todo está bien configurado, Meta debería aceptar la
   verificación (nuestro servidor ya tiene el código para responder a ese chequeo).
4. En "Campos del Webhook", activa la casilla **messages**.

¡Listo! A partir de este punto, cada mensaje que llegue al número de WhatsApp conectado pasará
por tu servidor, se lo consultará a Claude usando el guion de `systemPrompt.js`, y la respuesta
se enviará automáticamente de vuelta.

---

## Cómo editar el catálogo o el tono del asistente

Todo el contenido (precios, reglas, tono) vive en **`systemPrompt.js`**. Puedes editarlo
libremente sin tocar `server.js` — solo asegúrate de mantener el formato de texto entre los
backticks (`` ` ``) al principio y al final del archivo.

---

## Notas importantes

- Este servidor guarda el historial de conversación **en memoria** (se pierde si el servidor se
  reinicia). Para un negocio en producción real, lo ideal es guardar las conversaciones en una
  base de datos — puedo ayudarte a agregar eso más adelante si lo necesitas.
- Verifica los costos: la API de Claude cobra por uso (mensajes), y Meta también puede cobrar
  por conversaciones fuera de la ventana gratuita de 24 horas, según su política vigente.
- Antes de conectar tu número de negocio real, prueba todo con el número de prueba que te da
  Meta, para no arriesgar tu número principal mientras ajustas el guion.
