const sessionManager = require("../lib/sessionManager");

module.exports = async (sock, m, args) => {
    const from = m.key.remoteJid;
    const settings = require("../settings");
    const number = args.join("").replace(/\D/g, "");

    if (!number) {
        return await sock.sendMessage(from, {
            text: `╭━━━〔 *INVALID USAGE* 〕━━━⬣\n┃ ❌ *Missing number!*\n┃\n┃ 📌 *Usage:* \`${require("../lib/userSettings").prefixOf(sock)}pair [number with country code]\`\n┃ 📝 *Example:* \`${require("../lib/userSettings").prefixOf(sock)}pair 50937123456\`\n╰━━━━━━━━━━━━━━━━━━━━⬣`
        }, { quoted: m });
    }

    try {
        let code = await sessionManager.createPairing(number);
        code = code.match(/.{1,4}/g)?.join("-") || code;

        await sock.sendMessage(from, {
            text: `╭━━━〔 *Queen Chama V1 PAIRING* 〕━━━⬣\n┃ 🔑 *Code:* \`${code}\`\n┃ 📱 *Number:* ${number}\n┃\n┃ 1. WhatsApp > Linked devices\n┃ 2. Link a device\n┃ 3. Link with phone number instead\n┃ 4. Enter the code above\n┃\n┃ ⏳ Valid for 3 minutes\n╰━━━━━━━━━━━━━━━━━━━━⬣`
        }, { quoted: m });

    } catch (e) {
        await sock.sendMessage(from, { text: `❌ *Error:* ${e.message}` }, { quoted: m });
    }
};
