// ======================================================
// AUTO JOIN : groupes + chaînes (liens dans settings.js > autoJoin)
// - attend que la connexion soit stable, réessaie 3 fois
// - "déjà dans le groupe / déjà abonné" compte comme réussi
// - en cas d'échec, envoie le détail de l'erreur au numéro lui-même
// ======================================================

const settings = require("../settings");

const done = new Set();     // sessions pour lesquelles tout a réussi
const running = new Set();  // sessions en cours
const lastTry = new Map();  // session -> date de la dernière tentative

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const errText = (e) => String((e && (e.message || e.data || e)) || "unknown error");
const isAlready = (e) => /conflict|already|409/i.test(errText(e));

async function withRetry(fn, tries = 3) {
    let last;
    for (let i = 1; i <= tries; i++) {
        try {
            return await fn();
        } catch (e) {
            last = e;
            if (isAlready(e)) throw e;
            if (i < tries) await wait(4000 * i);
        }
    }
    throw last;
}

function lists() {
    const cfg = settings.autoJoin || {};
    const groups = [...new Set((cfg.groups || []).map(String).filter(Boolean))];
    const channels = [...new Set([settings.newsletterJid, ...(cfg.channels || [])].map(String).filter((x) => x && x !== "undefined"))];
    return { groups, channels };
}

// opts: { force, delay, notifyOnFail, cooldown (ms entre deux tentatives) }
async function run(sock, opts = {}) {
    const key = sock.sessionId || "main";
    if (running.has(key)) return ["⏳ AutoJoin is already running."];
    if (done.has(key) && !opts.force) return null;
    if (opts.cooldown && Date.now() - (lastTry.get(key) || 0) < opts.cooldown) return null;
    lastTry.set(key, Date.now());

    running.add(key);
    const lines = [];
    let failed = false;

    try {
        await wait(opts.delay === undefined ? 8000 : opts.delay);

        const { groups, channels } = lists();
        if (!groups.length && !channels.length) {
            lines.push("ℹ️ No links configured (settings.js > autoJoin).");
        }

        for (const link of groups) {
            const code = link.match(/chat\.whatsapp\.com\/([A-Za-z0-9]+)/)?.[1];
            if (!code) {
                lines.push(`⚠️ Invalid group link: ${link}`);
                failed = true;
                continue;
            }
            try {
                await withRetry(() => sock.groupAcceptInvite(code));
                lines.push(`✅ Group joined: ${code}`);
            } catch (e) {
                if (isAlready(e)) lines.push(`✅ Already in group: ${code}`);
                else { lines.push(`⚠️ Group ${code}: ${errText(e)}`); failed = true; }
            }
            await wait(3000);
        }

        for (const item of channels) {
            let jid = item;
            try {
                if (!jid.endsWith("@newsletter")) {
                    const code = jid.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/)?.[1];
                    if (!code) {
                        lines.push(`⚠️ Invalid channel link: ${item}`);
                        failed = true;
                        continue;
                    }
                    const meta = await withRetry(() => sock.newsletterMetadata("invite", code));
                    jid = meta && meta.id;
                    if (!jid) {
                        lines.push(`⚠️ Channel not found: ${item}`);
                        failed = true;
                        continue;
                    }
                }
                await withRetry(() => sock.newsletterFollow(jid));
                lines.push(`✅ Following channel: ${jid}`);
            } catch (e) {
                if (isAlready(e)) lines.push(`✅ Already following: ${jid}`);
                else { lines.push(`⚠️ Channel ${item}: ${errText(e)}`); failed = true; }
            }
            await wait(3000);
        }
    } finally {
        running.delete(key);
    }

    if (!failed) done.add(key);
    console.log("AutoJoin [" + key + "]\n" + lines.join("\n"));

    // En cas d'erreur, on prévient le numéro lui-même (pas besoin de lire les logs)
    if (failed && opts.notifyOnFail) {
        try {
            const me = String(sock.user.id).replace(/:\d+@/, "@");
            await sock.sendMessage(me, { text: "🔗 *AutoJoin report*\n\n" + lines.join("\n") });
        } catch {}
    }

    return lines;
}

module.exports = { run };
