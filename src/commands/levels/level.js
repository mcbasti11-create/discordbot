import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { readJson } from '../../util/fileDb.js';

function xpForLevel(level) {
  return 5 * (level ** 2) + 50 * level + 100;
}

export const data = new SlashCommandBuilder()
  .setName('level')
  .setDescription('Zeigt dein oder das Level eines anderen Mitglieds.')
  .addUserOption(o => o.setName('mitglied').setDescription('Optional: Anderes Mitglied').setRequired(false));

export async function execute(interaction) {
  const target = interaction.options.getUser('mitglied') || interaction.user;
  const levels = readJson('levels.json', {});
  const g = levels[interaction.guild.id] ?? {};
  const u = g[target.id] ?? { xp: 0, level: 0 };

  const xpNext = xpForLevel(u.level);
  const embed = new EmbedBuilder()
    .setColor(0x00ff00)
    .setTitle(`📊 Level von ${target.username}`)
    .addFields(
      { name: '🏆 Level', value: String(u.level), inline: true },
      { name: '⭐ Aktuelle XP', value: `${u.xp}/${xpNext}`, inline: true },
      { name: '📈 XP bis nächstes Level', value: String(Math.max(0, xpNext - (u.xp ?? 0))), inline: true }
    )
    .setThumbnail(target.displayAvatarURL({ size: 256 }))
    .setFooter({ text: `ID: ${target.id}` });

  await interaction.reply({ embeds: [embed], ephemeral: false });
}
