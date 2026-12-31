# Starbell Foundry credits and licenses

A pinball adventure by [nearbycoder](https://github.com/nearbycoder), built with OpenAI Codex.

Iona, the foundry forewoman, speaks through the brass horn. Orrin keeps the night shift. Both are original fictional characters with synthetic voices. Iona also narrates the trailer.

## Code

The original simulation, rendering, sound engine, site, tests, tools and production scripts are available under the [MIT license](LICENSE). This includes the code that assembles and animates the cabinet. The rendered images and audio have the media license below.

## Media

To the extent that nearbycoder holds rights in the original media, nearbycoder licenses that material under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/) ([license text](https://creativecommons.org/licenses/by/4.0/legalcode.en)).

This covers original artwork, illustrations, the emblem, gameplay photography, music, sound design, recorded dialogue, trailer, narration, subtitles, transcript, poster and press footage, including the source images and audio stems. The fonts and third-party components retain their own licenses. This grant makes no claim to exclusive rights in generated material.

When reusing media, credit nearbycoder, link the source and license, and identify your changes. A short credit for an unmodified asset is

> [Starbell Foundry](https://github.com/nearbycoder/starbell-foundry) by nearbycoder · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where rights apply. Art made with OpenAI ImageGen. Music, effects and voices made with Sound.

## Production record

- **Painting and art direction.** OpenAI ImageGen produced the original key art, character poses, city views, ending illustration, weathered enamel and bronze castings for this project. [Full-size originals](studio/art/) and [directions and reference relationships](studio/art/prompts.json) are included. ImageMagick packages them as WebP. The brass rails, glass, lights, mechanisms, flippers, medallions, district inlays, sparks and molten stars are drawn and animated in Canvas 2D from the running simulation.
- **Sound.** The OpenAI Sound plugin generated original instrumental music, speech and foundry sounds for the project. [Production notes](studio/sound.json) describe the sessions. [Lossless FLAC stems](studio/sound/) contain the selected takes. The [edit list](tools/sound.mjs) records cuts, gains, fades and caption text. The player combines coil and impact layers, tunes a sampled bell, spatializes hits and ducks the score under the voices. The game score includes *Sparks*, *Foundry* and *Sky*. The film has its own *Overture* and narration stems.
- **Photography and film.** The [gallery](docs/media/), [trailer](docs/media/starbell-720.mp4) and [silent press take](press/gameplay.mp4) use browser footage of the game. [Camera and edit sources](studio/) include shot selection, input timing, end card, audio mix, captions and visual transcript. The title card reuses the key art.

## Dependencies

- [Blood](https://github.com/anomalyco/blood) v0.0.28 by Anomaly compiles the simulation to freestanding WebAssembly. See the bundled [MIT license](LICENSES/Blood/LICENSE), [third-party notices](LICENSES/Blood/THIRD-PARTY-NOTICES.md) and [Unicode license](LICENSES/Blood/UNICODE-LICENSE.txt) from that toolchain.
- [Barlow](https://github.com/jpt/barlow) by Jeremy Tribby and the Barlow Project Authors, 2017. Latin weights 500, 600 and 700 from Fontsource Barlow 6.0.1, under the [SIL Open Font License 1.1](docs/fonts/Barlow-OFL.txt).
- [Cinzel](https://github.com/NDISCOVER/Cinzel) by Natanael Gama and the Cinzel Project Authors, 2020. Latin variable weight from Fontsource Variable Cinzel 6.0.0, under the [SIL Open Font License 1.1](docs/fonts/Cinzel-OFL.txt).
- Development and production tools include Node.js, Playwright, axe-core, FFmpeg and ImageMagick. Their executables and browser binaries are separate from the site. See the [dependency lockfile](package-lock.json) and [production guide](studio/README.md).

For everyone still up when the sun comes out.
