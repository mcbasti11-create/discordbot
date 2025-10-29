import { readJson, writeJson } from '../util/fileDb.js';
import { EmbedBuilder } from 'discord.js';

// Dateiname für die Geburtstagsdaten
const BIRTHDAYS_FILE = 'birthdays.json';

// Liste von Geburtstagsnachrichten für Abwechslung
const birthdayMessages = [
  "🎉 Alles Gute zum Geburtstag, {user}! Möge dein Tag voller Freude und Überraschungen sein!",
  "🎂 Happy Birthday, {user}! Wir wünschen dir einen fantastischen Tag und ein wundervolles neues Lebensjahr!",
  "🥳 Herzlichen Glückwunsch zum Geburtstag, {user}! Mögen all deine Wünsche in Erfüllung gehen!",
  "🎁 Es ist dein besonderer Tag, {user}! Alles Gute zum Geburtstag und viel Glück im neuen Lebensjahr!",
  "🎊 Heute feiern wir dich, {user}! Alles Liebe und Gute zum Geburtstag!",
  "🌟 Ein weiteres Jahr voller Abenteuer beginnt für dich, {user}! Herzlichen Glückwunsch zum Geburtstag!",
  "🎈 Wir wünschen dir einen unvergesslichen Geburtstag, {user}! Genieße deinen Tag!",
  "🍰 Zeit für Kuchen und Feier! Alles Gute zum Geburtstag, {user}!",
  "💫 Möge dein neues Lebensjahr voller Erfolg und Glück sein, {user}! Herzlichen Glückwunsch!",
  "🥂 Auf dich und ein weiteres fantastisches Jahr, {user}! Alles Gute zum Geburtstag!"
];

/**
 * Speichert das Geburtsdatum eines Benutzers
 * @param {string} userId - Discord User ID
 * @param {string} guildId - Discord Guild ID
 * @param {string} birthdate - Geburtsdatum im Format YYYY-MM-DD
 * @returns {boolean} - Erfolg oder Misserfolg
 */
export function setBirthday(userId, guildId, birthdate) {
  try {
    // Validiere das Datumsformat
    const date = new Date(birthdate);
    if (isNaN(date.getTime())) {
      return false;
    }
    
    // Lade bestehende Geburtstagsdaten
    const birthdays = readJson(BIRTHDAYS_FILE, {});
    
    // Initialisiere Guild-Daten, falls nicht vorhanden
    if (!birthdays[guildId]) {
      birthdays[guildId] = {};
    }
    
    // Speichere das Geburtsdatum (nur Monat und Tag, ohne Jahr)
    const month = date.getMonth() + 1; // getMonth() gibt 0-11 zurück
    const day = date.getDate();
    
    birthdays[guildId][userId] = {
      month,
      day,
      fullDate: birthdate // Speichere auch das vollständige Datum für Referenz
    };
    
    // Speichere die aktualisierten Daten
    writeJson(BIRTHDAYS_FILE, birthdays);
    return true;
  } catch (error) {
    console.error('Fehler beim Speichern des Geburtstags:', error);
    return false;
  }
}

/**
 * Prüft, ob heute jemand Geburtstag hat und sendet Glückwünsche
 * @param {Client} client - Discord.js Client
 */
