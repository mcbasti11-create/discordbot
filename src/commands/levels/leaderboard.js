import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import { readJson } from '../../util/fileDb.js';

export const data = new SlashCommandBuilder()
  .setName('leaderboard')
  .setDescription('Top 10 im Levelsystem');

export async function execute(interaction) {
  const levels = readJson('levels.json', {});
  const g = levels[interaction.guild.id] ?? {};
  const entries = Object.entries(g);
  if (entries.length === 0) {
    await interaction.reply({ content: 'Noch keine Einträge.', ephemeral: true });
    return;
  }

  // sortieren nach "Level, dann XP"
  entries.sort((a,b) => (b[1].level - a[1].level) || (b[1].xp - a[1].xp));
  const top = entries.slice(0, 10);

  let desc = '';
  for (let i = 0; i < top.length; i++) {
    const [userId, data] = top[i];
    const user = await interaction.client.users.fetch(userId).catch(()=>null);
    desc += `**${i+1}.** ${user?.tag ?? 'Unbekannt'} — Level **${data.level}** (${data.xp} XP)\n`;
  }

  const embed = new EmbedBuilder().setColor(0xF1C40F).setTitle('🏆 Leaderboard').setDescription(desc);
  await interaction.reply({ embeds: [embed], ephemeral: false });
}
