import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('say')
  .setDescription('Lässt den Bot eine Nachricht senden.')
  .addStringOption(o => o.setName('text').setDescription('Nachricht').setRequired(true))
  .addChannelOption(o => o.setName('kanal').setDescription('Zielkanal (optional)').setRequired(false))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction) {
  const text = interaction.options.getString('text', true);
  const channel = interaction.options.getChannel('kanal') || interaction.channel;
  await channel.send(text);
  await interaction.reply({ content: '✅ Gesendet.', ephemeral: true });
}
