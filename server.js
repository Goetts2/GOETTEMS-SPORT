// GOETTEMS Sports 1.2 — servidor para API Ninjas.
// Node.js 18+. A chave permanece somente no ambiente do servidor.
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const API_KEY = process.env.API_NINJAS_KEY;
const BASE = "https://api.api-ninjas.com/v1";

// IDs antigos da API-Football são mantidos para não quebrar os botões da tela.
// Atenção: a API Ninjas não lista a Série B brasileira nem a Copa do Brasil.
const COMPETITIONS = [
  { id: 71, name: "Brasileirão Série A", code: "brasileirao" },
  { id: 72, name: "Brasileirão Série B", code: null },
  { id: 73, name: "Copa do Brasil", code: null },
  { id: 13, name: "Copa Libertadores", code: "libertadores" },
  { id: 11, name: "Copa Sul-Americana", code: "sudamericana" },
  { id: 39, name: "Premier League", code: "epl" },
  { id: 2, name: "Champions League", code: "ucl" },
  { id: 140, name: "La Liga", code: "laliga" },
  { id: 78, name: "Bundesliga", code: "bundesliga" },
  { id: 135, name: "Serie A italiana", code: "seriea" }
];
const byId = new Map(COMPETITIONS.map(c => [String(c.id), c]));
const byCode = new Map(COMPETITIONS.filter(c => c.code).map(c => [c.code, c]));
const byName = new Map(COMPETITIONS.map(c => [c.name.toLowerCase(), c]));

app.use(express.static(__dirname));

function brazilDate() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo", year: "numeric", month: "2-digit", day: "2-digit"
  }).format(new Date());
}

function resolveCompetition(value) {
  const key = String(value ?? "").trim();
  return byId.get(key) || byCode.get(key.toLowerCase()) || byName.get(key.toLowerCase()) || null;
}

function requireKey() {
  if (!API_KEY) {
    const error = new Error("Configure a variável API_NINJAS_KEY no ambiente do servidor.");
    error.status = 503;
    throw error;
  }
}

