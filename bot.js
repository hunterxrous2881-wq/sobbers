const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require("discord.js");
require("dotenv").config();

function generateKey() {
  const chars = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let key = "";
  for (let i = 0; i < 8; i++) {
    key += chars[Math.floor(Math.random() * chars.length)];
  }
  return key;
}

const commands = [
  new SlashCommandBuilder()
    .setName("gen")
    .setDescription("Generate a random key")
    .toJSON(),
];

async function registerCommands(token, clientId) {
  const rest = new REST({ version: "10" }).setToken(token);
  try {
    await rest.put(Routes.applicationCommands(clientId), { body: commands });
    console.log("[main] Slash commands registered");
  } catch (err) {
    console.error("[main] Failed to register commands:", err.message);
  }
}

function collectTokens() {
  const seen = new Set();
  const tokens = [];
  const keys = [
    "DISCORD_BOT_TOKEN",
    ...Array.from({ length: 37 }, (_, i) => `DISCORD_BOT_TOKEN_${i + 1}`),
  ];
  for (const key of keys) {
    const val = process.env[key];
    if (val && !seen.has(val)) {
      seen.add(val);
      tokens.push(val);
    }
  }
  return tokens;
}

function shouldReact(message) {
  return message.mentions.everyone || message.content.trim() === "!x";
}

function startMainBot(token) {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once("clientReady", async (ready) => {
    console.log(`[main] Logged in as ${ready.user.tag}`);
    await registerCommands(token, ready.user.id);
  });

  client.on("interactionCreate", async (interaction) => {
    if (!interaction.isChatInputCommand()) return;
    if (interaction.commandName === "gen") {
      const key = generateKey();
      await interaction.reply({ content: `\`\`\`\n${key}\n\`\`\`` });
    }
  });

  client.on("messageCreate", async (message) => {
    if (message.author.bot) return;
    if (shouldReact(message)) {
      try { await message.react("😭"); } catch {}
    }
  });

  client.login(token).catch((err) => console.error("[main] Login failed:", err.message));
}

function startSobBot(token, index) {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.MessageContent,
    ],
  });

  client.once("clientReady", (ready) => {
    console.log(`[bot-${index}] Logged in as ${ready.user.tag}`);
  });

  client.on("messageCreate", async (message) => {
    if (message.author.bot) return;
    if (shouldReact(message)) {
      try { await message.react("😭"); } catch {}
    }
  });

  client.login(token).catch((err) =>
    console.warn(`[bot-${index}] Login failed (invalid token?): ${err.message}`)
  );
}

// ── Start everything ──────────────────────────────────────────────────────────
const mainToken = process.env["DISCORD_TOKEN"];
if (!mainToken) {
  console.error("DISCORD_TOKEN is required");
  process.exit(1);
}

startMainBot(mainToken);

const sobTokens = collectTokens().filter((t) => t !== mainToken);
console.log(`Starting ${sobTokens.length} sob bots...`);
sobTokens.forEach((token, i) => {
  setTimeout(() => startSobBot(token, i + 1), i * 300);
});
