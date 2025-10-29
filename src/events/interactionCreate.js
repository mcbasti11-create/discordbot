import { handleTicketButtonOrModal } from '../commands/tickets/ticket.js';
import { handleRolesSelect } from '../commands/roles/roles_menu.js';
import { handleGiveawayButton } from '../handlers/giveawayHandler.js';

export default {
  name: 'interactionCreate',
  async execute(interaction, client) {
    try {
      // Autocomplete für Gewinnspiele
      if (interaction.isAutocomplete() && interaction.commandName === 'giveaway') {
        const cmd = client.commands.get(interaction.commandName);
        if (cmd && typeof cmd.autocomplete === 'function') {
          await cmd.autocomplete(interaction);
        }
        return;
      }
      
      // Slash Commands
      if (interaction.isChatInputCommand()) {
        const cmd = client.commands.get(interaction.commandName);
        if (!cmd) return;
        await cmd.execute(interaction, client);
        return;
      }

      // Gewinnspiel-Buttons
      if (interaction.isButton() && interaction.customId.startsWith('giveaway_enter_')) {
        const handled = await handleGiveawayButton(interaction);
        if (handled) return;
      }

      // Ticket-Buttons/Modals/Selects & Rollen-Select
      await handleTicketButtonOrModal(interaction, client);
      await handleRolesSelect(interaction);
    } catch (e) {
      console.error('interactionCreate error', e);
      const msg = { content: '❌ Unerwarteter Fehler bei der Interaktion.', ephemeral: true };
      if (interaction.deferred || interaction.replied) await interaction.followUp(msg).catch(()=>{});
      else await interaction.reply(msg).catch(()=>{});
    }
  }
}
