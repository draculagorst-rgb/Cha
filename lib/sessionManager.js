const fs = require("fs");
const path = require("path");
const settings = require("../settings");
const githubStore = require("./githubStore");
const userSettings = require("./userSettings");

const SESSIONS_DIR = path.join(__dirname, "..", "sessions");
const MAX_SESSIONS = settings.maxSessions || 20;
const PAIR_TIMEOUT = 3 * 60 * 1000;   // temps pour entrer le code
const COOLDOWN = 60 * 1000;           // délai entre deux codes pour un même numéro

// number -> { sock, status: "pairing" | "connecting" | "connected", code, timer }
const sessions = new Map();
const lastAttempt = new Map();
let starter = null;

const dirOf = (id) => path.join(SESSIONS_DIR, id);

function setStarter(fn) {
    starter = fn;
}

function isPaired(id) {
    try {
        const creds = JSON.parse(fs.readFileSync(path.join(dirOf(id), "creds.json"), "utf8"));
        return !!(creds.registered || creds.account);
    } catch {
        return false;
    }
}

// Compte local (secours si GitHub n'est pas configuré) : numéro principal + sessions liées
function localCount() {
    let n = settings.countMainSession && fs.existsSync(path.join(__dirname, "..", "session", "creds.json")) ? 1 : 0;
    try {
        for (const id of fs.readdirSync(SESSIONS_DIR)) if (isPaired(id)) n++;
    } catch {}
    return n;
}

function register(id, sock) {
    const entry = sessions.get(id) || { status: "connecting" };
    entry.sock = sock;
    sessions.set(id, entry);
}

function isCurrent(id, sock) {
    return sessions.get(id)?.sock === sock;
}

function setConnected(id) {
    const entry = sessions.get(id);
    if (!entry) return;
    entry.status = "connected";
    entry.code = null;
    clearTimeout(entry.timer);
}

function remove(id, wipe = false) {
    const entry = sessions.get(id);
    if (entry) {
        clearTimeout(entry.timer);
        sessions.delete(id);
        try { entry.sock?.end(); } catch {}
    }
    if (wipe) {
        fs.rmSync(dirOf(id), { recursive: true, force: true });
        githubStore.untrack(id);
        userSettings.remove(id);
    }
}

function status(raw) {
    const id = String(raw || "").replace(/\D/g, "");
    return sessions.get(id)?.status || "none";
}

function count() {
    return sessions.size;
}

async function createPairing(raw) {
    const number = String(raw || "").replace(/\D/g, "");

    if (number.length < 8 || number.length > 15) {
        throw new Error("Numéro invalide. Écris-le avec l'indicatif du pays, sans + ni espaces.");
    }
    if (number === String(settings.ownerNumber).replace(/\D/g, "")) {
        throw new Error("Ce numéro est celui du bot principal.");
    }

    const existing = sessions.get(number);
    if (existing?.status === "connected") throw new Error("Ce numéro est déjà connecté.");
    if (existing?.status === "connecting") throw new Error("Ce numéro est en cours de reconnexion, patiente un instant.");
    if (existing?.status === "pairing" && existing.code) return existing.code;

    if (!existing && sessions.size >= MAX_SESSIONS) {
        throw new Error("Le serveur est plein pour le moment. Réessaie plus tard.");
    }
    if (!starter) throw new Error("Le bot démarre, réessaie dans un instant.");

    const wait = COOLDOWN - (Date.now() - (lastAttempt.get(number) || 0));
    if (wait > 0) throw new Error(`Patiente ${Math.ceil(wait / 1000)} secondes avant de redemander un code.`);
    lastAttempt.set(number, Date.now());

    // On repart d'un dossier propre
    remove(number, true);
    fs.mkdirSync(SESSIONS_DIR, { recursive: true });

    const entry = { status: "pairing", code: null };
    sessions.set(number, entry);
    entry.timer = setTimeout(() => {
        if (sessions.get(number) === entry && entry.status !== "connected") remove(number, true);
    }, PAIR_TIMEOUT);

    try {
        const code = await new Promise((resolve, reject) => {
            const t = setTimeout(() => reject(new Error("Délai dépassé. Réessaie.")), 25000);
            starter(number, {
                onCode: (c) => { clearTimeout(t); resolve(c); },
                onError: (e) => { clearTimeout(t); reject(new Error(e?.message || "Impossible de générer le code.")); }
            }).catch((e) => { clearTimeout(t); reject(e); });
        });
        entry.code = code;
        return code;
    } catch (e) {
        if (sessions.get(number) === entry) remove(number, true);
        throw e;
    }
}

// Recharge au démarrage toutes les sessions déjà appairées
async function restoreAll() {
    if (!starter || !fs.existsSync(SESSIONS_DIR)) return;

    for (const id of fs.readdirSync(SESSIONS_DIR)) {
        if (!/^\d{8,15}$/.test(id) || sessions.has(id)) continue;

        if (!isPaired(id)) {
            fs.rmSync(dirOf(id), { recursive: true, force: true });
            continue;
        }

        sessions.set(id, { status: "connecting" });
        try {
            await starter(id);
            console.log(`🔁 Session restored: ${id}`);
        } catch (e) {
            console.error(`❌ Restore failed for ${id}:`, e.message);
            sessions.delete(id);
        }
        await new Promise((r) => setTimeout(r, 2500));
    }
}

module.exports = {
    localCount,
    SESSIONS_DIR,
    setStarter, register, isCurrent, isPaired,
    setConnected, remove, status, count,
    createPairing, restoreAll
};
