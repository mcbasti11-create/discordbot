import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('purge')
  .setDescription('Löscht mehrere Nachrichten.')
  .addIntegerOption(o => o.setName('anzahl').setDescription('1-100').setMinValue(1).setMaxValue(100).setRequired(true))
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages);

export async function execute(interaction) {
  const count = interaction.options.getInteger('anzahl', true);
  const deleted = await interaction.channel.bulkDelete(count, true).catch(() => null);
  if (!deleted) return interaction.reply({ content: '❌ Konnte nicht löschen (Nachrichten evtl. zu alt?).', ephemeral: true });
  await interaction.reply({ content: `🧹 Gelöscht: **${deleted.size}**`, ephemeral: true });
}
