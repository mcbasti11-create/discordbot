import dotenv from 'dotenv';
// Lädt .env eine Ebene über /src/
import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// 🔧 ESM-kompatibles __dirname
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../.env') });


const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ],
  partials: [Partials.Message, Partials.Channel, Partials.GuildMember, Partials.User]
});

client.commands = new Collection();

// ✅ Richtiger Pfad – kein src/src-Problem mehr
const commandsPath = path.join(__dirname, 'commands');

function loadCommands(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      loadCommands(full);
    } else if (ent.isFile() && ent.name.endsWith('.js')) {
      import(full).then(mod => {
        if (mod.data?.name && typeof mod.execute === 'function') {
          client.commands.set(mod.data.name, mod);
        }
      }).catch(err => console.error(`Fehler beim Laden von ${ent.name}:`, err));
    }
  }
}

loadCommands(commandsPath);

// Events laden
import readyEvent from './events/ready.js';
import interactionCreateEvent from './events/interactionCreate.js';
import messageCreateEvent from './events/messageCreate.js';
import guildMemberAddEvent from './events/guildMemberAdd.js';
import guildMemberRemoveEvent from './events/guildMemberRemove.js';
import guildMemberUpdateEvent from './events/guildMemberUpdate.js';
import messageDeleteEvent from './events/messageDelete.js';
import messageUpdateEvent from './events/messageUpdate.js';

client.once('ready', (...args) => readyEvent.execute(...args, client));
client.on('interactionCreate', (...args) => interactionCreateEvent.execute(...args, client));
client.on('messageCreate', (...args) => messageCreateEvent.execute(...args, client));
client.on('guildMemberAdd', (...args) => guildMemberAddEvent.execute(...args, client));
client.on('guildMemberRemove', (...args) => guildMemberRemoveEvent.execute(...args, client));
client.on('guildMemberUpdate', (...args) => guildMemberUpdateEvent.execute(...args, client));
client.on('messageDelete', (...args) => messageDeleteEvent.execute(...args, client));
client.on('messageUpdate', (...args) => messageUpdateEvent.execute(...args, client));

client.login(process.env.DISCORD_TOKEN);
