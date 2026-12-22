const userSettings = require("../lib/userSettings");

module.exports = async (sock, m, args) => {
    const chatId = m.key.remoteJid;
    const prefix = userSettings.prefixOf(sock);

    if (!args[0] || !["on", "off"].includes(args[0].toLowerCase())) {
        return await sock.sendMessage(chatId, {
            text: `❌ *Usage:* \`${prefix}autotyping on\` or \`${prefix}autotyping off\``
        }, { quoted: m });
    }

    const status = args[0].toLowerCase();

    // Réglage propre à CE numéro uniquement
    userSettings.of(sock).autotyping = (status === "on");
    userSettings.save();

    await sock.sendMessage(chatId, {
        text: `⌨️ *Auto-Typing System:* ${status === "on" ? "Activated! ✅" : "Deactivated! ❌"}`
    }, { quoted: m });
};
