import { checkExpiredGiveaways } from '../handlers/giveawayHandler.js';
import { startStatsUpdater } from '../handlers/statsHandler.js';
import { startBirthdayChecker } from '../handlers/birthdayHandler.js';

export default {
  name: 'ready',
  once: true,
  async execute(client) {
    console.log(`✅ Eingeloggt als ${client.user.tag}`);
    client.user.setActivity('/help • RagePvP', { type: 0 });
    
    // Überprüfe abgelaufene Gewinnspiele beim Start
    await checkExpiredGiveaways(client);
    
    // Überprüfe regelmäßig abgelaufene Gewinnspiele (alle 60 Sekunden)
    setInterval(() => {
      checkExpiredGiveaways(client).catch(err => {
        console.error('Fehler bei der Überprüfung abgelaufener Gewinnspiele:', err);
      });
    }, 60 * 1000);
    
    // Starte den Statistik-Channel-Updater
    startStatsUpdater(client);
    
    // Starte den Geburtstags-Checker
    startBirthdayChecker(client);
  }
}
