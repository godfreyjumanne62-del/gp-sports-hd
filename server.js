const http = require("http");

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GOAL_API_KEY;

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
        if (!( /^\/fixtures\/[a-zA-Z0-9_-]+(\/(events|lineups|statistics|cards|substitutions|commentary|odds|live-odds|predictions))?$/.test(apiPath) || /^\/news\/match\/[a-zA-Z0-9_-]+$/.test(apiPath) || apiPath === "/news" || apiPath === "/teams" || apiPath === "/leagues" || apiPath === "/players" || apiPath === "/players/search" || /^\/players\/[a-zA-Z0-9_-]+(\/statistics)?$/.test(apiPath) || /^\/teams\/[a-zA-Z0-9_-]+(\/(players|upcoming|fixtures|results|statistics))?$/.test(apiPath) || /^\/coaches\/team\/[a-zA-Z0-9_-]+$/.test(apiPath) )) {
            res.writeHead(400);
            res.end(JSON.stringify({ error: "Unsupported data request" }));
            return;
        }
        try {
            const upstreamUrl = new URL("https://api.goal-api.com/v1" + apiPath);
            upstreamUrl.search = new URL(req.url, `http://${req.headers.host}`).search;
            const upstream = await fetch(upstreamUrl, {
                headers: { Authorization: `Bearer ${API_KEY}`, Accept: "application/json" }
            });
            const body = await upstream.json();
            res.writeHead(upstream.status);
            res.end(JSON.stringify(body));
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
            const response = await fetch(
                "https://api.goal-api.com/v1/fixtures/live",
                {
                    headers: {
                        Authorization: `Bearer ${API_KEY}`,
                        Accept: "application/json"
                    }
                }
            );

            const payload = await response.json();

            if (!response.ok || payload.success === false) {
                res.writeHead(response.status || 502);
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

            // Keep the response shape expected by the existing website script.
            const matches = fixtures.map(match => ({
                id: match.id || match.apiId || match.fixtureId || "",
                league: { name: match.league?.name || match.leagueName || "Football" },
                teams: {
                    home: { name: match.homeTeam?.name || "Home team", logo: match.homeTeam?.logo || match.homeTeam?.image || match.homeTeam?.crest || match.homeTeam?.logoUrl || match.homeTeam?.badge || "", id: match.homeTeam?.id || match.homeTeam?.apiId || "" },
                    away: { name: match.awayTeam?.name || "Away team", logo: match.awayTeam?.logo || match.awayTeam?.image || match.awayTeam?.crest || match.awayTeam?.logoUrl || match.awayTeam?.badge || "", id: match.awayTeam?.id || match.awayTeam?.apiId || "" }
                },
                goals: {
                    home: match.homeScore ?? 0,
                    away: match.awayScore ?? 0
                },
                fixture: {
                    status: {
                        elapsed: match.matchElapsed ?? match.matchMinute ?? null,
                        short: match.matchStatus || ""
                    }
                }
            }));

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
