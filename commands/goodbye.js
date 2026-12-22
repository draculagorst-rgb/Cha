// ======================================================
// GOODBYE COMMAND - Queen Chama V1
// .goodbye on / .goodbye off
// ======================================================

const fs = require('fs');
const path = require('path');

const userSettings = require('../lib/userSettings');


module.exports = async (sock, m, args) => {
    const chatId = m.key.remoteJid;
    const isGroup = chatId.endsWith('@g.us');

    if (!isGroup) {
        return await sock.sendMessage(chatId, {
            text: `❌ This command is only for groups!`
        }, { quoted: m });
    }

    const option = args[0]?.toLowerCase();

    if (!option || (option !== 'on' && option !== 'off')) {
        return await sock.sendMessage(chatId, {
            text:
                `❌ *Usage:* \`.goodbye on\` or \`.goodbye off\`\n\n` +
                `💡 *Example:* \`.goodbye on\``
        }, { quoted: m });
    }

    const db = userSettings.of(sock);
    if (!db.groups) db.groups = {};
    if (!db.groups[chatId]) db.groups[chatId] = {};

    db.groups[chatId].goodbye = (option === 'on');
    userSettings.save();

    await sock.sendMessage(chatId, {
        text: option === 'on'
            ? `✅ *Goodbye enabled!* Members leaving the group will receive a goodbye message.`
            : `❌ *Goodbye disabled!* No more goodbye messages.`
    }, { quoted: m });
};
