// test.js — Run with: node test.js
// Tests your OpenAI API key and model connection

require("dotenv").config();

const OpenAI = require("openai");
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,  // pulled from .env — never hardcode!
});

const response = openai.responses.create({
  model: "gpt-5-nano",
  input: "write a haiku about mental health",
  store: true,
});

response
  .then((result) => {
    console.log("✅ Connected! Melon says:\n");
    console.log(result.output_text);
  })
  .catch((err) => {
    console.error("❌ Error:", err.message);
  });
