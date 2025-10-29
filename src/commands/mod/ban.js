import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('ban')
  .setDescription('Bannt ein Mitglied.')
  .addUserOption(o => o.setName('mitglied').setDescription('Ziel').setRequired(true))
  .addStringOption(o => o.setName('grund').setDescription('Grund').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers);

export async function execute(interaction) {
  const user = interaction.options.getUser('mitglied', true);
  const reason = interaction.options.getString('grund') ?? 'Kein Grund angegeben';
  await interaction.guild.members.ban(user.id, { reason }).catch(() => interaction.reply({ content: '❌ Bannen fehlgeschlagen.', ephemeral: true }));
  if (!interaction.replied) await interaction.reply({ content: `🔨 ${user.tag} gebannt. Grund: ${reason}`, ephemeral: true });
}
