require("dotenv").config();
const express = require("express");
const SYSTEM_PROMPT = require("./systemPrompt");

const app = express();
app.use(express.json());

const {
  WHATSAPP_TOKEN,
  WHATSAPP_PHONE_NUMBER_ID,
  VERIFY_TOKEN,
  ANTHROPIC_API_KEY,
  PORT = 3000,
} = process.env;

// Guarda el historial de conversación de cada cliente en memoria.
// OJO: esto se borra si el servidor se reinicia. Para producción real,
// conviene guardar esto en una base de datos (ej. una tabla en Supabase/Postgres).
const conversations = new Map();

function getHistory(phone) {
  if (!conversations.has(phone)) conversations.set(phone, []);
  return conversations.get(phone);
}

// ---------------------------------------------------------------------------
// 1) VERIFICACIÓN DEL WEBHOOK (Meta llama esta ruta UNA VEZ al configurarlo)
// ---------------------------------------------------------------------------
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    console.log("Webhook verificado correctamente ✅");
    return res.status(200).send(challenge);
  }
  return res.sendStatus(403);
});

// ---------------------------------------------------------------------------
// 2) RECEPCIÓN DE MENSAJES (Meta llama esta ruta cada vez que un cliente escribe)
// ---------------------------------------------------------------------------
app.post("/webhook", async (req, res) => {
  // Responde rápido a Meta para que no reintente el envío del webhook
  res.sendStatus(200);

  try {
    const entry = req.body.entry?.[0];
    const change = entry?.changes?.[0];
    const message = change?.value?.messages?.[0];

    if (!message || message.type !== "text") return; // ignora eventos que no son texto

    const from = message.from; // número de teléfono del cliente
    const text = message.text.body;

    console.log(`📩 Mensaje de ${from}: ${text}`);

    const history = getHistory(from);
    history.push({ role: "user", content: text });

    const reply = await askClaude(history);

    history.push({ role: "assistant", content: reply });

    await sendWhatsAppMessage(from, reply);
  } catch (err) {
    console.error("Error procesando el mensaje:", err);
  }
});

// ---------------------------------------------------------------------------
// Llama a la API de Anthropic (Claude) con el guion como system prompt
// ---------------------------------------------------------------------------
async function askClaude(history) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 500,
      system: SYSTEM_PROMPT,
      messages: history,
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Error de la API de Claude:", errText);
    return "Disculpa, tuvimos un problema técnico 🙏 ¿me repites tu consulta en un momento?";
  }

  const data = await response.json();
  const reply = (data.content || [])
    .map((block) => block.text || "")
    .join("\n")
    .trim();

  return reply || "Disculpa, ¿me lo puedes repetir?";
}

// ---------------------------------------------------------------------------
// Envía un mensaje de texto de vuelta al cliente por WhatsApp
// ---------------------------------------------------------------------------
async function sendWhatsAppMessage(to, text) {
  const url = `https://graph.facebook.com/v19.0/${WHATSAPP_PHONE_NUMBER_ID}/messages`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${WHATSAPP_TOKEN}`,
    },
    body: JSON.stringify({
      messaging_product: "whatsapp",
      to,
      type: "text",
      text: { body: text },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    console.error("Error enviando mensaje de WhatsApp:", errText);
  }
}

// ---------------------------------------------------------------------------
app.get("/", (req, res) => {
  res.send("Servidor del asistente de Skyprintec funcionando ✅");
});

app.listen(PORT, () => {
  console.log(`🚀 Servidor escuchando en el puerto ${PORT}`);
});
