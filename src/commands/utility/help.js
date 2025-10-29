import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('help')
  .setDescription('Zeigt eine Liste aller Kommandos.');

export async function execute(interaction, client) {
  const fields = [];
  for (const [name, cmd] of client.commands) {
    if (cmd?.data?.description) fields.push({ name: '/' + name, value: cmd.data.description });
  }
  const embed = new EmbedBuilder().setColor(0x5865F2).setTitle('Hilfe').addFields(fields).setTimestamp(new Date());
  await interaction.reply({ embeds: [embed], ephemeral: true });
}
