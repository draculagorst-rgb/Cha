const userSettings = require("../lib/userSettings");

module.exports = async (sock, m, args) => {
    const from = m.key.remoteJid;
    const prefix = userSettings.prefixOf(sock);

    if (!args[0]) {
        return await sock.sendMessage(from, {
            text: `╭━━━〔 *INVALID USAGE* 〕━━━⬣
┃ ❌ *Missing new prefix!*
┃
┃ 📌 *Usage:* \`${prefix}setprefix [new_prefix]\`
┃ 💡 *Example:* \`${prefix}setprefix !\`
╰━━━━━━━━━━━━━━━━━━━━⬣`
        }, { quoted: m });
    }

    // Préfixe propre à CE numéro (pas de redémarrage nécessaire)
    userSettings.of(sock).prefix = args[0];
    userSettings.save();

    await sock.sendMessage(from, {
        text: `╭━━━〔 *PREFIX UPDATED* 〕━━━⬣
┃ ✅ *New Prefix:* \`${args[0]}\`
┃ 📱 *Applies to:* this number only
╰━━━━━━━━━━━━━━━━━━━━⬣`
    }, { quoted: m });
};
