# Our Gallery

A photo gallery site. Photos are stored in MongoDB and added through a private Telegram bot.
The flower background runs behind the page.

## Setup

1. Open `config.js` and fill in:
   - `MONGODB_URI`: your Atlas connection string (database `kaiphotos`)
   - `TELEGRAM_BOT_TOKEN`: create a bot with @BotFather on Telegram and copy the token
   - `OWNER_TELEGRAM_ID`: your numeric Telegram ID (ask @userinfobot). Only this account can add photos.
2. `npm install`
3. `npm start`, then open http://localhost:3000

## Adding a photo

Open your bot in Telegram and send a photo. Add a caption to give it a title.
It appears in the gallery right away. Send `/count` to see how many are saved.

## Notes

- `config.js` contains your passwords and token. Don't share it or upload it publicly.
- Only one running copy of the bot can poll at a time. Running it in two places causes a "409 Conflict" error.
- The bot needs a host that stays running (Render, Railway, a VPS).

## Flowers & gardens (`/gardens`)

Five live scenes, drawn on the web with the Canvas 2D API and written in plain JavaScript:

| # | Scene | Built from |
| --- | --- | --- |
| 1 | Spider Lily: seven red flowers open over dark water, then melt into embers | `python-originals/spider-lily` |
| 2 | Eternal Rose: a ruby rose blooms in golden dust | `python-originals/eternal-rose` |
| 3 | Sakura Tunnel: a moonlit cherry-blossom avenue with lanterns | `python-originals/sakura-tunnel` |
| 4 | Golden Koi II: eight koi circle a lotus | `python-originals/golden-koi-mandala` |
| 5 | Lily Garden: a new dusk garden with swaying flowers and fireflies | new for the web |

Every scene loops seamlessly every 15 seconds, like the Python originals.

Controls: Space pauses, H hides the title, S saves a PNG, and the arrow keys or 1–5 switch scenes.

### Files

- `public/gardens.html` and `public/js/gardens/`: the web version (served at `/gardens`).
- `public/js/gardens/engine.js`: shared loop, sizing, colour helpers, and PNG save.
- `public/js/gardens/scenes/`: one file per scene.
- `python-originals/`: the original Python/Pygame code. It isn't served on the website and can be run separately (see each folder's README).

The web scenes are re-creations, not line-by-line ports. They keep each original's palette, timing, and mood, but use canvas drawing instead of ASCII glyphs and NumPy.
