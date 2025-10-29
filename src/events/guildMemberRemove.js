import { readJson } from '../util/fileDb.js';
import { updateStatsChannels } from '../handlers/statsHandler.js';

export default {
  name: 'guildMemberRemove',
  async execute(member, client) {
    const cfg = readJson('guildConfig.json', {});
    const guildCfg = cfg[member.guild.id] ?? {};
    
    // Log-Channel
    const logChannelId = guildCfg.logChannelId || process.env.LOG_CHANNEL_ID;
    if (logChannelId) {
      member.guild.channels.cache.get(logChannelId)?.send({
        embeds: [{
          title: '👋 Mitglied hat verlassen',
          description: `${member.user.tag} hat den Server verlassen.`,
          color: 0xED4245,
          timestamp: new Date().toISOString(),
          footer: { text: `ID: ${member.id}` }
        }]
      }).catch(()=>{});
    }
    
    // Statistik-Channels aktualisieren
    if (client) {
      updateStatsChannels(client).catch(err => {
        console.error('Fehler beim Aktualisieren der Statistik-Channels nach Leave:', err);
      });
    }
  }
}