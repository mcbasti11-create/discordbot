import { SlashCommandBuilder } from 'discord.js';
import { setBirthday } from '../../handlers/birthdayHandler.js';
import { makeSuccess, makeError } from '../../util/embeds.js';

export const data = new SlashCommandBuilder()
  .setName('setbirth')
  .setDescription('Setze dein Geburtsdatum für automatische Glückwünsche.')
  .addStringOption(option => 
    option.setName('datum')
      .setDescription('Dein Geburtsdatum im Format YYYY-MM-DD (z.B. 1995-07-15)')
      .setRequired(true));

export async function execute(interaction) {
  try {
    const birthdate = interaction.options.getString('datum', true);
    
    // Validiere das Datumsformat (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(birthdate)) {
      await interaction.reply({ 
        embeds: [makeError('Ungültiges Format', 'Bitte gib dein Geburtsdatum im Format YYYY-MM-DD ein (z.B. 1995-07-15).')],
        ephemeral: true 
      });
      return;
    }
    
    // Validiere, dass das Datum gültig ist
    const date = new Date(birthdate);
    if (isNaN(date.getTime())) {
      await interaction.reply({ 
        embeds: [makeError('Ungültiges Datum', 'Das angegebene Datum ist ungültig. Bitte überprüfe deine Eingabe.')],
        ephemeral: true 
      });
      return;
    }
    
    // Validiere, dass das Datum in der Vergangenheit liegt
    const now = new Date();
    if (date > now) {
      await interaction.reply({ 
        embeds: [makeError('Datum in der Zukunft', 'Das Geburtsdatum kann nicht in der Zukunft liegen.')],
        ephemeral: true 
      });
      return;
    }
    
    // Speichere das Geburtsdatum
    const success = setBirthday(
      interaction.user.id,
      interaction.guild.id,
      birthdate
    );
    
    if (success) {
      // Formatiere das Datum für die Anzeige
      const options = { day: '2-digit', month: '2-digit' };
      const formattedDate = date.toLocaleDateString('de-DE', options);
      
      await interaction.reply({ 
        embeds: [makeSuccess(
          '🎂 Geburtsdatum gespeichert', 
          `Dein Geburtsdatum (${formattedDate}) wurde erfolgreich gespeichert. Du erhältst an deinem Geburtstag automatisch Glückwünsche im Geburtstags-Kanal!`
        )],
        ephemeral: true 
      });
    } else {
      await interaction.reply({ 
        embeds: [makeError('Fehler', 'Beim Speichern deines Geburtsdatums ist ein Fehler aufgetreten. Bitte versuche es später erneut.')],
        ephemeral: true 
      });
    }
  } catch (error) {
    console.error('Fehler beim Setzen des Geburtsdatums:', error);
    await interaction.reply({ 
      embeds: [makeError('Fehler', 'Ein unerwarteter Fehler ist aufgetreten. Bitte versuche es später erneut.')],
      ephemeral: true 
    });
  }
}