async function ninja(endpoint, params = {}) {
  requireKey();
  const url = new URL(`${BASE}/${endpoint}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  const response = await fetch(url, {
    headers: { "X-Api-Key": API_KEY, "Accept": "application/json" },
    signal: AbortSignal.timeout(15000)
  });
  const raw = await response.text();
  let body;
  try { body = raw ? JSON.parse(raw) : {}; }
  catch { body = { error: raw || "Resposta inválida da API Ninjas." }; }

  if (!response.ok) {
    const message = body.error || body.message || `API Ninjas respondeu HTTP ${response.status}.`;
    const error = new Error(message);
    error.status = response.status === 401 || response.status === 403 ? 502 : response.status;
    throw error;
  }
  return body;
}

function numeric(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function elapsedMinutes(clock) {
  if (typeof clock !== "string") return null;
  const match = clock.match(/(\d{1,3})/);
  return match ? Number(match[1]) : null;
}

function normalizeMatch(game, competition) {
  const statusMap = {
    scheduled: { short: "NS", long: "Agendado" },
    in_progress: { short: "LIVE", long: "Em andamento" },
    final: { short: "FT", long: "Encerrado" },
    postponed: { short: "PST", long: "Adiado" },
    canceled: { short: "CANC", long: "Cancelado" },
    suspended: { short: "SUSP", long: "Suspenso" },
    delayed: { short: "DEL", long: "Atrasado" }
  };
  const status = statusMap[game.status] || { short: "NS", long: game.status || "Indefinido" };
  const date = game.start_time || (game.date ? `${game.date}T12:00:00Z` : null);
  return {
    fixture: {
      id: game.game_id || `${competition.code}-${game.date || "match"}`,
      date,
      status: { ...status, elapsed: elapsedMinutes(game.clock) },
      venue: { name: game.venue?.name || null }
    },
    league: { id: competition.id, name: competition.name, season: game.season ?? null },
    teams: {
      home: { id: game.home_team?.team_id || null, name: game.home_team?.name || "Time da casa", logo: null },
      away: { id: game.away_team?.team_id || null, name: game.away_team?.name || "Time visitante", logo: null }
    },
    goals: { home: numeric(game.home_score), away: numeric(game.away_score) },
    _source: "API Ninjas"
  };
}

function unavailableCompetition(res, competition) {
  return res.status(400).json({
    error: `${competition.name} não está disponível no catálogo atual da API Ninjas.`,
    provider: "API Ninjas"
  });
}

app.get("/api/health", (_req, res) => {
  res.json({
    service: "GOETTEMS Sports 1.2",
    provider: "API Ninjas",
    keyConfigured: Boolean(API_KEY),
    supportedCompetitions: COMPETITIONS.filter(c => c.code).map(({ id, name, code }) => ({ id, name, code })),
    unavailableCompetitions: COMPETITIONS.filter(c => !c.code).map(({ id, name }) => ({ id, name })),
    note: "keyConfigured confirma apenas que a variável existe; consulte /api/fixtures para testar a autenticação."
  });
});

app.get("/api/fixtures", async (req, res) => {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || "") ? req.query.date : brazilDate();
    const supported = COMPETITIONS.filter(c => c.code);
    const settled = await Promise.allSettled(supported.map(async competition => {
      const games = await ninja("soccermatches", { league: competition.code, date });
      if (!Array.isArray(games)) throw new Error(`Formato inesperado para ${competition.name}.`);
      return games.map(game => normalizeMatch(game, competition));
    }));
    const matches = [];
    const errors = [];
    settled.forEach((item, index) => {
      if (item.status === "fulfilled") matches.push(...item.value);
      else errors.push({ league: supported[index].name, message: item.reason?.message || "Falha na consulta." });
    });
    if (!matches.length && errors.length) {
      const error = new Error(errors.map(item => `${item.league}: ${item.message}`).join(" | "));
      error.status = 502;
      throw error;
    }
    matches.sort((a, b) => new Date(a.fixture.date || 0) - new Date(b.fixture.date || 0));
    res.set("Cache-Control", "no-store").json({ response: matches, provider: "API Ninjas", partialErrors: errors });
  } catch (error) {
    res.status(error.status || 502).json({ error: error.message, provider: "API Ninjas" });
  }
});

app.get("/api/live", async (_req, res) => {
  try {
    const date = brazilDate();
    const supported = COMPETITIONS.filter(c => c.code);
    const settled = await Promise.allSettled(supported.map(async competition => {
      const games = await ninja("soccermatches", { league: competition.code, date, status: "in_progress" });
      if (!Array.isArray(games)) throw new Error(`Formato inesperado para ${competition.name}.`);
      return games.map(game => normalizeMatch(game, competition));
    }));
    const matches = settled.filter(item => item.status === "fulfilled").flatMap(item => item.value);
    const errors = settled.filter(item => item.status === "rejected").map(item => item.reason?.message || "Falha na consulta.");
    res.set("Cache-Control", "no-store").json({ response: matches, provider: "API Ninjas", partialErrors: errors });
  } catch (error) {
    res.status(error.status || 502).json({ error: error.message, provider: "API Ninjas" });
  }
});

app.get("/api/standings", async (req, res) => {
  try {
    const competition = resolveCompetition(req.query.league);
    if (!competition) return res.status(400).json({ error: "Competição não reconhecida.", provider: "API Ninjas" });
    if (!competition.code) return unavailableCompetition(res, competition);
    const season = /^\d{4}$/.test(req.query.season || "") ? req.query.season : undefined;
    const data = await ninja("soccerstandings", { league: competition.code, season });
    if (!Array.isArray(data)) throw new Error("A API não retornou uma tabela válida.");
    res.set("Cache-Control", "no-store").json({ response: data, provider: "API Ninjas" });
  } catch (error) {
    res.status(error.status || 502).json({ error: error.message, provider: "API Ninjas" });
  }
});

app.get("/api/teams", async (req, res) => {
  try {
    const competition = resolveCompetition(req.query.league);
    if (!competition) return res.status(400).json({ error: "Competição não reconhecida.", provider: "API Ninjas" });
    if (!competition.code) return unavailableCompetition(res, competition);
    const data = await ninja("soccerclubs", { league: competition.code });
    if (!Array.isArray(data)) throw new Error("A API não retornou uma lista de clubes válida.");
    res.set("Cache-Control", "no-store").json({
      response: data.map(club => ({
        team: { id: club.team_id || null, name: club.name || club.short_name || "Clube", logo: null },
        country: club.country || null,
        venue: club.venue || null
      })),
      provider: "API Ninjas",
      note: "A API Ninjas fornece nomes e identificadores, mas não fornece imagens dos escudos."
    });
  } catch (error) {
    res.status(error.status || 502).json({ error: error.message, provider: "API Ninjas" });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`GOETTEMS Sports 1.2 com API Ninjas em http://localhost:${port}`));
