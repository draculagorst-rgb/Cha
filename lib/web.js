const fs = require("fs");
const path = require("path");
const sessionManager = require("./sessionManager");
const githubStore = require("./githubStore");

const PAGE = path.join(__dirname, "..", "public", "index.html");
const hits = new Map();

// 5 demandes de code maximum par IP toutes les 10 minutes
function limited(ip) {
    const now = Date.now();
    const list = (hits.get(ip) || []).filter((t) => now - t < 10 * 60 * 1000);
    list.push(now);
    hits.set(ip, list);
    return list.length > 5;
}

function json(res, status, data) {
    res.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
    res.end(JSON.stringify(data));
}

function readBody(req) {
    return new Promise((resolve, reject) => {
        let body = "";
        req.on("data", (chunk) => {
            body += chunk;
            if (body.length > 2048) { reject(new Error("too large")); req.destroy(); }
        });
        req.on("end", () => resolve(body));
        req.on("error", reject);
    });
}

module.exports = async (req, res) => {
    try {
        const url = new URL(req.url, "http://localhost");
        const ip = (req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";

        if (url.pathname === "/health") {
            res.writeHead(200, { "Content-Type": "text/plain" });
            return res.end("Queen Chama V1 IS ONLINE");
        }

        if ((req.method === "GET" || req.method === "HEAD") && url.pathname === "/") {
            res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
            return res.end(req.method === "HEAD" ? undefined : fs.readFileSync(PAGE));
        }

        if (req.method === "POST" && url.pathname === "/api/pair") {
            if (limited(ip)) return json(res, 429, { error: "Trop de demandes. Réessaie dans quelques minutes." });
            let number = "";
            try { number = JSON.parse(await readBody(req)).number; } catch {}
            try {
                const code = await sessionManager.createPairing(number);
                return json(res, 200, { code });
            } catch (e) {
                return json(res, 400, { error: e.message });
            }
        }

        if (req.method === "GET" && url.pathname === "/api/count") {
            let connected = null;
            let source = "github";
            try { connected = await githubStore.countSessions(); } catch (e) { console.error("Count error:", e.message); }
            if (connected === null) { connected = sessionManager.localCount(); source = "local"; }
            return json(res, 200, { connected, source });
        }

        if (req.method === "GET" && url.pathname === "/api/status") {
            return json(res, 200, { state: sessionManager.status(url.searchParams.get("number")) });
        }

        res.writeHead(404, { "Content-Type": "text/plain" });
        res.end("Not found");
    } catch (e) {
        res.writeHead(500, { "Content-Type": "text/plain" });
        res.end("Server error");
    }
};
