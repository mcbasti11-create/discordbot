import { readJson } from '../util/fileDb.js';
import { EmbedBuilder } from 'discord.js';

export default {
  name: 'messageUpdate',
  async execute(oldMsg, newMsg) {
    if (!newMsg?.guild || newMsg.author?.bot) return;
    if (oldMsg?.content === newMsg?.content) return;

    const cfg = readJson('guildConfig.json', {});
    const guildCfg = cfg[newMsg.guild.id] ?? {};
    const logChannelId = guildCfg.logChannelId || process.env.LOG_CHANNEL_ID;
    if (!logChannelId) return;
    const log = newMsg.guild.channels.cache.get(logChannelId);
    if (!log) return;

    const embed = new EmbedBuilder()
      .setColor(0xFEE75C)
      .setTitle('✏️ Nachricht bearbeitet')
      .addFields(
        { name: 'Autor', value: `${newMsg.author?.tag ?? 'Unbekannt'} (${newMsg.author?.id ?? '?'})` },
        { name: 'Kanal', value: `${newMsg.channel}` },
        {
          name: 'Vorher',
          value: oldMsg?.content
            ? `\`\`\`\n${oldMsg.content.slice(0, 1000)}\n\`\`\``
            : '*kein Text*'
        },
        {
          name: 'Nachher',
          value: newMsg?.content
            ? `\`\`\`\n${newMsg.content.slice(0, 1000)}\n\`\`\``
            : '*kein Text*'
        }
      )
      .setTimestamp(new Date());

    log.send({ embeds: [embed] }).catch(() => {});
  }
};
