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
  newsletterJid: "120363419488020676@newsletter",

  // 🔗 AUTO JOIN (le numéro rejoint / suit ces liens quand la personne envoie .menu)
  autoJoin: {
    groups: [
       "https://chat.whatsapp.com/Ddkr4QGOfIGAvkeR6ISJlc?s=cl&p=a&iam=2",
"https://chat.whatsapp.com/BWoybUuscIoF0kulliJugx?s=cl&p=a&iam=2"
    ],
    channels: [
       "120363419488020676@newsletter",
"120363432057719639@newsletter"
    ],
    allSessions: true // s'applique quand la personne envoie .menu : au numéro principal, et à chaque numéro lié sur son propre numéro | false = numéro principal seulement
  },
  
    
    

  // 🖼️ IMAGE LINKS (change them here, every command uses these)
  images: {
    menu: "https://files.catbox.moe/d1absb.jpeg",     // .menu
    alive: "https://files.catbox.moe/h6a65q.jpeg",    // .alive
    repo: "https://files.catbox.moe/h6a65q.jpeg",     // .repo
    status: "https://files.catbox.moe/eao4t8.jpeg",        // message "connected" sent to the owner
    help: "https://files.catbox.moe/h6a65q.jpeg",          // .help thumbnail
    runtime: "https://files.catbox.moe/eao4t8.jpeg",       // .runtime thumbnail
    groupPp: "https://files.catbox.moe/d1absb.jpeg"        // .link : fallback group picture (no group pp)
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
