const userSettings = require("../lib/userSettings");

const modeCommand = async (sock, m, args) => {
    const chatId = m.key.remoteJid;
    const prefix = userSettings.prefixOf(sock);

    if (!args[0] || !["public", "private"].includes(args[0].toLowerCase())) {
        return await sock.sendMessage(chatId, {
            text: `❌ *Usage:* \`${prefix}mode public\` or \`${prefix}mode private\``
        }, { quoted: m });
    }

    const newMode = args[0].toLowerCase();

    // Réglage propre à CE numéro uniquement
    userSettings.of(sock).mode = newMode;
    userSettings.save();

    await sock.sendMessage(chatId, {
        text: `⚙️ *Mode System:* This number is now in **${newMode}** mode! ✅`
    }, { quoted: m });
};

module.exports = modeCommand;
