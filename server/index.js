const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const pool = require("./db");
const houseRoutes = require("./routes/houses");

dotenv.config();

//during class send eachother the API keys

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

app.use("/api/houses", houseRoutes);

// Test route
app.get("/", (req, res) => {
  res.json({
    message: "NestMate backend is running 🚀",
  });
});

// Database connection test
pool.query("SELECT NOW()", (err, result) => {
  if (err) {
    console.error("❌ Database connection failed:");
    console.error(err.message);
  } else {
    console.log("✅ Database connected!");
    console.log("Current time:", result.rows[0].now);
  }
});

const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";
const GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-2.0-flash";

function isOpenAIKey(apiKey) {
  return typeof apiKey === "string" && apiKey.startsWith("sk-");
}

function buildSystemPrompt(listingsContext) {
  return `You are NestBot, a friendly AI housing assistant for Berkeley and Oakland, CA.
Use ONLY the listings below when making recommendations. Be concise (2-4 sentences).
If asked about something not in the listings, say you only have info on the available listings shown.

Listings:
${listingsContext ?? "No listings available."}`;
}

app.post("/api/chat", async (req, res) => {
  const apiKey = process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "No AI API key is set in .env" });
  }

  try {
    const { messages, listingsContext } = req.body;

    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "messages array is required" });
    }

    const systemPrompt = buildSystemPrompt(listingsContext);
    const provider = isOpenAIKey(apiKey) ? "openai" : "gemini";

    const response = await fetch(
      provider === "openai"
        ? "https://api.openai.com/v1/chat/completions"
        : `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(provider === "openai" ? { Authorization: `Bearer ${apiKey}` } : {}),
        },
        body: JSON.stringify(
          provider === "openai"
            ? {
                model: OPENAI_MODEL,
                messages: [
                  { role: "system", content: systemPrompt },
                  ...messages.map((m) => ({
                    role: m.role === "assistant" ? "assistant" : "user",
                    content: m.content,
                  })),
                ],
                temperature: 0.7,
                max_tokens: 300,
              }
            : {
                systemInstruction: { parts: [{ text: systemPrompt }] },
                contents: messages.map((m) => ({
                  role: m.role === "assistant" ? "model" : "user",
                  parts: [{ text: m.content }],
                })),
                generationConfig: {
                  temperature: 0.7,
                  maxOutputTokens: 300,
                },
              }
        ),
      }
    );

    let data = {};
    try {
      data = await response.json();
    } catch {
      data = {};
    }

    if (!response.ok) {
      const message =
        data.error?.message ??
        data.error?.status ??
        `${provider === "openai" ? "OpenAI" : "Gemini"} request failed with status ${response.status}`;
      return res.status(response.status).json({ error: message });
    }

    const reply =
      provider === "openai"
        ? data.choices?.[0]?.message?.content
        : data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!reply) {
      return res.status(502).json({ error: `No reply from ${provider === "openai" ? "OpenAI" : "Gemini"}` });
    }

    res.json({ reply });
  } catch (error) {
    console.error("AI request failed:", error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Server error" });
  }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`));
