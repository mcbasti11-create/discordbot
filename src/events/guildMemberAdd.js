import { readJson } from '../util/fileDb.js';
import { updateStatsChannels } from '../handlers/statsHandler.js';

export default {
  name: 'guildMemberAdd',
  async execute(member, client) {
    const cfg = readJson('guildConfig.json', {});
    const guildCfg = cfg[member.guild.id] ?? {};
    const roleId = guildCfg.autoroleId || process.env.AUTOROLE_ID;
    if (roleId) {
      const role = member.guild.roles.cache.get(roleId);
      if (role) {
        member.roles.add(role).catch(() => {});
      }
    }

    const logChannelId = guildCfg.logChannelId || process.env.LOG_CHANNEL_ID;
    if (logChannelId) {
      member.guild.channels.cache.get(logChannelId)?.send(`👋 Willkommen ${member}!`).catch(()=>{});
    }
    
    // Statistik-Channels aktualisieren
    if (client) {
      updateStatsChannels(client).catch(err => {
        console.error('Fehler beim Aktualisieren der Statistik-Channels nach Join:', err);
      });
    }
  }
}
