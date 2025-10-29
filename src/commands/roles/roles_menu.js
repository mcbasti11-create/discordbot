import { SlashCommandBuilder, PermissionFlagsBits, StringSelectMenuBuilder, ActionRowBuilder, EmbedBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('roles')
  .setDescription('Rollen-Menü erstellen.')
  .addSubcommand(sc =>
    sc.setName('setup')
      .setDescription('Select-Menü zum Selbst-Assignen posten.')
      // 🔽 Pflicht-Option zuerst!
      .addRoleOption(o => o.setName('rolle1').setDescription('Rolle 1').setRequired(true))
      // 🔽 danach die optionalen
      .addStringOption(o => o.setName('titel').setDescription('Titel').setRequired(false))
      .addRoleOption(o => o.setName('rolle2').setDescription('Rolle 2').setRequired(false))
      .addRoleOption(o => o.setName('rolle3').setDescription('Rolle 3').setRequired(false))
      .addRoleOption(o => o.setName('rolle4').setDescription('Rolle 4').setRequired(false))
      .addRoleOption(o => o.setName('rolle5').setDescription('Rolle 5').setRequired(false))
  )
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles);


export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  if (sub !== 'setup') return;

  const title = interaction.options.getString('titel') || 'Wähle deine Rollen:';
  const roles = [];
  for (let i = 1; i <= 5; i++) {
    const r = interaction.options.getRole(`rolle${i}`);
    if (r) roles.push(r);
  }
  const options = roles.map(r => ({ label: r.name, value: r.id }));
  const menu = new StringSelectMenuBuilder().setCustomId('roles_select').setPlaceholder('Rollen auswählen').setMinValues(0).setMaxValues(options.length || 1).addOptions(options);
  const row = new ActionRowBuilder().addComponents(menu);
  const embed = new EmbedBuilder().setColor(0x57F287).setTitle(title);

  await interaction.channel.send({ embeds: [embed], components: [row] });
  await interaction.reply({ content: '✅ Rollen-Menü erstellt.', ephemeral: true });
}

// Runtime-Handler (wird in interactionCreate importiert)
export async function handleRolesSelect(interaction) {
  if (!interaction.isStringSelectMenu() || interaction.customId !== 'roles_select') return;
  const selected = interaction.values;
  const all = interaction.component.options.map(o => o.value);
  const member = await interaction.guild.members.fetch(interaction.user.id);
  // Entfernen nicht ausgewählter, hinzufügen ausgewählter
  for (const id of all) {
    if (selected.includes(id)) await member.roles.add(id).catch(()=>{});
    else await member.roles.remove(id).catch(()=>{});
  }
  await interaction.reply({ content: '✅ Rollen aktualisiert.', ephemeral: true });
}
