import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ButtonBuilder, ButtonStyle, ActionRowBuilder } from 'discord.js';
import { readJson, writeJson } from '../../util/fileDb.js';
import { nanoid } from 'nanoid';

// Dateiname für die Gewinnspiel-Daten
const GIVEAWAYS_FILE = 'giveaways.json';

export const data = new SlashCommandBuilder()
  .setName('giveaway')
  .setDescription('Verwalte Gewinnspiele auf dem Server')
  .addSubcommand(subcommand =>
    subcommand
      .setName('create')
      .setDescription('Erstelle ein neues Gewinnspiel')
      .addStringOption(option =>
        option.setName('preis')
          .setDescription('Was wird verlost?')
          .setRequired(true))
      .addIntegerOption(option =>
        option.setName('gewinner')
          .setDescription('Anzahl der Gewinner')
          .setRequired(true)
          .setMinValue(1)
          .setMaxValue(10))
      .addStringOption(option =>
        option.setName('dauer')
          .setDescription('Dauer des Gewinnspiels (z.B. 30m, 1h, 1d, 1M für Minuten/Stunden/Tage/Monate)')
          .setRequired(true))
      .addChannelOption(option =>
        option.setName('kanal')
          .setDescription('In welchem Kanal soll das Gewinnspiel stattfinden?')
          .setRequired(true))
      .addStringOption(option =>
        option.setName('beschreibung')
          .setDescription('Optionale Beschreibung des Gewinnspiels')
          .setRequired(false)))
  .addSubcommand(subcommand =>
    subcommand
      .setName('end')
      .setDescription('Beende ein Gewinnspiel vorzeitig')
      .addStringOption(option =>
        option.setName('id')
          .setDescription('ID des Gewinnspiels')
          .setRequired(true)
          .setAutocomplete(true)))
  .addSubcommand(subcommand =>
    subcommand
      .setName('reroll')
      .setDescription('Wähle neue Gewinner für ein beendetes Gewinnspiel')
      .addStringOption(option =>
        option.setName('id')
          .setDescription('ID des Gewinnspiels')
          .setRequired(true)
          .setAutocomplete(true))
      .addIntegerOption(option =>
        option.setName('anzahl')
          .setDescription('Anzahl der neu zu wählenden Gewinner')
          .setRequired(false)
          .setMinValue(1)
          .setMaxValue(10)))
  .addSubcommand(subcommand =>
    subcommand
      .setName('list')
      .setDescription('Zeige alle aktiven Gewinnspiele an'))
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild);

// Hilfsfunktion zum Parsen der Dauer
function parseDuration(durationStr) {
  const regex = /^(\d+)([mhdM])$/;
  const match = durationStr.match(regex);
  
  if (!match) return null;
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  // Umrechnung in Millisekunden
  if (unit === 'm') return value * 60 * 1000;         // Minuten
  if (unit === 'h') return value * 60 * 60 * 1000;    // Stunden
  if (unit === 'd') return value * 24 * 60 * 60 * 1000; // Tage
  if (unit === 'M') return value * 30 * 24 * 60 * 60 * 1000; // Monate (ca. 30 Tage)
  
  return null;
}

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

// Hilfsfunktion zum Auswählen zufälliger Gewinner
function selectWinners(participants, count) {
  if (participants.length <= count) return participants;
  
  const winners = [];
  const participantsCopy = [...participants];
  
  for (let i = 0; i < count && participantsCopy.length > 0; i++) {
    const randomIndex = Math.floor(Math.random() * participantsCopy.length);
    winners.push(participantsCopy[randomIndex]);
    participantsCopy.splice(randomIndex, 1);
  }
  
  return winners;
}

