# Gemini + Netlify Proxy — Zero-Config Starter

## What this is
A tiny site + serverless function. The browser never sees your API key. 
You deploy it on Netlify and set `GOOGLE_API_KEY` in Netlify → Site settings → Environment variables.

## Quickstart
1) Install Netlify CLI (optional for local test)
   npm i -g netlify-cli

2) Install deps
   npm i

3) Local test (reads GOOGLE_API_KEY from your shell if set)
   netlify dev
   (open http://localhost:8888)

4) Deploy
   - Push this folder to a Git repo (GitHub).
   - In Netlify, "Add new site" → "Import from Git"
   - After it builds once, go to Site settings → Environment variables → add:
       GOOGLE_API_KEY = your_gemini_key
   - Redeploy site

5) After first deploy, edit netlify/functions/generate.js:
   - Add your live site URL to ALLOW_ORIGINS
   - Commit + redeploy