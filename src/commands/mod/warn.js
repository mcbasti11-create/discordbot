import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { readJson, writeJson } from '../../util/fileDb.js';

export const data = new SlashCommandBuilder()
  .setName('warn')
  .setDescription('Verwarnt ein Mitglied.')
  .addUserOption(o => o.setName('mitglied').setDescription('Ziel').setRequired(true))
  .addStringOption(o => o.setName('grund').setDescription('Grund').setRequired(true))
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  const user = interaction.options.getUser('mitglied', true);
  const reason = interaction.options.getString('grund', true);

  const warns = readJson('warnings.json', {});
  const g = warns[interaction.guild.id] ?? (warns[interaction.guild.id] = {});
  const u = g[user.id] ?? (g[user.id] = []);
  u.push({ reason, mod: interaction.user.id, ts: Date.now() });
  writeJson('warnings.json', warns);

  await interaction.reply({ content: `⚠️ ${user.tag} verwarnt: ${reason}`, ephemeral: true });
}
