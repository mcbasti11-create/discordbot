import { readJson, writeJson } from '../util/fileDb.js';

// Dateiname für die Konfiguration
const CONFIG_FILE = 'guildConfig.json';

// Standardintervall für Updates (5 Minuten)
const UPDATE_INTERVAL = 5 * 60 * 1000;

/**
 * Aktualisiert die Statistik-Channels mit den aktuellen Mitgliederzahlen
 * @param {Client} client Discord.js Client
 */
export async function updateStatsChannels(client) {
  try {
    // Konfiguration laden
    const config = readJson(CONFIG_FILE, {});
    
    // Alle Guilds durchgehen
    for (const guild of client.guilds.cache.values()) {
      const guildId = guild.id;
      
      // Prüfen, ob Guild-Konfiguration existiert
      if (!config[guildId] || !config[guildId].statsChannels) continue;
      
      const { membersChannelId, teamChannelId, teamRoleId } = config[guildId].statsChannels;
      
      // Wenn keine Channels konfiguriert sind, nichts tun
      if (!membersChannelId && !teamChannelId) continue;
      
      // Stelle sicher, dass alle Mitglieder geladen sind
      try {
        // Erzwinge ein vollständiges Laden aller Mitglieder
        await guild.members.fetch({ force: true });
        console.log(`Mitglieder für Guild ${guild.name} geladen: ${guild.members.cache.size} (von ${guild.memberCount})`);
      } catch (error) {
        console.error(`Fehler beim Laden der Mitglieder für Guild ${guild.name}:`, error);
      }
      
      // Mitglieder-Channel aktualisieren
      if (membersChannelId) {
        try {
          const membersChannel = await guild.channels.fetch(membersChannelId);
          if (membersChannel) {
            // Anzahl der Mitglieder (ohne Bots)
            const memberCount = guild.members.cache.filter(member => !member.user.bot).size;
            console.log(`Mitglieder-Zählung für ${guild.name}: ${memberCount} (Gesamt ohne Bots)`);
            
            // Alternativ die direkte Zählung vom Server verwenden
            const totalMembers = guild.memberCount;
            const approximateBotCount = guild.members.cache.filter(member => member.user.bot).size;
            const estimatedHumanCount = totalMembers - approximateBotCount;
            console.log(`Alternative Zählung: ${estimatedHumanCount} (Geschätzt: ${totalMembers} gesamt - ${approximateBotCount} Bots)`);
            
            // Channel-Namen aktualisieren
            const newName = `👥 Members: ${memberCount}`;
            
            // Nur aktualisieren, wenn sich der Name geändert hat
            if (membersChannel.name !== newName) {
              await membersChannel.setName(newName);
              console.log(`Mitglieder-Statistik aktualisiert: ${newName}`);
            }
          }
        } catch (error) {
          console.error('Fehler beim Aktualisieren des Mitglieder-Channels:', error);
        }
      }
      
      // Team-Channel aktualisieren
      if (teamChannelId && teamRoleId) {
        try {
          const teamChannel = await guild.channels.fetch(teamChannelId);
          if (teamChannel) {
            // Anzahl der Teammitglieder (Mitglieder mit der Team-Rolle)
            const teamCount = guild.members.cache.filter(member => 
              member.roles.cache.has(teamRoleId) && !member.user.bot
            ).size;
            console.log(`Team-Zählung für ${guild.name}: ${teamCount} (Mitglieder mit Rolle ${teamRoleId})`);
            
            // Debug: Alle Mitglieder mit der Team-Rolle auflisten
            const teamMembers = guild.members.cache.filter(member => 
              member.roles.cache.has(teamRoleId) && !member.user.bot
            );
            console.log(`Team-Mitglieder: ${teamMembers.map(m => m.user.tag).join(', ') || 'Keine'}`);
            
            // Debug: Überprüfen, ob die Rolle existiert
            const teamRole = guild.roles.cache.get(teamRoleId);
            console.log(`Team-Rolle: ${teamRole ? teamRole.name : 'Nicht gefunden'} (ID: ${teamRoleId})`);
            
            // Channel-Namen aktualisieren
            const newName = `🛡️ Team: ${teamCount}`;
            
            // Nur aktualisieren, wenn sich der Name geändert hat
            if (teamChannel.name !== newName) {
              await teamChannel.setName(newName);
              console.log(`Team-Statistik aktualisiert: ${newName}`);
            }
          }
        } catch (error) {
          console.error('Fehler beim Aktualisieren des Team-Channels:', error);
        }
      }
    }
  } catch (error) {
    console.error('Fehler beim Aktualisieren der Statistik-Channels:', error);
  }
}

/**
 * Startet den regelmäßigen Update-Prozess für die Statistik-Channels
 * @param {Client} client Discord.js Client
 */
export function startStatsUpdater(client) {
  // Sofort beim Start aktualisieren
  updateStatsChannels(client).catch(err => {
    console.error('Fehler beim initialen Aktualisieren der Statistik-Channels:', err);
  });
  
  // Regelmäßiges Update einrichten
  setInterval(() => {
    updateStatsChannels(client).catch(err => {
      console.error('Fehler beim regelmäßigen Aktualisieren der Statistik-Channels:', err);
    });
  }, UPDATE_INTERVAL);
  
  console.log(`✅ Statistik-Channel-Updater gestartet (Intervall: ${UPDATE_INTERVAL / 1000}s)`);
}

/**
 * Konfiguriert die Statistik-Channels
 * @param {string} guildId Server-ID
 * @param {string} membersChannelId ID des Mitglieder-Statistik-Channels
 * @param {string} teamChannelId ID des Team-Statistik-Channels
 * @param {string} teamRoleId ID der Team-Rolle
 * @returns {boolean} Erfolg der Konfiguration
 */
export function configureStatsChannels(guildId, membersChannelId, teamChannelId, teamRoleId) {
  try {
    // Konfiguration laden
    const config = readJson(CONFIG_FILE, {});
    
    // Sicherstellen, dass die Guild-Konfiguration existiert
    if (!config[guildId]) {
      config[guildId] = {};
    }
    
    // Statistik-Channel-Konfiguration aktualisieren
    config[guildId].statsChannels = {
      membersChannelId,
      teamChannelId,
      teamRoleId
    };
    
    // Konfiguration speichern
    writeJson(CONFIG_FILE, config);
    
    return true;
  } catch (error) {
    console.error('Fehler beim Konfigurieren der Statistik-Channels:', error);
    return false;
  }
}