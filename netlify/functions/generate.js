/**
 * Netlify Function (ESM) - Server-side proxy for Gemini
 * Saves your API key on the server and keeps the browser clean.
 */
import { GoogleGenerativeAI } from "@google/generative-ai";

const ALLOW_ORIGINS = [
  "http://localhost:8888", // netlify dev
  // add your deployed site URL below after first deploy, e.g. "https://your-site.netlify.app"
];

function corsHeaders(origin) {
  const ok = ALLOW_ORIGINS.includes(origin) ? origin : ALLOW_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": ok || "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Methods": "POST, OPTIONS"
  };
}

export async function handler(event, context) {
  const origin = event.headers?.origin || "";
  const headers = corsHeaders(origin);

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers };
  }

  if (event.httpMethod !== "POST") {
    return { statusCode: 405, headers, body: JSON.stringify({ error: "Use POST" }) };
  }

  if (!process.env.GOOGLE_API_KEY) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: "Server missing GOOGLE_API_KEY" }) };
  }

  try {
    const { prompt, system, model = "gemini-1.5-flash" } = JSON.parse(event.body || "{}") ?? {};

    if (!prompt || typeof prompt !== "string" || prompt.trim().length === 0) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: "Missing prompt" }) };
    }

    const MAX_PROMPT_LEN = 4000;
    if (prompt.length > MAX_PROMPT_LEN) {
      return { statusCode: 413, headers, body: JSON.stringify({ error: "Prompt too long" }) };
    }

    const MAX_TOKENS = 768;
    const TIMEOUT_MS = 28000;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

    const genAI = new GoogleGenerativeAI(process.env.GOOGLE_API_KEY);
    const mdl = genAI.getGenerativeModel({ model, systemInstruction: system || undefined });

    let result;
    try {
      result = await mdl.generateContent(
        {
          contents: [{ role: "user", parts: [{ text: prompt }]}],
          generationConfig: { maxOutputTokens: MAX_TOKENS, temperature: 0.7 }
        },
        { signal: controller.signal }
      );
    } finally {
      clearTimeout(timeout);
    }

    const text = result?.response?.text?.() ?? "";
    return { statusCode: 200, headers: { ...headers, "Content-Type": "application/json" }, body: JSON.stringify({ text }) };
  } catch (err) {
    const msg = err?.message || "Unknown error";
    const status = /429|rate/i.test(msg) ? 429 : 500;
    return { statusCode: status, headers, body: JSON.stringify({ error: msg }) };
  }
}