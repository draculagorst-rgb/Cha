const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

// Variables d'environnement (jamais dans le code) :
//   GITHUB_TOKEN  : token GitHub avec accès en écriture au dépôt
//   GITHUB_REPO   : "utilisateur/depot" (dépôt PRIVÉ)
//   GITHUB_BRANCH : (optionnel) branche de sauvegarde, créée si absente
const API = process.env.GITHUB_API || "https://api.github.com";
const TOKEN = process.env.GITHUB_TOKEN;
const REPO = process.env.GITHUB_REPO;
const BRANCH = process.env.GITHUB_BRANCH || "";

const ROOT = path.join(__dirname, "..");
const DB_FILE = path.join(ROOT, "database.json");
const USER_FILE = path.join(ROOT, "usersettings.json");
const SYNC_DELAY = 30 * 1000;
const FLUSH_EVERY = 5 * 60 * 1000;

const enabled = () => !!(TOKEN && REPO);

// ---------- API GitHub ----------
async function api(method, url, { body, raw } = {}) {
    return fetch(API + url, {
        method,
        headers: {
            Authorization: `Bearer ${TOKEN}`,
            "User-Agent": "queen-chama-v1",
            "X-GitHub-Api-Version": "2022-11-28",
            Accept: raw ? "application/vnd.github.raw+json" : "application/vnd.github+json",
            ...(body ? { "Content-Type": "application/json" } : {})
        },
        body: body ? JSON.stringify(body) : undefined
    });
}

const refQuery = () => (BRANCH ? `?ref=${encodeURIComponent(BRANCH)}` : "");
const fail = (r) => new Error(`GitHub ${r.status}`);

async function getSha(p) {
    const r = await api("GET", `/repos/${REPO}/contents/${p}${refQuery()}`);
    if (r.status === 404) return null;
    if (!r.ok) throw fail(r);
    return (await r.json()).sha;
}

async function putFile(p, buf) {
    for (let i = 0; i < 2; i++) {
        const sha = await getSha(p);
        const r = await api("PUT", `/repos/${REPO}/contents/${p}`, {
            body: {
                message: `sync ${p}`,
                content: buf.toString("base64"),
                ...(sha ? { sha } : {}),
                ...(BRANCH ? { branch: BRANCH } : {})
            }
        });
        if (r.ok) return;
        if (r.status !== 409 && r.status !== 422) throw fail(r);
    }
    throw new Error("GitHub conflict");
}

async function getFile(p) {
    const r = await api("GET", `/repos/${REPO}/contents/${p}${refQuery()}`, { raw: true });
    if (r.status === 404) return null;
    if (!r.ok) throw fail(r);
    return Buffer.from(await r.arrayBuffer());
}

async function listDir(p) {
    const r = await api("GET", `/repos/${REPO}/contents/${p}${refQuery()}`);
    if (r.status === 404) return [];
    if (!r.ok) throw fail(r);
    const j = await r.json();
    return Array.isArray(j) ? j.map((x) => x.name) : [];
}

async function deleteFile(p) {
    const sha = await getSha(p);
    if (!sha) return;
    await api("DELETE", `/repos/${REPO}/contents/${p}`, {
        body: { message: `remove ${p}`, sha, ...(BRANCH ? { branch: BRANCH } : {}) }
    });
}

async function ensureBranch() {
    if (!BRANCH) return;
    const ref = await api("GET", `/repos/${REPO}/git/ref/heads/${encodeURIComponent(BRANCH)}`);
    if (ref.ok) return;
    if (ref.status !== 404) throw fail(ref);
    const repo = await (await api("GET", `/repos/${REPO}`)).json();
    const base = await (await api("GET", `/repos/${REPO}/git/ref/heads/${repo.default_branch}`)).json();
    await api("POST", `/repos/${REPO}/git/refs`, {
        body: { ref: `refs/heads/${BRANCH}`, sha: base.object.sha }
    });
}

// ---------- Dossier <-> JSON ----------
function packDir(dir) {
    const files = {};
    const walk = (d, rel = "") => {
        for (const e of fs.readdirSync(d, { withFileTypes: true })) {
            const full = path.join(d, e.name);
            const r = rel ? `${rel}/${e.name}` : e.name;
            if (e.isDirectory()) walk(full, r);
            else files[r] = fs.readFileSync(full).toString("base64");
        }
    };
    walk(dir);
    return files;
}

