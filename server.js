const express = require("express");
const cors = require("cors");
require("dotenv").config();
const fetch = require("node-fetch");
const fs = require("fs");
const path = require("path");
const pdf = require("pdf-parse"); // works with v1.1.1

const app = express();
app.use(cors());
app.use(express.json());

// Serve the HTML page
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});

// Load PDF once at startup
let pdfText = "";
const pdfPath = path.join(__dirname, "syllabus.pdf");

if (!fs.existsSync(pdfPath)) {
  console.error("❌ PDF file not found!");
} else {
  const dataBuffer = fs.readFileSync(pdfPath);

  pdf(dataBuffer)
    .then((data) => {
      pdfText = data.text;
      console.log("✅ PDF loaded successfully!");
    })
    .catch((err) => {
      console.error("❌ Error reading PDF:", err);
    });
}

// Chat endpoint
app.post("/chat", async (req, res) => {
  const message = req.body.message;

  const prompt = `
You are a helpful academic assistant for college students.
Answer ONLY using the PDF content below.
If the answer is not in the PDF, say: "I don't know."

PDF Content:
${pdfText}

Student Question: ${message}
`;

  try {
    const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${process.env.API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "openai/gpt-3.5-turbo",
        messages: [{ role: "user", content: prompt }],
      }),
    });

    const data = await response.json();
    res.json({ reply: data.choices?.[0]?.message?.content || "No response" });
  } catch (error) {
    console.error("❌ Chat error:", error);
    res.status(500).send("Error with AI request");
  }
});

app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});