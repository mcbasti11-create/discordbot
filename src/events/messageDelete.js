import { readJson } from '../util/fileDb.js';
import { EmbedBuilder } from 'discord.js';

export default {
  name: 'messageDelete',
  async execute(message) {
    if (!message.guild || message.author?.bot) return;
    const cfg = readJson('guildConfig.json', {});
    const guildCfg = cfg[message.guild.id] ?? {};
    const logChannelId = guildCfg.logChannelId || process.env.LOG_CHANNEL_ID;
    if (!logChannelId) return;
    const log = message.guild.channels.cache.get(logChannelId);
    if (!log) return;

    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle('🗑️ Nachricht gelöscht')
      .addFields(
        { name: 'Autor', value: `${message.author?.tag ?? 'Unbekannt'} (${message.author?.id ?? '?'})` },
        { name: 'Kanal', value: `${message.channel}` },
        {
          name: 'Inhalt',
          value: message.content
            ? `\`\`\`\n${message.content.slice(0, 1000)}\n\`\`\``
            : '*kein Text*'
        }
      )
      .setTimestamp(new Date());

    log.send({ embeds: [embed] }).catch(() => {});
  }
};
