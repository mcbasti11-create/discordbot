import fs from 'node:fs';
import path from 'node:path';

export async function loadEvents(client) {
  const eventsPath = path.join(process.cwd(), 'src', 'events');
  const files = fs.readdirSync(eventsPath).filter(f => f.endsWith('.js'));
  for (const file of files) {
    const event = await import(path.join(eventsPath, file));
    const name = file.replace('.js', '');
    if (event.once) {
      client.once(name, (...args) => event.execute(...args, client));
    } else {
      client.on(name, (...args) => event.execute(...args, client));
    }
  }
}
