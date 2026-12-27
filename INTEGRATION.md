# Starbell Foundry for an arcade or article

[Play](https://nearbycoder.github.io/starbell-foundry/play/) · [Game homepage](https://nearbycoder.github.io/starbell-foundry/) · [Repository](https://github.com/nearbycoder/starbell-foundry)

**Catch a star. Cast a bell. Wake the city.**

The last working bell foundry is a pinball table. Catch a molten star on the flipper, knock bronze from the bumpers and steer it into a bell mold. Cash out while the metal is cool, risk a second pass or teach the cabinet to play alongside you.

## What to feature

- Free, single-player browser game. No account or download required. Sound starts with a gesture. Local autosave, export and import are available.
- Pinball, incremental, automation, narrative. A campaign across six districts, 96 distinct fittings across eight branches, eight extra training tracks and playable remixes.
- The intentional first purchase is the **Apprentice Hammer** at 205 ingots. Show the hammer working while the workshop is open. A Spring Winder and Auto-flippers are a useful next pair.
- For a short feature, show Low Quay, the Workshop, Kiln Row, Glass Gardens and the Tide Observatory. Keep the last scene and the answer to the chime lock a surprise.
- Iona is the forewoman. Her clean in-game line is “Pull the spring. Let’s see what kind of star we’ve caught.” Play it on request, with the transcript visible.

## Read the feeds

Fetch [release.json](https://nearbycoder.github.io/starbell-foundry/release.json) and resolve each path relative to that URL. Preserve the project subdirectory. For example

```js
const url = new URL("https://nearbycoder.github.io/starbell-foundry/release.json")
const release = await (await fetch(url)).json()
const play = new URL(release.play, url)
const shots = release.screenshots.map(path => new URL(path, url))
const guide = await (await fetch(new URL(release.upgrades, url))).json()
```

| Field | Contents |
| --- | --- |
| `title`, `slug`, `tagline` | Display title, stable project slug and one-line copy |
| `play`, `repo`, `wasm` | Direct game entry, public source and compiled Blood engine |
| `cover` | Unlettered 1536 × 1024 WebP. Keep the bell and operator on the right in a wide crop |
| `screenshots` | Eight 1600 × 900 WebPs, in gallery order. Titles and alt text are in [gallery.js](docs/gallery.js) |
| `trailer`, `trailerHD` | 46.4-second 720p and 1080p H.264/AAC MP4s. Use the smaller one in the player |
| `poster`, `captions`, `transcript` | 1920 × 1080 JPEG, English WebVTT and a plain text transcript with visual descriptions |
| `voice`, `voiceName`, `voiceText` | Dry MP3, fictional character name and exact dialogue |
| `upgradeCount`, `upgrades` | 96 and the [upgrade index](https://nearbycoder.github.io/starbell-foundry/upgrades.json) |

The upgrade feed has `title` and an `upgrades` array. Each entry has a stable slug `id`, a player-facing `branch`, `name` and `description`. Blood source comments generate both the player-facing catalogue and this index. Training ranks are excluded. Group entries by branch in their supplied order.

The media URLs are under the Pages project, so a page at a different origin should set `crossorigin="anonymous"` on its video element before attaching the cross-origin caption track. Provide a transcript link. A direct link to `play/` lets the browser use the game's own storage, gamepad and audio permissions.

## Clean footage for a collection

The [press clip](press/gameplay.mp4) is a separate, silent, single, continuous 7.1-second 1080p30 H.264 take. The [raw MP4](https://raw.githubusercontent.com/nearbycoder/starbell-foundry/main/press/gameplay.mp4) is in the repository outside the Pages distribution. The first 5.9 seconds cover a full payoff. Times below are from its first displayed frame.

| Seconds | Picture and suggested contact |
| --- | --- |
| 0.000–0.400 | Spring already under tension. Release at 0.400 |
| 1.133 | First bronze bumper |
| 1.800, 1.900, 2.133 | Rattle into a triad |
| 2.600, 2.633 | Flipper coil, then star contact |
| 3.100, 3.433, 3.967 | Rebound up the table |
| 4.233 | Eighth strike and jackpot |
| 4.300 | Magnet catches |
| 4.833 | Bell pour and steam |
| 5.967 | Next bumper, just past the shorter edit |

Use the [game sounds](docs/audio/) for a synchronized cut. `pull.mp3` and `kick.mp3` cover spring and release, `flip.mp3` the coil, `clank.mp3` and `ding.mp3` the bumpers, `toll.mp3` and `steam.mp3` the pour. See [credits and attribution](CREDITS.md) for reuse of original media.
