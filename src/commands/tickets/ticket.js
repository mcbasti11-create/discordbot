import { SlashCommandBuilder, PermissionFlagsBits, ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, ChannelType } from 'discord.js';
import { readJson, writeJson } from '../../util/fileDb.js';
import { nanoid } from 'nanoid';

export const data = new SlashCommandBuilder()
  .setName('ticket')
  .setDescription('Tickets verwalten.')
  .addSubcommand(sc => sc.setName('setup').setDescription('Ticket-Panel posten.')
    .addStringOption(o => o.setName('titel').setDescription('Titel').setRequired(false))
    .addStringOption(o => o.setName('beschreibung').setDescription('Beschreibung').setRequired(false)))
  .addSubcommand(sc => sc.setName('close').setDescription('Ticket schließen (nur im Ticketkanal).')
    .addStringOption(o => o.setName('grund').setDescription('Grund').setRequired(false)))
  .addSubcommand(sc => sc.setName('assign').setDescription('Ticket zuweisen (nur im Ticketkanal).')
    .addUserOption(o => o.setName('mitglied').setDescription('Zuweisen an').setRequired(true)))
  .addSubcommand(sc => sc.setName('rename').setDescription('Ticket umbenennen.')
    .addStringOption(o => o.setName('name').setDescription('Neuer Name').setRequired(true)))
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels);

export async function execute(interaction) {
  const sub = interaction.options.getSubcommand();

  if (sub === 'setup') {
    const title = interaction.options.getString('titel') || '🎫 Support-Tickets';
    const desc = interaction.options.getString('beschreibung') || 'Klicke auf den Button, um ein Ticket zu eröffnen.';

    const embed = new EmbedBuilder().setColor(0x5865F2).setTitle(title).setDescription(desc);
    const btn = new ButtonBuilder().setCustomId('ticket_open').setLabel('Ticket eröffnen').setStyle(ButtonStyle.Primary).setEmoji('🎟️');
    const row = new ActionRowBuilder().addComponents(btn);
    await interaction.channel.send({ embeds: [embed], components: [row] });
    await interaction.reply({ content: '✅ Ticket-Panel erstellt.', ephemeral: true });
    return;
  }

  // andere Subcommands benötigen Ticket-Kontext
  const tickets = readJson('tickets.json', {});
  const channelId = interaction.channel.id;
  const ticket = Object.values(tickets).find(t => t.channelId === channelId);
  if (!ticket) {
    await interaction.reply({ content: '❌ Dieser Kanal ist kein Ticket.', ephemeral: true });
    return;
  }

  if (sub === 'close') {
    const reason = interaction.options.getString('grund') || 'Kein Grund';
    await closeTicket(interaction, ticket, reason);
    return;
  }

  if (sub === 'assign') {
    const member = interaction.options.getUser('mitglied', true);
    ticket.assigneeId = member.id;
    tickets[ticket.id] = ticket;
    writeJson('tickets.json', tickets);
    await interaction.reply({ content: `✅ Ticket zugewiesen an ${member}.`, ephemeral: false });
    return;
  }

  if (sub === 'rename') {
    const name = interaction.options.getString('name', true).toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 90);
    await interaction.channel.setName(name).catch(()=>{});
    await interaction.reply({ content: `✏️ Umbenannt zu **${name}**.`, ephemeral: false });
    return;
  }
}

