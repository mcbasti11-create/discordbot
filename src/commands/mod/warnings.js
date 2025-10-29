import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { readJson, writeJson } from '../../util/fileDb.js';

export const data = new SlashCommandBuilder()
  .setName('warnings')
  .setDescription('Warnungen anzeigen oder löschen.')
  .addUserOption(o => o.setName('mitglied').setDescription('Ziel').setRequired(true))
  .addBooleanOption(o => o.setName('reset').setDescription('Alle entfernen').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers);

export async function execute(interaction) {
  const user = interaction.options.getUser('mitglied', true);
  const reset = interaction.options.getBoolean('reset') ?? false;

  const warns = readJson('warnings.json', {});
  const g = warns[interaction.guild.id] ?? (warns[interaction.guild.id] = {});
  const list = g[user.id] ?? [];

  if (reset) {
    g[user.id] = [];
    writeJson('warnings.json', warns);
    await interaction.reply({ content: `✅ Warnungen von ${user.tag} zurückgesetzt.`, ephemeral: true });
    return;
  }

  if (list.length === 0) {
    await interaction.reply({ content: `✅ Keine Warnungen für ${user.tag}.`, ephemeral: true });
  } else {
    const formatted = list.map((w, i) => `${i+1}. ${w.reason} (von <@${w.mod}> am ${new Date(w.ts).toLocaleString()})`).join('\n');
    await interaction.reply({ content: `⚠️ Warnungen für ${user.tag}:
${formatted}`, ephemeral: true });
  }
}
