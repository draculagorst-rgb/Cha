const userSettings = require("../lib/userSettings");

const onOff = (v) => (v ? "ON ✅" : "OFF ❌");

module.exports = async (sock, m) => {
    const from = m.key.remoteJid;
    const cfg = userSettings.of(sock);

    const text = `╭━━━〔 *MY SETTINGS* 〕━━━⬣
┃ 📱 *Number:* ${sock.sessionId === "main" || !sock.sessionId ? "main" : sock.sessionId}
┃ 🔣 *Prefix:* \`${cfg.prefix}\`
┃ ⚙️ *Mode:* ${cfg.mode}
┃ 📖 *Auto-Read:* ${onOff(cfg.autoread)}
┃ 🛡️ *Auto-React:* ${onOff(cfg.autoreact)}
┃ ⌨️ *Auto-Typing:* ${onOff(cfg.autotyping)}
┃ 🔗 *AntiLink groups:* ${(cfg.antilink || []).length}
╰━━━━━━━━━━━━━━━━━━━━⬣
_These settings belong to this number only._`;

    await sock.sendMessage(from, { text }, { quoted: m });
};
