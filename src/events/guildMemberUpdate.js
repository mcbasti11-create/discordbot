import { readJson } from '../util/fileDb.js';
import { updateStatsChannels } from '../handlers/statsHandler.js';

export default {
  name: 'guildMemberUpdate',
  async execute(oldMember, newMember, client) {
    // Konfiguration laden
    const cfg = readJson('guildConfig.json', {});
    const guildId = newMember.guild.id;
    
    // Prüfen, ob Stats-Channels für diese Guild konfiguriert sind
    if (!cfg[guildId] || !cfg[guildId].statsChannels) return;
    
    const { teamRoleId } = cfg[guildId].statsChannels;
    
    // Wenn keine Team-Rolle konfiguriert ist, nichts tun
    if (!teamRoleId) return;
    
    // Prüfen, ob sich die Team-Rolle geändert hat
    const hadTeamRole = oldMember.roles.cache.has(teamRoleId);
    const hasTeamRole = newMember.roles.cache.has(teamRoleId);
    
    // Nur aktualisieren, wenn sich der Team-Status geändert hat
    if (hadTeamRole !== hasTeamRole) {
      console.log(`Team-Status von ${newMember.user.tag} hat sich geändert: ${hadTeamRole ? 'hatte' : 'hatte nicht'} -> ${hasTeamRole ? 'hat jetzt' : 'hat jetzt nicht'} die Team-Rolle`);
      
      // Statistik-Channels aktualisieren
      if (client) {
        updateStatsChannels(client).catch(err => {
          console.error('Fehler beim Aktualisieren der Statistik-Channels nach Rollen-Update:', err);
        });
      }
    }
  }
}