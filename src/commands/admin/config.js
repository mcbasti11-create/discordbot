import { SlashCommandBuilder, PermissionFlagsBits, ChannelType } from 'discord.js';
import { readJson, writeJson } from '../../util/fileDb.js';
import { configureStatsChannels } from '../../handlers/statsHandler.js';
import { configureBirthdayChannel } from '../../handlers/birthdayHandler.js';

export const data = new SlashCommandBuilder()
  .setName('config')
  .setDescription('Server-Einstellungen anzeigen/ändern.')
  .addSubcommand(sc => sc.setName('show').setDescription('Aktuelle Konfiguration anzeigen.'))
  .addSubcommand(sc => sc.setName('set-log-channel').setDescription('Log-Kanal setzen.').addChannelOption(o => o.setName('kanal').setDescription('Textkanal').addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand(sc => sc.setName('set-ticket-category').setDescription('Ticket-Kategorie setzen.').addChannelOption(o => o.setName('kategorie').setDescription('Kategorie').addChannelTypes(ChannelType.GuildCategory).setRequired(true)))
  .addSubcommand(sc => sc.setName('set-staff-role').setDescription('Staff-Rolle setzen.').addRoleOption(o => o.setName('rolle').setDescription('Rolle').setRequired(true)))
  .addSubcommand(sc => sc.setName('set-autorole').setDescription('Auto-Rolle setzen.').addRoleOption(o => o.setName('rolle').setDescription('Rolle').setRequired(true)))
  .addSubcommand(sc => sc.setName('set-levelup-channel').setDescription('Level-Up Kanal setzen.').addChannelOption(o => o.setName('kanal').setDescription('Textkanal').addChannelTypes(ChannelType.GuildText).setRequired(true)))
  .addSubcommand(sc => 
    sc.setName('set-stats-channels')
      .setDescription('Statistik-Kanäle für Mitglieder- und Team-Anzahl konfigurieren.')
      .addChannelOption(o => 
        o.setName('members-channel')
          .setDescription('Voice-Kanal für Mitgliederanzahl')
          .addChannelTypes(ChannelType.GuildVoice)
          .setRequired(true))
      .addChannelOption(o => 
        o.setName('team-channel')
          .setDescription('Voice-Kanal für Teamanzahl')
          .addChannelTypes(ChannelType.GuildVoice)
          .setRequired(true))
      .addRoleOption(o => 
        o.setName('team-role')
          .setDescription('Team-Rolle')
          .setRequired(true)))
  .addSubcommand(sc => 
    sc.setName('set-birthday-channel')
      .setDescription('Kanal für Geburtstagsnachrichten setzen.')
      .addChannelOption(o => 
        o.setName('kanal')
          .setDescription('Textkanal für Geburtstagsnachrichten')
          .addChannelTypes(ChannelType.GuildText)
          .setRequired(true)))
  .setDefaultMemberPermissions(PermissionFlagsBits.Administrator);

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();
  const cfg = readJson('guildConfig.json', {});
  const g = cfg[interaction.guild.id] ?? (cfg[interaction.guild.id] = {});

  if (sub === 'show') {
    await interaction.reply({ content: '```json\n' + JSON.stringify(g, null, 2) + '\n```', ephemeral: true });
    return;
  }

  if (sub === 'set-log-channel') g.logChannelId = interaction.options.getChannel('kanal', true).id;
  if (sub === 'set-ticket-category') g.ticketCategoryId = interaction.options.getChannel('kategorie', true).id;
  if (sub === 'set-staff-role') g.staffRoleId = interaction.options.getRole('rolle', true).id;
  if (sub === 'set-autorole') g.autoroleId = interaction.options.getRole('rolle', true).id;
  if (sub === 'set-levelup-channel') g.levelUpChannelId = interaction.options.getChannel('kanal', true).id;
  
  if (sub === 'set-stats-channels') {
    const membersChannel = interaction.options.getChannel('members-channel', true);
    const teamChannel = interaction.options.getChannel('team-channel', true);
    const teamRole = interaction.options.getRole('team-role', true);
    
    // Konfiguriere die Statistik-Channels
    const success = configureStatsChannels(
      interaction.guild.id,
      membersChannel.id,
      teamChannel.id,
      teamRole.id
    );
    
    if (success) {
      await interaction.reply({ 
        content: `✅ Statistik-Channels konfiguriert:\n- Mitglieder: 👥 Members: XX\n- Team: 🛡️ Team: XX\n- Team-Rolle: ${teamRole.name}\n\nDie Channel-Namen werden alle 5 Minuten aktualisiert oder können mit /updatestats manuell aktualisiert werden.`, 
        ephemeral: true 
      });
      return;
    } else {
      await interaction.reply({ 
        content: '❌ Fehler beim Konfigurieren der Statistik-Channels.', 
        ephemeral: true 
      });
      return;
    }
  }
  
  if (sub === 'set-birthday-channel') {
    const channel = interaction.options.getChannel('kanal', true);
    
    // Konfiguriere den Geburtstags-Kanal
    const success = configureBirthdayChannel(
      interaction.guild.id,
      channel.id
    );
    
    if (success) {
      await interaction.reply({ 
        content: `✅ Geburtstags-Kanal konfiguriert: ${channel.name}\n\nBenutzer können jetzt mit /setbirth ihr Geburtsdatum eintragen und erhalten an ihrem Geburtstag automatisch Glückwünsche in diesem Kanal.`, 
        ephemeral: true 
      });
      return;
    } else {
      await interaction.reply({ 
        content: '❌ Fehler beim Konfigurieren des Geburtstags-Kanals.', 
        ephemeral: true 
      });
      return;
    }
  }

  writeJson('guildConfig.json', cfg);
  await interaction.reply({ content: '✅ Gespeichert.', ephemeral: true });
}
