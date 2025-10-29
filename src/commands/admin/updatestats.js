import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { updateStatsChannels } from '../../handlers/statsHandler.js';
import { makeSuccess, makeError } from '../../util/embeds.js';
import { readJson } from '../../util/fileDb.js';

export const data = new SlashCommandBuilder()
  .setName('updatestats')
  .setDescription('Aktualisiert die Statistik-Channels manuell.')
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction) {
  try {
    await interaction.deferReply({ ephemeral: true });
    
    // Statistik-Channels aktualisieren
    await updateStatsChannels(interaction.client);
    
    // Zusätzliche Informationen für Administratoren
    const guild = interaction.guild;
    const config = readJson('guildConfig.json', {});
    const guildConfig = config[guild.id] || {};
    const statsConfig = guildConfig.statsChannels || {};
    
    // Mitglieder- und Team-Informationen sammeln
    const totalMembers = guild.memberCount;
    const cachedMembers = guild.members.cache.size;
    const humanMembers = guild.members.cache.filter(m => !m.user.bot).size;
    const botMembers = guild.members.cache.filter(m => m.user.bot).size;
    
    let teamInfo = "Keine Team-Rolle konfiguriert";
    if (statsConfig.teamRoleId) {
      const teamRole = guild.roles.cache.get(statsConfig.teamRoleId);
      const teamCount = guild.members.cache.filter(m => 
        m.roles.cache.has(statsConfig.teamRoleId) && !m.user.bot
      ).size;
      teamInfo = `${teamCount} Mitglieder mit Rolle ${teamRole ? teamRole.name : 'ID: ' + statsConfig.teamRoleId}`;
    }
    
    await interaction.editReply({ 
      embeds: [makeSuccess(
        '✅ Statistik aktualisiert', 
        `Die Statistik-Channels wurden manuell aktualisiert.\n\n**Debug-Informationen:**\n` +
        `- Server-Mitglieder: ${totalMembers} (laut Discord)\n` +
        `- Geladene Mitglieder: ${cachedMembers}\n` +
        `- Menschen: ${humanMembers}\n` +
        `- Bots: ${botMembers}\n` +
        `- Team: ${teamInfo}`
      )]
    });
  } catch (error) {
    console.error('Fehler beim manuellen Aktualisieren der Statistik-Channels:', error);
    await interaction.editReply({ 
      embeds: [makeError(
        '❌ Fehler', 
        'Beim Aktualisieren der Statistik-Channels ist ein Fehler aufgetreten. Bitte überprüfe die Konsole für weitere Details.'
      )]
    });
  }
}