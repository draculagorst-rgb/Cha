const axios = require("axios");
const { downloadContentFromMessage, jidNormalizedUser } = require("@whiskeysockets/baileys");
const userSettings = require("../lib/userSettings");

// .newpp <lien>  ou  réponds à une image avec .newpp  ou envoie une image avec la légende .newpp
// Change la photo de profil du numéro qui exécute la commande.
module.exports = async (sock, m, args) => {
    const from = m.key.remoteJid;
    const prefix = userSettings.prefixOf(sock);

    const quoted = m.message?.extendedTextMessage?.contextInfo?.quotedMessage;
    const imageMsg = m.message?.imageMessage || quoted?.imageMessage;
    const link = (args[0] || "").trim();

    if (!imageMsg && !/^https?:\/\//i.test(link)) {
        return await sock.sendMessage(from, {
            text: `╭━━━〔 *INVALID USAGE* 〕━━━⬣
┃ ❌ *No image found!*
┃
┃ 📌 \`${prefix}newpp <image link>\`
┃ 📌 Reply to an image with \`${prefix}newpp\`
╰━━━━━━━━━━━━━━━━━━━━⬣`
        }, { quoted: m });
    }

    try {
        await sock.sendMessage(from, { react: { text: "⏳", key: m.key } });

        let buffer;
        if (imageMsg) {
            const stream = await downloadContentFromMessage(imageMsg, "image");
            const chunks = [];
            for await (const chunk of stream) chunks.push(chunk);
            buffer = Buffer.concat(chunks);
        } else {
            const res = await axios.get(link, {
                responseType: "arraybuffer",
                timeout: 20000,
                maxContentLength: 10 * 1024 * 1024
            });
            buffer = Buffer.from(res.data);
        }

        await sock.updateProfilePicture(jidNormalizedUser(sock.user.id), buffer);

        await sock.sendMessage(from, { react: { text: "✅", key: m.key } });
        await sock.sendMessage(from, {
            text: "✅ *Profile picture updated!*"
        }, { quoted: m });
    } catch (e) {
        await sock.sendMessage(from, { react: { text: "❌", key: m.key } });
        await sock.sendMessage(from, {
            text: "❌ *Failed to update the profile picture.* Check that the link is a direct image link (jpg/png)."
        }, { quoted: m });
    }
};
