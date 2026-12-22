// ======================================================
// USER SETTINGS - un espace de réglages par numéro
// Fichier : usersettings.json  { "main": {...}, "50937123456": {...} }
// Chaque numéro (session) a ses propres : prefix, mode, autoread,
// autoreact, autotyping, antilink, antigroupmention, groups.
// ======================================================

const fs = require("fs");
const path = require("path");
const settings = require("../settings");
const githubStore = require("./githubStore");

const FILE = path.join(__dirname, "..", "usersettings.json");
const LEGACY_DB = path.join(__dirname, "..", "database.json");

let cache = null;

function load() {
    if (cache) return cache;
    try {
        cache = JSON.parse(fs.readFileSync(FILE, "utf8"));
    } catch {
        cache = {};
    }
    if (!cache || typeof cache !== "object" || Array.isArray(cache)) cache = {};
    return cache;
}

function save() {
    if (!cache) return;
    try {
        const tmp = FILE + ".tmp";
        fs.writeFileSync(tmp, JSON.stringify(cache, null, 2));
        fs.renameSync(tmp, FILE);
        githubStore.touch("usersettings");
    } catch (e) {
        console.error("UserSettings save error:", e.message);
    }
}

function defaults(id) {
    const d = {
        prefix: settings.prefix || ".",
        mode: "public",
        autoread: false,
        autoreact: false,
        autotyping: false,
        antilink: [],
        antilinkMode: {},
        antigroupmention: {},
        groups: {}
    };

    // Le numéro principal reprend ses anciens réglages globaux (database.json)
    if (id === "main") {
        try {
            const old = JSON.parse(fs.readFileSync(LEGACY_DB, "utf8"));
            if (old.mode) d.mode = old.mode;
            if (typeof old.autoread === "boolean") d.autoread = old.autoread;
            if (typeof old.autoreact === "boolean") d.autoreact = old.autoreact;
            if (typeof old.autotyping === "boolean") d.autotyping = old.autotyping;
            if (Array.isArray(old.antilink)) d.antilink = old.antilink;
            if (old.antilinkMode && typeof old.antilinkMode === "object") d.antilinkMode = old.antilinkMode;
            if (old.antigroupmention && typeof old.antigroupmention === "object" && !Array.isArray(old.antigroupmention)) {
                d.antigroupmention = old.antigroupmention;
            }
            if (old.groups && typeof old.groups === "object") d.groups = old.groups;
        } catch {}
    }
    return d;
}

// Objet "vivant" des réglages d'un numéro (le crée si besoin)
function get(id) {
    const key = String(id || "main");
    const all = load();
    let created = false;
    if (!all[key] || typeof all[key] !== "object") {
        all[key] = defaults(key);
        created = true;
    }
    // Complète les champs manquants (anciennes versions)
    const base = defaults(key === "main" ? "__none__" : key);
    for (const k of Object.keys(base)) {
        if (all[key][k] === undefined) {
            all[key][k] = base[k];
            created = true;
        }
    }
    if (created) save();
    return all[key];
}

// Raccourci : réglages du numéro auquel appartient ce socket
function of(sock) {
    return get(sock && sock.sessionId ? sock.sessionId : "main");
}

function prefixOf(sock) {
    return of(sock).prefix || settings.prefix || ".";
}

function remove(id) {
    const all = load();
    if (all[String(id)]) {
        delete all[String(id)];
        save();
    }
}

module.exports = { FILE, get, of, prefixOf, save, remove };
