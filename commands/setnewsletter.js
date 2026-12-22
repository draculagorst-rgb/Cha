const fs = require("fs");
const path = require("path");

module.exports = async (sock, m, args) => {
    const from = m.key.remoteJid;
    const sender = m.key.participant || m.key.remoteJid;
    const settings = require("../settings");

    // 1. Owner only
    const isOwner = sender.includes(settings.ownerNumber.replace(/[^0-9]/g, "")) || m.key.fromMe;
    if (!isOwner) {
        return await sock.sendMessage(from, {
            text: "❌ *Access Denied:* Only the Bot Owner can use this command."
        }, { quoted: m });
    }

    // 2. Argument required (JID or channel link)
    const input = args.join(" ").trim();
    if (!input) {
        return await sock.sendMessage(from, {
            text: `╭━━━〔 *INVALID USAGE* 〕━━━⬣\n┃ ❌ *Missing newsletter JID or link!*\n┃\n┃ 📌 *Usage:* \`${settings.prefix}setnewsletter [jid or channel link]\`\n┃ 📝 *Example:* \`${settings.prefix}setnewsletter 120363xxxxxxxxxxxx@newsletter\`\n╰━━━━━━━━━━━━━━━━━━━━⬣`
        }, { quoted: m });
    }

    try {
        let jid = "";

        if (/^\d+@newsletter$/.test(input)) {
            jid = input;
        } else {
            const match = input.match(/whatsapp\.com\/channel\/([A-Za-z0-9_-]+)/);
            if (match) {
                const metadata = await sock.newsletterMetadata("invite", match[1]);
                if (metadata && metadata.id) jid = metadata.id;
            }
        }

        if (!jid) {
            return await sock.sendMessage(from, {
                text: "❌ *Error:* Invalid newsletter JID or channel link."
            }, { quoted: m });
        }

        // 3. Save in settings.js
        const settingsPath = path.join(__dirname, "../settings.js");
        let content = fs.readFileSync(settingsPath, "utf-8");
        content = content.replace(/newsletterJid:\s*["'`].*?["'`]/, `newsletterJid: "${jid}"`);
        fs.writeFileSync(settingsPath, content, "utf-8");

        // 4. Apply immediately (no restart needed)
        settings.newsletterJid = jid;

        await sock.sendMessage(from, {
            text: `╭━━━〔 *NEWSLETTER UPDATED* 〕━━━⬣\n┃ 📢 *New JID:*\n┃ ${jid}\n┃ ✅ *Status:* Applied\n╰━━━━━━━━━━━━━━━━━━━━⬣`
        }, { quoted: m });

    } catch (e) {
        console.error("SetNewsletter Error:", e);
        await sock.sendMessage(from, {
            text: "❌ *Error:* Failed to update the newsletter in settings.js."
        }, { quoted: m });
    }
};
