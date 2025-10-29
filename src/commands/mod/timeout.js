import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('timeout')
  .setDescription('Timeout für ein Mitglied.')
  .addUserOption(o => o.setName('mitglied').setDescription('Ziel').setRequired(true))
  .addIntegerOption(o => o.setName('minuten').setDescription('Dauer in Minuten').setMinValue(1).setMaxValue(10080).setRequired(true))
  .addStringOption(o => o.setName('grund').setDescription('Grund').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  const user = interaction.options.getUser('mitglied', true);
  const minutes = interaction.options.getInteger('minuten', true);
  const reason = interaction.options.getString('grund') ?? 'Kein Grund angegeben';
  const member = await interaction.guild.members.fetch(user.id).catch(() => null);
  if (!member) return interaction.reply({ content: '❌ Mitglied nicht gefunden.', ephemeral: true });
  const ms = minutes * 60_000;
  await member.timeout(ms, reason).catch(() => interaction.reply({ content: '❌ Timeout fehlgeschlagen.', ephemeral: true }));
  if (!interaction.replied) await interaction.reply({ content: `⏱️ ${user.tag} für ${minutes} Minuten getimeoutet.`, ephemeral: true });
}
