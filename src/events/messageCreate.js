import { readJson, writeJson } from '../util/fileDb.js';

const COOLDOWN_MS = 45_000; // XP nur alle 45 Sekunden pro Nutzer
function xpForLevel(level) {
  return 5 * (level ** 2) + 50 * level + 100; // leicht progressiv
}

export default {
  name: 'messageCreate',
  async execute(message, client) {
    if (!message.guild || message.author.bot) return;

    // Lade Level-Daten
    const levels = readJson('levels.json', {});
    const g = levels[message.guild.id] ?? (levels[message.guild.id] = {});
    const u = g[message.author.id] ?? (g[message.author.id] = { xp: 0, level: 0, last: 0 });

    const now = Date.now();
    if (now - (u.last ?? 0) < COOLDOWN_MS) return;
    u.last = now;

    // XP vergeben
    const gain = Math.floor(Math.random() * 6) + 10; // 10-15 XP
    u.xp += gain;

    // Level up?
    let leveled = false;
    while (u.xp >= xpForLevel(u.level)) {
      u.xp -= xpForLevel(u.level);
      u.level++;
      leveled = true;
    }

    writeJson('levels.json', levels);

    // Levelemeldung in konfiguriertem Channel (optional)
    if (leveled) {
      const cfg = readJson('guildConfig.json', {});
      const guildCfg = cfg[message.guild.id] ?? {};
      const chId = guildCfg.levelUpChannelId || process.env.LEVELUP_CHANNEL_ID;
      const ch = chId ? message.guild.channels.cache.get(chId) : null;
      const text = `🎉 ${message.author} ist auf **Level ${u.level}** aufgestiegen!`;
      if (ch) ch.send(text).catch(()=>{});
      else message.channel.send(text).catch(()=>{});
    }
  }
}
