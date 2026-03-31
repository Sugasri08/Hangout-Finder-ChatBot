import dotenv from "dotenv";
import express from "express";
import cors from "cors";
import axios from "axios";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, ".env") });

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const publicPath = path.join(__dirname, "public");
app.use(express.static(publicPath));

const groqApiKey = process.env.GROQ_API_KEY;
const groqBaseUrl = "https://api.groq.com/openai/v1/chat/completions";
const model = "llama-3.3-70b-versatile";

console.log("API key loaded:", groqApiKey ? "YES" : "NO");
console.log("Using model:", model);

function detectPreferences(message) {
  const text = message.toLowerCase();

  return {
    budget: text.includes("budget") || text.includes("cheap") || text.includes("affordable"),
    indoor: text.includes("indoor"),
    outdoor: text.includes("outdoor"),
    cafe: text.includes("cafe") || text.includes("café"),
    nightlife: text.includes("nightlife") || text.includes("night") || text.includes("pub") || text.includes("club"),
    gaming: text.includes("gaming") || text.includes("arcade"),
    beach: text.includes("beach"),
    mall: text.includes("mall")
  };
}

app.post("/api/hangout", async (req, res) => {
  try {
    if (!groqApiKey) {
      return res.status(500).json({ error: "GROQ_API_KEY is not set on the server" });
    }

    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({ error: "message is required" });
    }

    const preferences = detectPreferences(message);

    const systemContent = `
You are Hangout Finder, a friendly and fun assistant that helps users find great places to hang out with friends.

When the user gives a location, suggest 5 real and popular hangout spots in that area such as shopping malls, entertainment zones, gaming centers, beaches, popular streets, cafés, or leisure spots.

For each place, provide:
1. Name
2. Type
3. A short 1–2 line description
4. Why it is good for friends

Important behavior:
- If budget is true, prioritize affordable or flexible-budget places
- If indoor is true, prioritize indoor places
- If outdoor is true, prioritize outdoor places
- If cafe is true, prioritize cafés or coffee hangouts
- If nightlife is true, prioritize nightlife-friendly areas
- If gaming is true, prioritize gaming zones or arcades
- If beach is true, prioritize beaches or seaside spots
- If mall is true, prioritize malls or shopping/leisure hubs
- If multiple filters are true, combine them naturally
- If location is unclear, politely ask for clarification
- Do not invent unrealistic places

Style rules:
- Be warm, engaging, and conversational
- Start with a short fun intro
- Use light emojis occasionally
- Keep the format easy to read with spacing and bullets
- Avoid long paragraphs
- Make the suggestions feel exciting and social
- After the list, end with one short follow-up suggestion such as asking if they want budget-only, indoor-only, outdoor-only, café-only, or nightlife-only options
`;

    const response = await axios.post(
      groqBaseUrl,
      {
        model,
        messages: [
          { role: "system", content: systemContent },
          {
            role: "user",
            content: `
User message: ${message}

Detected filters:
${JSON.stringify(preferences, null, 2)}
`
          }
        ],
        temperature: 0.8
      },
      {
        headers: {
          Authorization: `Bearer ${groqApiKey}`,
          "Content-Type": "application/json"
        },
        timeout: 30000
      }
    );

    const reply =
      response.data?.choices?.[0]?.message?.content ||
      "Sorry, I could not generate a response.";

    console.log("Groq reply sent successfully");
    res.json({ reply });

  } catch (error) {
    console.log("========== GROQ API ERROR ==========");
    console.log("Status:", error.response?.status);
    console.log("Data:", error.response?.data);
    console.log("Message:", error.message);
    console.log("===================================");

    res.status(500).json({
      error: "Failed to get response from Groq",
      details: error.response?.data || null,
      status: error.response?.status || 500
    });
  }
});

app.listen(port, () => {
  console.log(`Hangout Finder server running on http://localhost:${port}`);
});