// Hilfsfunktionen für runtime (Button/Modal)
export async function handleTicketButtonOrModal(interaction, client) {
  // Ticket schließen – Auswahl-Dialog
  if (interaction.isButton() && interaction.customId === 'ticket_close_start') {
    const tickets = readJson('tickets.json', {});
    const ticket = Object.values(tickets).find(t => t.channelId === interaction.channel.id);
    if (!ticket) return interaction.reply({ content: '❌ Ticket nicht gefunden.', ephemeral: true });

    const deleteBtn = new ButtonBuilder()
      .setCustomId('ticket_close_delete')
      .setLabel('🗑️ Löschen & Schließen')
      .setStyle(ButtonStyle.Danger);
    
    const archiveBtn = new ButtonBuilder()
      .setCustomId('ticket_close_archive')
      .setLabel('📦 Nur Schließen')
      .setStyle(ButtonStyle.Primary);

    const cancelBtn = new ButtonBuilder()
      .setCustomId('ticket_close_cancel')
      .setLabel('Abbrechen')
      .setStyle(ButtonStyle.Secondary);

    const row = new ActionRowBuilder().addComponents(deleteBtn, archiveBtn, cancelBtn);

    const embed = new EmbedBuilder()
      .setColor(0xFEE75C)
      .setTitle('🔒 Ticket schließen')
      .setDescription('Wie soll dieses Ticket geschlossen werden?\n\n**🗑️ Löschen & Schließen:** Kanal wird gelöscht, Transcript gespeichert\n**📦 Nur Schließen:** Kanal bleibt erhalten, wird aber schreibgeschützt');

    await interaction.reply({ embeds: [embed], components: [row], ephemeral: false });
    return;
  }

  // Ticket abbrechen
  if (interaction.isButton() && interaction.customId === 'ticket_close_cancel') {
    await interaction.deferUpdate();
    await interaction.deleteReply();
    return;
  }

  // Ticket löschen & schließen
  if (interaction.isButton() && interaction.customId === 'ticket_close_delete') {
    const tickets = readJson('tickets.json', {});
    const ticket = Object.values(tickets).find(t => t.channelId === interaction.channel.id);
    if (!ticket) return interaction.reply({ content: '❌ Ticket nicht gefunden.', ephemeral: true });

    await closeTicket(interaction, ticket, 'Via Button von ' + interaction.user.tag, true);
    return;
  }

  // Ticket archivieren (nur schließen)
  if (interaction.isButton() && interaction.customId === 'ticket_close_archive') {
    const tickets = readJson('tickets.json', {});
    const ticket = Object.values(tickets).find(t => t.channelId === interaction.channel.id);
    if (!ticket) return interaction.reply({ content: '❌ Ticket nicht gefunden.', ephemeral: true });

    await closeTicket(interaction, ticket, 'Via Button (Archiv) von ' + interaction.user.tag, false);
    return;
  }

  if (interaction.isButton() && interaction.customId === 'ticket_open') {
    const cfgAll = readJson('guildConfig.json', {});
    const gcfg = cfgAll[interaction.guild.id] ?? {};
    const categoryId = gcfg.ticketCategoryId || process.env.TICKET_CATEGORY_ID;
    if (!categoryId) return interaction.reply({ content: '❌ Keine Ticket-Kategorie konfiguriert. `/config set-ticket-category`', ephemeral: true });

    const { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } = await import('discord.js');
    const modal = new ModalBuilder().setCustomId('ticket_modal').setTitle('Ticket eröffnen');
    const subject = new TextInputBuilder().setCustomId('subject').setLabel('Betreff/Thema').setStyle(TextInputStyle.Short).setRequired(true);
    const detail = new TextInputBuilder().setCustomId('detail').setLabel('Beschreibe dein Anliegen').setStyle(TextInputStyle.Paragraph).setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(subject), new ActionRowBuilder().addComponents(detail));
    await interaction.showModal(modal);
    return;
  }

  if (interaction.isModalSubmit() && interaction.customId === 'ticket_modal') {
    const cfgAll = readJson('guildConfig.json', {});
    const gcfg = cfgAll[interaction.guild.id] ?? {};
    const categoryId = gcfg.ticketCategoryId || process.env.TICKET_CATEGORY_ID;
    const staffRoleId = gcfg.staffRoleId || process.env.STAFF_ROLE_ID;

    if (!categoryId) return interaction.reply({ content: '❌ Keine Ticket-Kategorie konfiguriert.', ephemeral: true });

    const subject = interaction.fields.getTextInputValue('subject').toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 90);
    const detail = interaction.fields.getTextInputValue('detail').slice(0, 1800);

    // Channel + Permissions
    const channel = await interaction.guild.channels.create({
      name: `ticket-${subject}`,
      type: 0,
      parent: categoryId,
      permissionOverwrites: [
        { id: interaction.guild.roles.everyone, deny: ['ViewChannel'] },
        { id: interaction.user.id, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'] },
        ...(staffRoleId ? [{ id: staffRoleId, allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory', 'ManageMessages'] }] : [])
      ]
    });

    // speichern
    const tickets = readJson('tickets.json', {});
    const id = nanoid(8);
    tickets[id] = { id, guildId: interaction.guild.id, channelId: channel.id, ownerId: interaction.user.id, subject, createdAt: Date.now() };
    writeJson('tickets.json', tickets);

    // Close-Button für Supporter
    const closeBtn = new ButtonBuilder()
      .setCustomId('ticket_close_start')
      .setLabel('Ticket schließen')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🔒');
    const actionRow = new ActionRowBuilder().addComponents(closeBtn);

    await channel.send({ content: `🎟️ Ticket eröffnet von ${interaction.user}.`, embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('Details').setDescription(detail)], components: [actionRow] });
    await interaction.reply({ content: `✅ Ticket erstellt: ${channel}`, ephemeral: true });
    return;
  }
}

async function closeTicket(interaction, ticket, reason, deleteChannel = true) {
  // Transcript
  let lines = [`Ticket #${ticket.id} — Thema: ${ticket.subject}`, `Erstellt: ${new Date(ticket.createdAt).toISOString()}`, `Owner: ${ticket.ownerId}`, `Geschlossen von: ${interaction.user.id}`, `Grund: ${reason}`, '---'];
  try {
    const msgs = await fetchAllMessages(interaction.channel);
    for (const m of msgs.reverse()) {
      const name = m.author?.tag || 'System';
      lines.push(`[${new Date(m.createdTimestamp).toLocaleString()}] ${name}: ${m.content || ''}`);
    }
  } catch {}

  // Datei speichern
  const { filePath, writeJson } = await import('../../util/fileDb.js');
  const p = filePath(`transcript_${ticket.id}.txt`);
  await (await import('node:fs')).promises.writeFile(p, lines.join('\n'), 'utf8');

  // Daten aktualisieren
  const tickets = readJson('tickets.json', {});
  delete tickets[ticket.id];
  writeJson('tickets.json', tickets);

  if (deleteChannel) {
    // Kanal löschen
    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle('🗑️ Ticket gelöscht')
      .setDescription(`Das Ticket wurde geschlossen und gelöscht.\n\n**Grund:** ${reason}`);
    
    await interaction.reply({ embeds: [embed], ephemeral: false }).catch(()=>{});
    await new Promise(r => setTimeout(r, 1500));
    await interaction.channel.delete().catch(()=>{});
  } else {
    // Kanal archivieren (schreibgeschützt machen)
    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle('📦 Ticket archiviert')
      .setDescription(`Das Ticket wurde geschlossen und archiviert.\n\n**Grund:** ${reason}\n\n*Der Kanal bleibt bestehen, neue Nachrichten können aber nicht mehr gesendet werden.*`);
    
    await interaction.reply({ embeds: [embed], ephemeral: false }).catch(()=>{});

    // Berechtigungen so ändern, dass niemand schreiben kann
    const staffRoleId = interaction.guild.roles.cache.find(r => r.name === 'Staff')?.id;
    const overrides = [
      { id: interaction.guild.roles.everyone, deny: ['SendMessages'] },
      { id: ticket.ownerId, deny: ['SendMessages'] }
    ];
    if (staffRoleId) overrides.push({ id: staffRoleId, deny: ['SendMessages'] });

    await interaction.channel.permissionOverwrites.set(overrides).catch(()=>{});
    
    // Kanal-Name aktualisieren
    await interaction.channel.setName(`📦-${interaction.channel.name.replace(/^ticket-/, '')}`.slice(0, 100)).catch(()=>{});
  }
}

async function fetchAllMessages(channel) {
  let before;
  const all = [];
  while (true) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (batch.size === 0) break;
    all.push(...batch.values());
    before = batch.last().id;
    if (all.length >= 2000) break; // Hard-Limit
  }
  return all;
}
