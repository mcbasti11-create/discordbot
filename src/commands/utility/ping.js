import { SlashCommandBuilder } from 'discord.js';

export const data = new SlashCommandBuilder()
  .setName('ping')
  .setDescription('Zeigt die Latenz des Bots.');

export async function execute(interaction) {
  const sent = await interaction.reply({ content: 'Pinge…', fetchReply: true });
  const diff = sent.createdTimestamp - interaction.createdTimestamp;
  await interaction.editReply(`🏓 Pong! Roundtrip: **${diff}ms** | Websocket: **${Math.round(interaction.client.ws.ping)}ms**`);
}
