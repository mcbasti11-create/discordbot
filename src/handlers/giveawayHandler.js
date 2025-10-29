import { readJson, writeJson } from '../util/fileDb.js';
import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';

// Dateiname für die Gewinnspiel-Daten
const GIVEAWAYS_FILE = 'giveaways.json';

// Hilfsfunktion zum Formatieren der verbleibenden Zeit
function formatTimeLeft(endTime) {
  const now = Date.now();
  const timeLeft = endTime - now;
  
  if (timeLeft <= 0) return 'Beendet';
  
  const months = Math.floor(timeLeft / (1000 * 60 * 60 * 24 * 30));
  const days = Math.floor((timeLeft % (1000 * 60 * 60 * 24 * 30)) / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);
  
  let result = '';
  if (months > 0) result += `${months}M `;
  if (days > 0 || months > 0) result += `${days}d `;
  if (hours > 0 || days > 0 || months > 0) result += `${hours}h `;
  if (minutes > 0 || hours > 0 || days > 0 || months > 0) result += `${minutes}m `;
  
  // Nur Sekunden anzeigen, wenn weniger als 1 Minute übrig ist
  if (result === '') result = `${seconds}s`;
  
  return result.trim();
}

// Hilfsfunktion zum Erstellen des Gewinnspiel-Embeds
function createGiveawayEmbed(giveaway, participants = [], ended = false) {
  const embed = new EmbedBuilder()
    .setTitle(`🎉 Gewinnspiel: ${giveaway.prize}`)
    .setColor(ended ? 0xED4245 : 0x5865F2)
    .setDescription(giveaway.description || '')
    .addFields(
      { name: '🏆 Gewinner', value: `${giveaway.winnerCount}`, inline: true },
      { name: '👥 Teilnehmer', value: `${participants.length}`, inline: true },
      { 
        name: ended ? '⏰ Beendet' : '⏰ Endet in', 
        value: ended ? 'Gewinnspiel abgeschlossen' : formatTimeLeft(giveaway.endTime),
        inline: true 
      }
    )
    .setFooter({ text: `Gewinnspiel ID: ${giveaway.id}` })
    .setTimestamp();
  
  if (ended && giveaway.winners && giveaway.winners.length > 0) {
    const winnerMentions = giveaway.winners.map(id => `<@${id}>`).join(', ');
    embed.addFields({ name: '🎊 Gewinner', value: winnerMentions });
  }
  
  return embed;
}

// Handler für Gewinnspiel-Buttons
export async function handleGiveawayButton(interaction) {
  // Prüfen, ob es sich um einen Gewinnspiel-Button handelt
  if (!interaction.customId.startsWith('giveaway_enter_')) return false;
  
  // Gewinnspiel-ID extrahieren
  const giveawayId = interaction.customId.replace('giveaway_enter_', '');
  
  // Gewinnspiele laden
  const giveaways = readJson(GIVEAWAYS_FILE, []);
  const giveawayIndex = giveaways.findIndex(g => g.id === giveawayId);
  
  if (giveawayIndex === -1) {
    await interaction.reply({ content: '❌ Dieses Gewinnspiel existiert nicht mehr.', ephemeral: true });
    return true;
  }
  
  const giveaway = giveaways[giveawayIndex];
  
  // Prüfen, ob das Gewinnspiel bereits beendet ist
  if (giveaway.ended || Date.now() > giveaway.endTime) {
    await interaction.reply({ content: '❌ Dieses Gewinnspiel ist bereits beendet.', ephemeral: true });
    return true;
  }
  
  // Teilnehmerliste initialisieren, falls nicht vorhanden
  if (!giveaway.participants) giveaway.participants = [];
  
  // Prüfen, ob der Benutzer bereits teilnimmt
  if (giveaway.participants.includes(interaction.user.id)) {
    // Teilnahme entfernen
    giveaway.participants = giveaway.participants.filter(id => id !== interaction.user.id);
    await interaction.reply({ content: '🚫 Du nimmst nicht mehr am Gewinnspiel teil.', ephemeral: true });
  } else {
    // Teilnahme hinzufügen
    giveaway.participants.push(interaction.user.id);
    await interaction.reply({ content: '✅ Du nimmst jetzt am Gewinnspiel teil! Viel Glück!', ephemeral: true });
  }
  
  // Gewinnspiel-Embed aktualisieren
  const embed = createGiveawayEmbed(giveaway, giveaway.participants);
  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId(`giveaway_enter_${giveaway.id}`)
      .setLabel('Teilnehmen')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('🎉')
  );
  
  // Nachricht aktualisieren
  try {
    await interaction.message.edit({ embeds: [embed], components: [row] });
  } catch (error) {
    console.error('Fehler beim Aktualisieren des Gewinnspiels:', error);
  }
  
  // Aktualisierte Daten speichern
  writeJson(GIVEAWAYS_FILE, giveaways);
  
  return true;
}

// Funktion zum Überprüfen und Beenden abgelaufener Gewinnspiele
export async function checkExpiredGiveaways(client) {
  const giveaways = readJson(GIVEAWAYS_FILE, []);
  const now = Date.now();
  let updated = false;
  
  for (const giveaway of giveaways) {
    // Nur aktive Gewinnspiele überprüfen, die abgelaufen sind
    if (!giveaway.ended && giveaway.endTime <= now) {
      try {
        // Kanal und Nachricht holen
        const channel = await client.channels.fetch(giveaway.channelId);
        const message = await channel.messages.fetch(giveaway.messageId);
        
        // Gewinnspiel als beendet markieren
        giveaway.ended = true;
        
        // Gewinner auswählen
        const participants = giveaway.participants || [];
        let winners = [];
        
        if (participants.length > 0) {
          // Zufällige Gewinner auswählen
          winners = participants.sort(() => 0.5 - Math.random()).slice(0, giveaway.winnerCount);
          giveaway.winners = winners;
          
          // Gewinner verkünden
          const winnerMentions = winners.map(id => `<@${id}>`).join(', ');
          await channel.send({
            content: `🎉 Glückwunsch ${winnerMentions}! Ihr habt **${giveaway.prize}** gewonnen!`,
            allowedMentions: { users: winners }
          });
        } else {
          await channel.send(`😢 Niemand hat am Gewinnspiel für **${giveaway.prize}** teilgenommen.`);
        }
        
        // Gewinnspiel-Nachricht aktualisieren
        const embed = createGiveawayEmbed(giveaway, participants, true);
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`giveaway_enter_${giveaway.id}`)
            .setLabel('Teilnehmen')
            .setStyle(ButtonStyle.Primary)
            .setEmoji('🎉')
            .setDisabled(true)
        );
        
        await message.edit({ embeds: [embed], components: [row] });
        updated = true;
      } catch (error) {
        console.error(`Fehler beim automatischen Beenden des Gewinnspiels ${giveaway.id}:`, error);
      }
    }
  }
  
  // Aktualisierte Daten speichern, wenn Änderungen vorgenommen wurden
  if (updated) {
    writeJson(GIVEAWAYS_FILE, giveaways);
  }
}