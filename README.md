# RagePvP Bot — Enhanced (v2)

**Neu:** Slash-Commands, modulare Struktur, Tickets mit Modals & Transcripts, Levelsystem mit Cooldown, Moderation (kick/ban/timeout/purge), Warnsystem, Rollenmenü, Auto-Logs, Auto-Rolle, saubere Konfiguration per `/config` und `.env` – ohne Token im Code.

## Schnellstart
1. Node 18+ installieren.
2. Repo entpacken, `.env.example` zu `.env` umbenennen und ausfüllen.
3. Slash-Commands registrieren:
   ```bash
   npm i
   npm run register
   ```
4. Bot starten:
   ```bash
   npm start
   ```

> Während der Entwicklung `GUILD_ID` setzen, damit Befehle sofort erscheinen (Guild-Commands). Danach kannst du `GUILD_ID` leeren und erneut `npm run register` ausführen, um global zu veröffentlichen (kann bis zu 1h dauern).

## Features
- **Tickets**: `/ticket setup` (Button & Modal), `/ticket close`, `/ticket assign`, `/ticket rename`; Transcripts werden als Textdatei erstellt.
- **Levels**: Automatisches XP mit Cooldown, `/level`, `/leaderboard`, Level-Up-Channel konfigurierbar.
- **Moderation**: `/kick`, `/ban`, `/timeout`, `/purge`.
- **Warnsystem**: `/warn`, `/warnings` (auflisten/löschen).
- **Rollenmenü**: `/roles setup` erstellt ein Select-Menü zum Selbst-Assignen.
- **Konfiguration**: `/config set ...` (Log-Channel, Ticket-Kategorie, Staff-Rolle, Autorole, Level-Up-Channel), `/config show`.
- **Utilities**: `/ping`, `/say`, `/help`.
- **Auto-Logs**: gelöschte/editiere Nachrichten, Join/Leave.

## Ordnerstruktur
```
src/
  commands/
    admin/         # /say, /purge, /config
    mod/           # /kick, /ban, /timeout, /warn, /warnings
    levels/        # /level, /leaderboard
    tickets/       # /ticket ...
    utility/       # /ping, /help
    roles/         # /roles setup
  events/          # ready, interactionCreate, messageCreate (XP), guildMemberAdd, messageDelete, messageUpdate
  handlers/
  util/            # fileDb.js (JSON-Storage), embeds.js (Hilfsfunktionen)
  data/            # JSON-Dateien werden hier abgelegt
```

## Sicherheit & Datenschutz
- **Kein Token im Code** – nutze `.env`.
- JSON-Speicher (`src/data/*.json`) wird atomar geschrieben.
- Optional kannst du die JSON-Dateien durch eine echte Datenbank ersetzen – die Struktur dafür ist vorbereitet (Utility-Schicht).

## Migration vom alten Bot
- Kopiere relevante IDs (Kategorie, Rollen etc.) in `.env` oder setze sie per `/config`.
- Für dein altes Level/Ticket-JSON kannst du es in `src/data/` ablegen und Namen anpassen:
  - `levels.json`, `tickets.json`, `warnings.json`, `guildConfig.json`.
