# In the projection booth

The release ships with all its pictures, sound and film. These directions are for changing the assets or shooting a fresh trailer. Run commands at the repository root.

## Setup

Use the [game build instructions](../README.md). Media production additionally uses ImageMagick 7 with WebP and FFmpeg with libx264, libmp3lame, FLAC and AAC support. Install the development dependencies with `npm ci` and the Playwright Chromium browser with `npx playwright install chromium`. The tools write intermediate work to `.work/film/` and serve a private project path on an ephemeral loopback port while capturing. Allow about 1 GB of scratch space.

```sh
npm run media
```

That command repacks the paintings and sound, rebuilds Blood and the manifests, shoots the gallery and silent take, records the trailer, mixes and encodes both movie sizes, then verifies the outputs. It replaces the committed media in your checkout. The local sources are sufficient. The build uses no generation services.

## Change one element

| Command | Inputs and outputs |
| --- | --- |
| `node tools/art.mjs` | [PNG masters](art/) to the served full-size WebPs. [prompts.json](art/prompts.json) describes the original paintings |
| `node tools/sound.mjs` | [FLAC stems](sound/) to MP3 effects, music, voices and the in-game captions |
| `node studio/photos.mjs` | All eight gallery captures. Optional zero-based shot numbers select a subset |
| `node studio/reel.mjs` | One 213-frame silent press clip. Checks the spring, return, jackpot and pour before encoding |
| `node studio/trailer.mjs` | All 30 fps shots plus an edit list and audio event logs. Optional shot names narrow the re-shoot |
| `node studio/mix.mjs` | Conform the takes, mix at 48 kHz, write both MP4s and extract the poster. `--audio` stops after the mix |
| `node studio/captions.mjs` | [Spotting sheet](captions.mjs) to English WebVTT and a timed transcript with visual descriptions |
| `npm run build` | Refresh the engine, catalogue, upgrade feed and release metadata |
| `npm run verify` | Full decode, file integrity, caption checks, seeking and served project paths |

For example, after changing the workshop, rerun `node studio/trailer.mjs hammer wind` followed by `node studio/mix.mjs` if you already have a complete capture in `.work/film/`. The timeline in [trailer.mjs](trailer.mjs) is in frames. The caption times and mix in [mix.mjs](mix.mjs) are in seconds. If a cut changes length, adjust the spotting sheet and narration, then play the entire result.

## How the camera works

1. [Pilot](../tests/pilot.mjs) plays the shipping WebAssembly module using ordinary controls. [Scenes](scenes.mjs) serialize earned shifts with the game's save writer. The browser reloads them through its regular resume and validation path.
2. The browser automation in [clock.mjs](../tests/clock.mjs) supplies animation frames at a fixed interval. A scripted operator times key presses and clicks real menu buttons. The browser renders the same game as a player sees. Passing frames at controlled times allows the capture to run on a machine slower than real time.
3. [capture.mjs](capture.mjs) photographs the composited browser frames through Chromium. Camera pans and crops occur at capture resolution. The title is a separately animated [end card](title.html). The camera tools, observers and pilot are outside the served site.
4. The camera logs the firing times, pitch, gain and position of the cabinet's samples. The mix combines them with original score, narration, intentional accents and a dip in the brass for the answering peal. Deliverables use BT.709, 4:2:0 H.264, stereo AAC and front-loaded MP4 indexes. The collection clip has no audio stream.
5. Keep the game, shot checks and gallery descriptions together when editing. Changes to physics can change an entire take. Browser rasterization, font versions, capture hardware and encoder versions can affect pixels or encoded bytes.

The FLAC files are the editable source takes, including the separate narration phrases and instrumental score. [sound.json](sound.json) records the original direction. The optional ingest path in the audio tool documents where the excerpts came from in the original sessions. Normal production starts with the included stems.

See [CREDITS.md](../CREDITS.md) for provenance and reuse.
