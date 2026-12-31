const http = require("http");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GOAL_API_KEY;

// Small in-memory cache to reduce repeated upstream GOAL API requests.
const responseCache = new Map();
const inFlight = new Map();
const CACHE_MAX_ENTRIES = 500;

function cacheTtl(path) {
    if (path === "/fixtures/live") return 60000;
    if (path.startsWith("/fixtures/date/")) return 300000;
    if (path === "/news" || path.startsWith("/news/match/")) return 300000;
    if (path === "/teams" || path === "/leagues") return 21600000;
    if (path === "/players/search" || path === "/players") return 600000;
    if (path.startsWith("/fixtures/")) return 60000;
    if (path.startsWith("/players/") || path.startsWith("/teams/")) return 300000;
    return 60000;
}

async function cachedGoalRequest(url, path) {
    const key = url.toString();
    const now = Date.now();
    const cached = responseCache.get(key);
    if (cached && cached.expiresAt > now) return cached;
    if (inFlight.has(key)) return inFlight.get(key);

    const pending = (async () => {
        const upstream = await fetch(url, {
            headers: { Authorization: `Bearer ${API_KEY}`, Accept: "application/json" }
        });
        const body = await upstream.json();
        const result = { status: upstream.status, body };
        if (upstream.ok) {
            if (responseCache.size >= CACHE_MAX_ENTRIES) {
                const oldestKey = responseCache.keys().next().value;
                if (oldestKey) responseCache.delete(oldestKey);
            }
            responseCache.set(key, { ...result, expiresAt: Date.now() + cacheTtl(path) });
        }
        return result;
    })();

    inFlight.set(key, pending);
    try {
        return await pending;
    } finally {
        inFlight.delete(key);
    }
}

const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Content-Type", "application/json; charset=utf-8");

    const pathname = new URL(req.url, `http://${req.headers.host}`).pathname.replace(/\/+$/, "") || "/";

    if (pathname === "/") {
        res.writeHead(200);
        res.end(JSON.stringify({
            status: "online",
            message: "GP SPORTS HD API is running"
        }));
        return;
    }

    if (pathname.startsWith("/api/goal/")) {
        if (!API_KEY) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: "GOAL_API_KEY is missing on the hosting server" }));
            return;
        }
        const apiPath = pathname.slice("/api/goal".length);
        if (!( /^\/fixtures\/[a-zA-Z0-9_-]+(\/(events|lineups|statistics|cards|substitutions|commentary|odds|live-odds|predictions))?$/.test(apiPath) || /^\/fixtures\/date\/\d{4}-\d{2}-\d{2}$/.test(apiPath) || /^\/news\/match\/[a-zA-Z0-9_-]+$/.test(apiPath) || apiPath === "/news" || apiPath === "/teams" || apiPath === "/leagues" || apiPath === "/players" || apiPath === "/players/search" || /^\/players\/[a-zA-Z0-9_-]+(\/statistics)?$/.test(apiPath) || /^\/teams\/[a-zA-Z0-9_-]+(\/(players|upcoming|fixtures|results|statistics))?$/.test(apiPath) || /^\/coaches\/team\/[a-zA-Z0-9_-]+$/.test(apiPath) )) {
            res.writeHead(400);
            res.end(JSON.stringify({ error: "Unsupported data request" }));
            return;
        }
        try {
            const upstreamUrl = new URL("https://api.goal-api.com/v1" + apiPath);
            upstreamUrl.search = new URL(req.url, `http://${req.headers.host}`).search;
            const result = await cachedGoalRequest(upstreamUrl, apiPath);
            res.writeHead(result.status);
            res.end(JSON.stringify(result.body));
        } catch (error) {
            res.writeHead(502);
            res.end(JSON.stringify({ error: "GOAL API request failed", details: error.message }));
        }
        return;
    }

    if (pathname === "/api/live") {
        if (!API_KEY) {
            res.writeHead(500);
            res.end(JSON.stringify({
                error: "GOAL_API_KEY is missing on the hosting server"
            }));
            return;
        }

        try {
            const liveUrl = new URL("https://api.goal-api.com/v1/fixtures/live");
            const liveResult = await cachedGoalRequest(liveUrl, "/fixtures/live");
            const payload = liveResult.body;

            if (liveResult.status < 200 || liveResult.status >= 300 || payload.success === false) {
                res.writeHead(liveResult.status || 502);
                res.end(JSON.stringify({
                    error: "GOAL API request failed",
                    details: payload.error || payload.message || "Unknown API error"
                }));
                return;
            }

            const fixtures = Array.isArray(payload.data)
                ? payload.data
                : payload.data
                    ? [payload.data]
                    : [];

            // Read score fields from the provider without inventing 0-0 when missing.
            const scoreValue = (...values) => {
                for (const value of values) {
                    if (value !== undefined && value !== null && value !== "") {
                        const n = Number(value);
                        if (Number.isFinite(n)) return n;
                    }
                }
                return null;
            };
            const matches = fixtures.map(match => {
                const score = match.score || match.scores || match.goals || match.result || {};
                const homeScore = scoreValue(match.homeScore, match.homeTeamScore, match.scoreHome, match.home_goals, score.home, score.homeScore, score.home_score, score.fulltime?.home, score.current?.home);
                const awayScore = scoreValue(match.awayScore, match.awayTeamScore, match.scoreAway, match.away_goals, score.away, score.awayScore, score.away_score, score.fulltime?.away, score.current?.away);
                const statusText = match.matchStatus || match.matchPeriod || match.status || "";
                const elapsed = match.matchElapsed ?? match.minute ?? match.elapsed ?? null;
                return {
                id: match.id || match.apiId || match.fixtureId || "",
                league: { name: match.league?.name || match.leagueName || "Football" },
                teams: {
                    home: { name: match.homeTeam?.name || match.homeTeamName || "Home team", logo: match.homeTeam?.logo || match.homeTeam?.image || match.homeTeam?.crest || match.homeTeam?.logoUrl || match.homeTeam?.badge || "", id: match.homeTeam?.id || match.homeTeam?.apiId || "" },
                    away: { name: match.awayTeam?.name || match.awayTeamName || "Away team", logo: match.awayTeam?.logo || match.awayTeam?.image || match.awayTeam?.crest || match.awayTeam?.logoUrl || match.awayTeam?.badge || "", id: match.awayTeam?.id || match.awayTeam?.apiId || "" }
                },
                goals: {
                    home: homeScore,
                    away: awayScore
                },
                fixture: {
                    status: {
                        elapsed,
                        short: statusText
                    }
                }
            };
            });

            res.writeHead(200);
            res.end(JSON.stringify({ response: matches }));
        } catch (error) {
            res.writeHead(502);
            res.end(JSON.stringify({
                error: "Failed to fetch live scores from GOAL API",
                details: error.message
            }));
        }
        return;
    }

    res.writeHead(404);
    res.end(JSON.stringify({ error: "Not found" }));
});

server.listen(PORT, "0.0.0.0", () => {
    console.log(`GP SPORTS HD API running on port ${PORT}`);
});
