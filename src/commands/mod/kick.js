import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('kick')
  .setDescription('Kickt ein Mitglied.')
  .addUserOption(o => o.setName('mitglied').setDescription('Ziel').setRequired(true))
  .addStringOption(o => o.setName('grund').setDescription('Grund').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers);

export async function execute(interaction) {
  const user = interaction.options.getUser('mitglied', true);
  const reason = interaction.options.getString('grund') ?? 'Kein Grund angegeben';
  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  if (!member) return interaction.reply({ content: '❌ Mitglied nicht gefunden.', ephemeral: true });
  await member.kick(reason).catch(() => interaction.reply({ content: '❌ Kicken fehlgeschlagen.', ephemeral: true }));
  if (!interaction.replied) await interaction.reply({ content: `👢 ${user.tag} gekickt. Grund: ${reason}`, ephemeral: true });
}
