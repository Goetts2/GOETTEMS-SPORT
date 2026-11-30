// GOETTEMS Sports — proxy seguro para a API Ninjas.
// A chave fica no servidor, nunca no HTML do navegador.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_KEY = process.env.API_NINJAS_KEY;
const BASE = "https://api.api-ninjas.com/v1";

app.use(express.static(__dirname));

async function ninja(endpoint, params = {}) {
  if (!API_KEY) throw new Error("API_NINJAS_KEY não foi configurada nas variáveis de ambiente do servidor.");
  const url = new URL(`${BASE}/${endpoint}`);
  for (const [key,value] of Object.entries(params)) if (value) url.searchParams.set(key, value);
  const response = await fetch(url, { headers: { "X-Api-Key": API_KEY } });
  const text = await response.text();
  let data;
  try { data = JSON.parse(text); } catch { data = { error: text || "Resposta inválida da API Ninjas." }; }
  if (!response.ok) throw new Error(data.error || `API Ninjas respondeu HTTP ${response.status}`);
  return data;
}

const leagues = ["brasileirao","libertadores","sudamericana","epl","ucl","laliga","bundesliga","seriea","ligue1"];

app.get("/api/matches", async (req,res) => {
  try {
    const date = req.query.date || new Date().toISOString().slice(0,10);
    const results = await Promise.allSettled(leagues.map(league => ninja("soccermatches",{league,date})));
    const matches = [];
    const errors = [];
    results.forEach((r,i) => {
      if (r.status === "fulfilled" && Array.isArray(r.value)) matches.push(...r.value);
      else if (r.status === "rejected") errors.push(`${leagues[i]}: ${r.reason.message}`);
    });
    matches.sort((a,b) => new Date(a.start_time||0)-new Date(b.start_time||0));
    if (!matches.length && errors.length) return res.status(502).json({error:errors.join(" | ")});
    res.set("Cache-Control","public, max-age=45").json({matches, partial:errors.length>0, errors});
  } catch(e) { res.status(502).json({error:e.message}); }
});

app.get("/api/standings", async (req,res) => {
  try {
    const league = req.query.league;
    if (!league) return res.status(400).json({error:"Informe a competição."});
    const data = await ninja("soccerstandings",{league});
    res.set("Cache-Control","public, max-age=1800").json(data);
  } catch(e) { res.status(502).json({error:e.message}); }
});

app.get("/api/clubs", async (req,res) => {
  try {
    const league = req.query.league;
    if (!league) return res.status(400).json({error:"Informe a competição."});
    const data = await ninja("soccerclubs",{league});
    res.set("Cache-Control","public, max-age=3600").json(data);
  } catch(e) { res.status(502).json({error:e.message}); }
});

app.get("/api/health", (_req,res) => res.json({ok:true, provider:"API Ninjas", keyConfigured:Boolean(API_KEY)}));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`GOETTEMS Sports em http://localhost:${port}`));
