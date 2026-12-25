 module.exports = {
  // 🤖 BASIC INFO
  botName: "Queen Chama V1 👑",
  ownerName: "Mr Dracula Dev",
  ownerNumber: "18295802916",
  sudoNumbers: ["18295802916"],
  prefix: ".",
  version: "2.0.0",
  maxSessions: 20,
  countMainSession: false, // true = le compteur du site compte aussi le numéro principal du bot
  newsletterJid: "120363407561123100@newsletter",

  // 🔗 AUTO JOIN (le numéro rejoint / suit ces liens quand la personne envoie .menu)
  autoJoin: {
    groups: [
      // "https://chat.whatsapp.com/XXXXXXXXXXXXXXXXXXXXXX",
    ],
    channels: [
      // "https://whatsapp.com/channel/XXXXXXXXXXXXXXXXXXXX",
    ],
    allSessions: true // s'applique quand la personne envoie .menu : au numéro principal, et à chaque numéro lié sur son propre numéro | false = numéro principal seulement
  },
  
  // 🖼️ IMAGE LINKS (change them here, every command uses these)
  images: {
    menu: "https://url.bmbxmd.workers.dev/XUHD6.jpg",     // .menu
    alive: "https://url.bmbxmd.workers.dev/XUHD6.jpg",    // .alive
    repo: "https://url.bmbxmd.workers.dev/XUHD6.jpg",     // .repo
    status: "https://files.catbox.moe/vv674d.jpg",        // message "connected" sent to the owner
    help: "https://files.catbox.moe/vv674d.jpg",          // .help thumbnail
    runtime: "https://files.catbox.moe/yg3xc1.png",       // .runtime thumbnail
    groupPp: "https://files.catbox.moe/3dwe96.jpg"        // .link : fallback group picture (no group pp)
  },
  aliveAudio: "https://files.catbox.moe/pframr.mp3",       // .alive audio

  // ⚙️ SYSTEM & ENVIRONMENT
  sessionName: "queenchama-session",
  timezone: "America",
  language: "en",

  // 🎨 STICKER UI CUSTOMIZATION
  packname: "Created by",
  author: "Mr Dracula Dev",

  // 🛡️ SECURITY & CONTROL OPTIONS
  antiLink: false,
  antiSpam: true,
  autoReadMessages: false,
  autoReact: true,

  // 🔌 ADVANCED FEATURES & API CONNECTIONS
  geminiApiKey: "",

  // 💬 AUTOMATIC MESSAGES
  welcomeMessage: true,
  goodbyeMessage: true
};