// Hilfsfunktion zum Beenden eines Gewinnspiels
async function endGiveaway(client, giveawayId, forced = false) {
  const giveaways = readJson(GIVEAWAYS_FILE, []);
  const giveawayIndex = giveaways.findIndex(g => g.id === giveawayId);
  
  if (giveawayIndex === -1) return null;
  
  const giveaway = giveaways[giveawayIndex];
  if (giveaway.ended) return giveaway;
  
  // Markiere als beendet
  giveaway.ended = true;
  giveaway.forcedEnd = forced;
  
  try {
    // Hole den Kanal und die Nachricht
    const channel = await client.channels.fetch(giveaway.channelId);
    const message = await channel.messages.fetch(giveaway.messageId);
    
    // Hole die Teilnehmer (Reaktionen)
    const participants = giveaway.participants || [];
    
    // Wähle Gewinner
    const winners = selectWinners(participants, giveaway.winnerCount);
    giveaway.winners = winners;
    
    // Aktualisiere die Nachricht
    const embed = createGiveawayEmbed(giveaway, participants, true);
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`giveaway_enter_${giveaway.id}`)
        .setLabel('Teilnehmen')
        .setStyle(ButtonStyle.Primary)
        .setDisabled(true)
    );
    
    await message.edit({ embeds: [embed], components: [row] });
    
    // Verkünde die Gewinner
    if (winners.length > 0) {
      const winnerMentions = winners.map(id => `<@${id}>`).join(', ');
      await channel.send({
        content: `🎉 Glückwunsch ${winnerMentions}! Ihr habt **${giveaway.prize}** gewonnen!`,
        allowedMentions: { users: winners }
      });
    } else {
      await channel.send(`😢 Niemand hat am Gewinnspiel für **${giveaway.prize}** teilgenommen.`);
    }
    
    // Speichere die aktualisierten Daten
    writeJson(GIVEAWAYS_FILE, giveaways);
    
    return giveaway;
  } catch (error) {
    console.error('Fehler beim Beenden des Gewinnspiels:', error);
    return null;
  }
}

