import 'dotenv/config';
import { REST, Routes } from 'discord.js';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const commands = [];
const commandsPath = path.join(process.cwd(), 'src', 'commands');

async function load(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      await load(full);
    } else if (ent.isFile() && ent.name.endsWith('.js')) {
      const mod = await import(pathToFileURL(full).href);
      const cmd = mod.default ? mod.default : mod;
      if (cmd?.data) commands.push(cmd.data.toJSON());
    }
  }
}

await load(commandsPath);

const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

try {
  const { CLIENT_ID, GUILD_ID } = process.env;
  if (!CLIENT_ID) throw new Error('CLIENT_ID fehlt in .env');

  if (GUILD_ID) {
    console.log('Registriere GUILD (schnell)…');
    const data = await rest.put(Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID), { body: commands });
    console.log(`✅ ${data.length} Guild-Commands registriert.`);
  } else {
    console.log('Registriere GLOBAL (kann dauern)…');
    const data = await rest.put(Routes.applicationCommands(CLIENT_ID), { body: commands });
    console.log(`✅ ${data.length} globale Commands registriert.`);
  }
} catch (error) {
  console.error(error);
  process.exit(1);
}