export async function checkBirthdays(client) {
  try {
    // Aktuelles Datum
    const now = new Date();
    const currentMonth = now.getMonth() + 1; // getMonth() gibt 0-11 zurück
    const currentDay = now.getDate();
    
    // Lade Geburtstagsdaten
    const birthdays = readJson(BIRTHDAYS_FILE, {});
    
    // Lade Konfiguration für Geburtstags-Kanäle
    const guildConfig = readJson('guildConfig.json', {});
    
    // Für jede Guild
    for (const [guildId, guildBirthdays] of Object.entries(birthdays)) {
      // Prüfe, ob ein Geburtstags-Kanal konfiguriert ist
      const config = guildConfig[guildId];
      if (!config || !config.birthdayChannelId) continue;
      
      // Hole den Guild und den Kanal
      const guild = await client.guilds.fetch(guildId).catch(() => null);
      if (!guild) continue;
      
      const channel = await guild.channels.fetch(config.birthdayChannelId).catch(() => null);
      if (!channel) continue;
      
      // Prüfe jeden Benutzer in der Guild
      for (const [userId, birthdayData] of Object.entries(guildBirthdays)) {
        // Prüfe, ob heute Geburtstag ist
        if (birthdayData.month === currentMonth && birthdayData.day === currentDay) {
          // Hole den Benutzer
          const member = await guild.members.fetch(userId).catch(() => null);
          if (!member) continue;
          
          // Wähle eine zufällige Nachricht
          const randomIndex = Math.floor(Math.random() * birthdayMessages.length);
          const message = birthdayMessages[randomIndex].replace('{user}', member.toString());
          
          // Erstelle ein Embed
          const embed = new EmbedBuilder()
            .setColor(0xFF73FA) // Rosa/Lila Farbe für Geburtstage
            .setTitle('🎂 Herzlichen Glückwunsch zum Geburtstag!')
            .setDescription(message)
            .setThumbnail(member.displayAvatarURL({ dynamic: true }))
            .setTimestamp();
          
          // Sende die Nachricht
          await channel.send({ 
            content: `${member.toString()} hat heute Geburtstag! 🎉`,
            embeds: [embed] 
          });
        }
      }
    }
  } catch (error) {
    console.error('Fehler beim Überprüfen der Geburtstage:', error);
  }
}

/**
 * Konfiguriert den Geburtstags-Kanal für eine Guild
 * @param {string} guildId - Discord Guild ID
 * @param {string} channelId - Discord Channel ID
 * @returns {boolean} - Erfolg oder Misserfolg
 */
export function configureBirthdayChannel(guildId, channelId) {
  try {
    // Lade bestehende Konfiguration
    const config = readJson('guildConfig.json', {});
    
    // Initialisiere Guild-Konfiguration, falls nicht vorhanden
    if (!config[guildId]) {
      config[guildId] = {};
    }
    
    // Setze den Geburtstags-Kanal
    config[guildId].birthdayChannelId = channelId;
    
    // Speichere die aktualisierte Konfiguration
    writeJson('guildConfig.json', config);
    return true;
  } catch (error) {
    console.error('Fehler beim Konfigurieren des Geburtstags-Kanals:', error);
    return false;
  }
}

/**
 * Startet den täglichen Geburtstags-Check
 * @param {Client} client - Discord.js Client
 */
export function startBirthdayChecker(client) {
  // Führe den Check sofort aus
  checkBirthdays(client).catch(err => {
    console.error('Fehler beim Überprüfen der Geburtstage:', err);
  });
  
  // Berechne die Zeit bis 00:01 Uhr
  const calculateNextMidnight = () => {
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 1, 0, 0); // 00:01 Uhr
    
    return tomorrow.getTime() - now.getTime();
  };
  
  // Plane den ersten Check für 00:01 Uhr
  let timeUntilMidnight = calculateNextMidnight();
  console.log(`Nächster Geburtstags-Check in ${Math.floor(timeUntilMidnight / 1000 / 60)} Minuten`);
  
  setTimeout(() => {
    // Führe den Check um 00:01 Uhr aus
    checkBirthdays(client).catch(err => {
      console.error('Fehler beim Überprüfen der Geburtstage:', err);
    });
    
    // Setze einen täglichen Intervall für zukünftige Checks
    setInterval(() => {
      checkBirthdays(client).catch(err => {
        console.error('Fehler beim Überprüfen der Geburtstage:', err);
      });
    }, 24 * 60 * 60 * 1000); // 24 Stunden
  }, timeUntilMidnight);
}