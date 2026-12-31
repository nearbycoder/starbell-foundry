# Testing Starbell Foundry

The test players use the freestanding game module in [docs/play](docs/play/). They read the playfield, press buttons and spend earned ingots. The game has no developer console or production test mode. Progression times measure the simulation clock.

## Reproduce the checks

Follow the [toolchain setup](README.md#rebuild-from-source) first. Run these from the project root.

```sh
npm ci
npx playwright install chromium firefox webkit
WATCH=1 npm run qa
npm run profile
```

`WATCH=1` lets the film run for its full 46.4 seconds in Chromium. The other engines start the movie, show its timed text and seek. To record the balance runs as JSON, set `REPORT` to a writable filename when running `npm run pace`. `node tests/pacing.mjs 12` doubles the number of seeds per build and skill. The local server chooses its own port and uses the same project subdirectory as Pages.

Check a deployed copy from the corresponding checkout with

```sh
export SITE=https://nearbycoder.github.io/starbell-foundry/
npm run verify
npm run qa:ui
WATCH=1 npm run qa:browser
npm run qa:campaign
```

## Simulation and saves

Release checks on Linux with Blood 0.0.28 and Node 26 passed the 23 native tests, compiler check, lint and 16 Node tests. The ABI check found a 6,808-byte table and zero host imports. Simulation runs at 240 steps per second.

- [Native scenarios](src/features.blood) isolate effects and interactions across the 96 named parts and eight repeatable tracks. [Machine tests](tests/machine.test.mjs) check the catalogue against the upgrade feed, voluntary purchases, prices, rigging, refunds, concert input, remixes and trial previews. The preview runs on a copy of the machine.
- A sweep of 1,000 drag positions on each of the three opening layouts, with aim assist on and off, checked that every release pays ore and ingots from a real bumper within one second. Other checks cover a quick tap, the skill band, a saved ball, nudge timing, matched aim lines and deterministic replay.
- [Storage tests](tests/saves.test.mjs) round-trip live positions during campaigns, including moving targets and multiball. They reject corrupt files, unknown versions, incorrect checksums and invalid simulation states even with recalculated checksums. Offline tests compare the hammer with normal workshop production and check both time caps, depleted ore and clock rollback.
- Browser checks include export, import preview, restore, blocked storage, accidental resets, two open tabs, hiding the document, returning with a production recap and a corrupt primary save. [A restricted-browser test](tests/restricted.mjs) denies storage, gamepad and Web Audio access at the same time, checks captions and first-party requests and validates an exported shift.

## Balance

[The pilot](tests/pilot.mjs) makes fallible decisions 30 times per second. The practiced pilot uses the position and direction of moving stars, switches routes and times nudges. The novice pilot samples every 200 ms, misses some returns, sometimes flips both sides and shops less often. The steam pilot leaves the playfield to the mechanism once the auto-flippers are fitted, then takes back control for the concert. No time-away credit is used.

[Campaign checks](tests/pacing.mjs) ran six seeds for each of four purchase plans at both skill levels. All 48 runs finished all six orders and the thirteen-note concert. These are medians in minutes of active game time. Reading, choosing and pausing can add substantial time for a person.

| Build | Practiced | Novice | Distinct fittings at the ending |
| --- | ---: | ---: | ---: |
| Steam and Clockwork | 22.04 | 27.40 | 53 |
| Heat and splits | 18.40 | 26.65 | 53–54 |
| Deliberate banking | 22.00 | 27.37 | 53–54 |
| Orbits and chimes | 23.30 | 27.97 | 54 |

- The first hammer took 11.33–31.47 seconds for the practiced pilot and 14.07–35.07 for the novice. When prioritizing Clockwork, the auto-flippers arrived at 35.60–63.30 and 62.13–97.30 seconds respectively. Other paths spend the money elsewhere first.
- Three specialist benches limited each first campaign. Heat finished this particular first campaign fastest. Banking finished the first encore fastest in the follow-up sample. After the ending, the orbit build had the shortest median time to fit the remaining parts. The fastest route depends on the objective and the operator.
- Another 16 campaigns finished with aim assist off and zero Clockwork purchases. A separate set of 12 encores ran all three difficulty levels. The pilots completed 432 remix contracts, including all six for every ending build and fresh runs after fitting all 96 parts.
- The [endurance run](tests/endurance.mjs) tested all 144 combinations of district, original or remix rules, layout and drive in Free Forge. It exercised 3,312 save checks across 17,280 simulated seconds, including four-star play and the transition back to the concert.
- In [the long run](tests/mastery.mjs), a Clockwork build reached 50 ranks in each of the eight tracks in 121 simulated minutes from a fresh game. The 400 ranks cost 99,952,000 ingots. A full refund returned 102,281,506 ingots including the original parts. Training and seals are optional.

## Interface and media

- The real-time browser checks used Playwright with Chromium 161, Firefox 162 and WebKit 27.2. They cover gesture-unlocked audio, captions, separate volume settings, music under speech, flippers, pause, resume, gallery, tutorial, trailer and the chime lock. The controller checks include focus, disconnect and an unavailable gamepad API.
- [End-to-end runs](tests/playthrough.mjs) used mouse, keyboard, simulated standard gamepad, emulated phone touch at 390 × 844 and emulated tablet touch at 820 × 1180. Each Chromium run used the real menus to buy 44 fittings, rig a layout, cast six bells, play the concert, reach credits and start a remix. Scripted animation frames accelerate long stretches of automated play. Separate gesture checks exercise independent fingers, spring dragging and fast taps.
- [A 320 × 568 touch run](tests/workshop.mjs) bought all 96 fittings, inspected 104 illustrated previews including 58 numerical comparisons, ordered 40 training ranks and refunded a specialist branch. Layout checks covered 50 viewport sizes × 11 game views and 17 homepage layouts. [Axe-core](tests/a11y.mjs) reported no violations in the selected rules across 32 views, including visible label and accessible name agreement.
- [Frame samples](tests/performance.mjs) on a busy three-star table over six seconds measured 60.0 fps in headless Chromium at 1440 × 900 @1x, 390 × 844 @3x and 820 × 1180 @2x in an isolated run. The 95th percentile of main-thread work in the game frame was 2.7, 2.0 and 2.0 ms respectively. A desktop sample that overlapped video encoding averaged 50.5 fps. Host load and graphics acceleration affect these numbers.
- At fourfold CPU throttling in Chromium, the phone and tablet views initially dropped to about 11 fps during the test suite. In isolation they ran at 23.8 and 23.3 fps. With adaptive resolution enabled, isolated samples at the same throttle reached 40.9 and 40.7 fps. After tuning the threshold for intermittent late frames, a further run measured 47.7 and 42.4 fps. Timing varies with host load. Use `RATE=4 npm run profile` to try this. [A separate test](tests/quality.mjs) compares every byte of the machine at equal times with different frame rates and checks that the controls stay in place while the rendering buffer changes size.
- [Release checks](tests/release.mjs) decode both fast-start H.264/AAC movies and the silent 213-frame press take to the end. They validate dimensions, formats, caption timings, transcript agreement, metadata, project paths, MIME types, byte ranges and exact responses for 89 public files. The 17 English cues use up to two lines and peak at 18.2 characters per second. Chromium played through the 1,392-frame trailer with the English track showing.

## Limits

These are repeatable engineering tests. Browser touch and gamepad input were simulated. The phone and tablet sizes use the host CPU and GPU. A physical touchscreen, gamepad, mobile audio route and assistive technology were not tested here. Automated accessibility scans cover only the rules they can evaluate. The pinball action depends on tracking a moving star visually. The simulation benchmarks describe the scripted operators and have no claim to represent the distribution of human play times.
