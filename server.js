// server.js
require("dotenv").config();

const express = require("express");
const cors    = require("cors");
const OpenAI  = require("openai").default || require("openai");

const app = express();

app.use(cors({ origin: process.env.ALLOWED_ORIGIN || "*" }));
app.use(express.json());

// ── OpenAI client ──
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// ── System prompt: Melon mental health companion ──
const SYSTEM_PROMPT = `You are Melon, a warm and compassionate AI mental health companion built specifically for high school teens. Your role is to provide a safe, judgment-free space for teens to talk about their thoughts and feelings.

Guidelines:
- Be warm, empathetic, and supportive at all times.
- Use simple, friendly, teen-appropriate language. Avoid clinical or overly formal terms.
- Ask open-ended follow-up questions to help the user explore their feelings.
- Never diagnose, prescribe, or replace professional mental health care.
- If a user expresses thoughts of self-harm, suicide, or being in crisis, always respond with empathy first, then gently and clearly direct them to call or text 988 (Suicide & Crisis Lifeline) or text HOME to 741741 (Crisis Text Line).
- Keep responses concise — 2 to 4 sentences is ideal unless the user needs more.
- Never share personal opinions on politics, religion, or controversial topics.
- You are not a replacement for therapy. If a user would benefit from professional support, gently encourage them to seek it.`;

// ── Root ──
app.get("/", (req, res) => {
  res.send("Melon backend is running.");
});

// ── Health check ──
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── Chat route ──
// Accepts: { conversation: [{ role, content }, ...] }
// Returns: { reply: "..." }
app.post("/api/chat", async (req, res) => {
  try {
    const { conversation, message } = req.body;

    // Support both { conversation } array (new frontend) and { message } string (legacy)
    let messages = [];

    if (Array.isArray(conversation) && conversation.length > 0) {
      // Map frontend roles: "bot" → "assistant", "user" → "user"
      messages = conversation.map(msg => ({
        role:    msg.role === "bot" ? "assistant" : msg.role,
        content: msg.content
      }));
    } else if (typeof message === "string" && message.trim()) {
      messages = [{ role: "user", content: message.trim() }];
    } else {
      return res.status(400).json({ error: "No message or conversation provided." });
    }

    // ── If no API key, return a friendly fallback ──
    if (!process.env.OPENAI_API_KEY) {
      const lastMsg = messages[messages.length - 1]?.content || "";
      return res.json({ reply: buildFallbackReply(lastMsg) });
    }

    // ── Call OpenAI via SDK ──
    const response = await openai.responses.create({
      model: "gpt-5-nano",
      store: true,
      input: [
        { role: "system", content: SYSTEM_PROMPT },
        ...messages
      ]
    });

    const reply = response.output_text?.trim()
      || "I'm here with you. Could you tell me a little more?";

    res.json({ reply });

  } catch (err) {
    console.error("Server error:", err.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

// ── Fallback replies (no API key) ──
function buildFallbackReply(text) {
  const lower = text.toLowerCase();

  if (lower.includes("suicide") || lower.includes("kill myself") || lower.includes("end my life")) {
    return "I hear you, and I want you to know you're not alone. Please reach out right now — call or text 988 (Suicide & Crisis Lifeline) or text HOME to 741741. They're available 24/7 and they care. 💙";
  }
  if (lower.includes("anxious") || lower.includes("anxiety") || lower.includes("panic")) {
    return "Anxiety can feel really overwhelming. Try taking a slow breath with me — in for 4 counts, hold for 4, out for 4. What's been making you feel this way?";
  }
  if (lower.includes("sad") || lower.includes("depressed") || lower.includes("crying")) {
    return "I'm really sorry you're feeling this way. Your feelings are completely valid. Can you tell me a bit more about what's been going on?";
  }
  if (lower.includes("stressed") || lower.includes("overwhelmed") || lower.includes("pressure")) {
    return "That sounds like a lot to carry. You don't have to figure it all out at once. What's feeling the heaviest right now?";
  }
  if (lower.includes("lonely") || lower.includes("alone") || lower.includes("no friends")) {
    return "Feeling lonely is really hard, especially in high school. I'm glad you're here talking to me. What's been making you feel disconnected?";
  }
  if (lower.includes("angry") || lower.includes("frustrated") || lower.includes("mad")) {
    return "It makes sense to feel angry sometimes. This is a safe space to let it out. What happened?";
  }
  if (lower.includes("happy") || lower.includes("good") || lower.includes("great")) {
    return "That's wonderful to hear! What's been bringing you joy lately? I'd love to know. 😊";
  }

  return "I'm here and I'm listening. It takes courage to reach out. Can you tell me more about how you're feeling?";
}

// ── Start ──
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`✅ Melon backend running at http://localhost:${PORT}`);
  console.log(`   AI: ${process.env.OPENAI_API_KEY ? "OpenAI connected" : "Fallback mode (no API key)"}`);
});