export async function execute(interaction, client) {
  const subcommand = interaction.options.getSubcommand();
  
  if (subcommand === 'create') {
    const prize = interaction.options.getString('preis');
    const winnerCount = interaction.options.getInteger('gewinner');
    const durationStr = interaction.options.getString('dauer');
    const channel = interaction.options.getChannel('kanal');
    const description = interaction.options.getString('beschreibung') || '';
    
    // Dauer parsen
    const duration = parseDuration(durationStr);
    if (!duration) {
      return interaction.reply({ 
        content: '❌ Ungültiges Dauerformat. Bitte verwende z.B. 30m für 30 Minuten, 1h für 1 Stunde, 1d für 1 Tag oder 1M für 1 Monat.', 
        ephemeral: true 
      });
    }
    
    // Gewinnspiel erstellen
    const giveawayId = nanoid(8);
    const endTime = Date.now() + duration;
    
    const giveaway = {
      id: giveawayId,
      prize,
      winnerCount,
      endTime,
      channelId: channel.id,
      description,
      createdBy: interaction.user.id,
      createdAt: Date.now(),
      participants: [],
      ended: false
    };
    
    // Gewinnspiel-Embed erstellen
    const embed = createGiveawayEmbed(giveaway);
    
    // Button zum Teilnehmen erstellen
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`giveaway_enter_${giveawayId}`)
        .setLabel('Teilnehmen')
        .setStyle(ButtonStyle.Primary)
        .setEmoji('🎉')
    );
    
    // Nachricht senden
    try {
      const message = await channel.send({ embeds: [embed], components: [row] });
      giveaway.messageId = message.id;
      
      // Gewinnspiel speichern
      const giveaways = readJson(GIVEAWAYS_FILE, []);
      giveaways.push(giveaway);
      writeJson(GIVEAWAYS_FILE, giveaways);
      
      // Timer für das Ende des Gewinnspiels setzen
      setTimeout(() => {
        endGiveaway(client, giveawayId);
      }, duration);
      
      return interaction.reply({ 
        content: `✅ Gewinnspiel für **${prize}** wurde in ${channel} erstellt!`, 
        ephemeral: true 
      });
    } catch (error) {
      console.error('Fehler beim Erstellen des Gewinnspiels:', error);
      return interaction.reply({ 
        content: '❌ Fehler beim Erstellen des Gewinnspiels. Bitte überprüfe die Berechtigungen.', 
        ephemeral: true 
      });
    }
  }
  
  else if (subcommand === 'end') {
    const giveawayId = interaction.options.getString('id');
    
    // Gewinnspiel beenden
    const result = await endGiveaway(client, giveawayId, true);
    
    if (!result) {
      return interaction.reply({ 
        content: '❌ Gewinnspiel nicht gefunden oder bereits beendet.', 
        ephemeral: true 
      });
    }
    
    return interaction.reply({ 
      content: `✅ Gewinnspiel für **${result.prize}** wurde vorzeitig beendet.`, 
      ephemeral: true 
    });
  }
  
  else if (subcommand === 'reroll') {
    const giveawayId = interaction.options.getString('id');
    const count = interaction.options.getInteger('anzahl') || 1;
    
    const giveaways = readJson(GIVEAWAYS_FILE, []);
    const giveaway = giveaways.find(g => g.id === giveawayId);
    
    if (!giveaway || !giveaway.ended) {
      return interaction.reply({ 
        content: '❌ Gewinnspiel nicht gefunden oder noch nicht beendet.', 
        ephemeral: true 
      });
    }
    
    const participants = giveaway.participants || [];
    if (participants.length === 0) {
      return interaction.reply({ 
        content: '❌ Keine Teilnehmer für dieses Gewinnspiel gefunden.', 
        ephemeral: true 
      });
    }
    
    // Neue Gewinner auswählen
    const newWinners = selectWinners(participants, count);
    
    try {
      // Hole den Kanal
      const channel = await client.channels.fetch(giveaway.channelId);
      
      // Verkünde die neuen Gewinner
      if (newWinners.length > 0) {
        const winnerMentions = newWinners.map(id => `<@${id}>`).join(', ');
        await channel.send({
          content: `🎉 Neue Auslosung! Glückwunsch ${winnerMentions}! Ihr habt **${giveaway.prize}** gewonnen!`,
          allowedMentions: { users: newWinners }
        });
        
        return interaction.reply({ 
          content: `✅ Neue Gewinner für **${giveaway.prize}** wurden ausgelost.`, 
          ephemeral: true 
        });
      } else {
        return interaction.reply({ 
          content: '❌ Konnte keine neuen Gewinner auslosen.', 
          ephemeral: true 
        });
      }
    } catch (error) {
      console.error('Fehler beim Neu-Auslosen:', error);
      return interaction.reply({ 
        content: '❌ Fehler beim Neu-Auslosen der Gewinner.', 
        ephemeral: true 
      });
    }
  }
  
  else if (subcommand === 'list') {
    const giveaways = readJson(GIVEAWAYS_FILE, []);
    const activeGiveaways = giveaways.filter(g => !g.ended);
    
    if (activeGiveaways.length === 0) {
      return interaction.reply({ 
        content: '📋 Es gibt derzeit keine aktiven Gewinnspiele.', 
        ephemeral: true 
      });
    }
    
    const embed = new EmbedBuilder()
      .setTitle('🎉 Aktive Gewinnspiele')
      .setColor(0x5865F2)
      .setDescription('Hier sind alle aktuell laufenden Gewinnspiele:');
    
    for (const giveaway of activeGiveaways) {
      embed.addFields({
        name: giveaway.prize,
        value: `ID: \`${giveaway.id}\`\nGewinner: ${giveaway.winnerCount}\nEndet in: ${formatTimeLeft(giveaway.endTime)}\nKanal: <#${giveaway.channelId}>`
      });
    }
    
    return interaction.reply({ embeds: [embed], ephemeral: true });
  }
}

// Autocomplete-Handler für Gewinnspiel-IDs
export async function autocomplete(interaction) {
  const focusedOption = interaction.options.getFocused(true);
  if (focusedOption.name !== 'id') return;
  
  const giveaways = readJson(GIVEAWAYS_FILE, []);
  const filtered = giveaways
    .filter(g => g.id.startsWith(focusedOption.value) || g.prize.toLowerCase().includes(focusedOption.value.toLowerCase()))
    .slice(0, 25);
  
  await interaction.respond(
    filtered.map(g => ({
      name: `${g.prize} (${g.id})`,
      value: g.id
    }))
  );
}