function unpackDir(dir, files) {
    const base = path.resolve(dir);
    for (const [rel, b64] of Object.entries(files)) {
        const target = path.resolve(base, rel);
        if (!target.startsWith(base + path.sep)) continue;
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, Buffer.from(b64, "base64"));
    }
}

// ---------- Suivi et synchronisation ----------
const targets = new Map(); // key -> { repoPath, read }
const lastHash = new Map();
const timers = new Map();

function trackDir(key, dir, repoPath) {
    targets.set(key, {
        repoPath,
        read: () =>
            fs.existsSync(dir) && fs.readdirSync(dir).length
                ? Buffer.from(JSON.stringify(packDir(dir)))
                : null
    });
}

function trackFile(key, file, repoPath) {
    targets.set(key, {
        repoPath,
        read: () => (fs.existsSync(file) ? fs.readFileSync(file) : null)
    });
}

async function sync(key) {
    if (!enabled()) return;
    const t = targets.get(key);
    if (!t) return;
    const buf = t.read();
    if (!buf) return;
    const hash = crypto.createHash("sha1").update(buf).digest("hex");
    if (lastHash.get(key) === hash) return;
    await putFile(t.repoPath, buf);
    lastHash.set(key, hash);
}

// Planifie une sauvegarde (regroupe les mises à jour rapprochées)
function touch(key) {
    if (!enabled() || timers.has(key)) return;
    timers.set(key, setTimeout(() => {
        timers.delete(key);
        sync(key).catch((e) => console.error("GitHub sync error:", e.message));
    }, SYNC_DELAY));
}

async function flushAll() {
    if (!enabled()) return;
    for (const key of targets.keys()) {
        try { await sync(key); } catch (e) { console.error("GitHub sync error:", e.message); }
    }
}

function untrack(key) {
    const t = targets.get(key);
    targets.delete(key);
    lastHash.delete(key);
    clearTimeout(timers.get(key));
    timers.delete(key);
    if (enabled() && t) deleteFile(t.repoPath).catch((e) => console.error("GitHub delete error:", e.message));
}

// ---------- Restauration au démarrage ----------
async function restoreAll() {
    if (!enabled()) {
        console.log("ℹ️ GitHub storage disabled (GITHUB_TOKEN / GITHUB_REPO not set).");
        return;
    }

    await ensureBranch();

    const mainDir = path.resolve("session");
    if (!fs.existsSync(path.join(mainDir, "creds.json"))) {
        const buf = await getFile("data/main.json");
        if (buf) {
            unpackDir(mainDir, JSON.parse(buf));
            console.log("☁️ Main session restored from GitHub.");
        }
    }

    const db = await getFile("data/database.json");
    if (db) {
        fs.writeFileSync(DB_FILE, db);
        console.log("☁️ database.json restored from GitHub.");
    }

    const us = await getFile("data/usersettings.json");
    if (us) {
        fs.writeFileSync(USER_FILE, us);
        console.log("☁️ usersettings.json restored from GitHub.");
    }

    for (const name of await listDir("data/sessions")) {
        const m = name.match(/^(\d{8,15})\.json$/);
        if (!m) continue;
        const dir = path.join(ROOT, "sessions", m[1]);
        if (fs.existsSync(path.join(dir, "creds.json"))) continue;
        const buf = await getFile(`data/sessions/${name}`);
        if (buf) {
            unpackDir(dir, JSON.parse(buf));
            console.log(`☁️ Session restored from GitHub: ${m[1]}`);
        }
    }

    trackFile("db", DB_FILE, "data/database.json");
    trackFile("usersettings", USER_FILE, "data/usersettings.json");

    setInterval(flushAll, FLUSH_EVERY).unref();

    const stop = async () => {
        await flushAll();
        process.exit(0);
    };
    process.once("SIGTERM", stop);
    process.once("SIGINT", stop);
}

// Nombre total de sessions sauvegardées sur GitHub (numéro principal + numéros liés)
let countCache = { t: 0, n: null };
async function countSessions() {
    if (!enabled()) return null;
    if (countCache.n !== null && Date.now() - countCache.t < 60 * 1000) return countCache.n;
    const subs = (await listDir("data/sessions")).filter((n) => /^\d{8,15}\.json$/.test(n)).length;
    const hasMain = require("../settings").countMainSession && (await listDir("data")).includes("main.json");
    countCache = { t: Date.now(), n: subs + (hasMain ? 1 : 0) };
    return countCache.n;
}

module.exports = {
    countSessions,
    enabled, restoreAll, trackDir, trackFile, touch, untrack, flushAll
};