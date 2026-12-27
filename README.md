# Fence the Sky

A 60 second touch game for event booths. Draw fences of light with your finger, turn the robot cows gold, and send them through the gate. Every full pen lifts you one floor higher: meadow, clouds, sunset, night sky, space. Every floor brings something new.

Play it: https://chutit.itch.io/fence-the-sky

## Run it

Open `index.html` in a browser. Nothing to install, no server, works offline.

Checks (Node 18 or newer): `npm test` for the rules, `npm run balance` to let robot players play 300 games per skill level.

## How to play

1. Drag to draw a fence. Three fences at a time, each lasts 6 seconds.
2. A cow that touches a fence turns around, and its collar glows gold for 4 seconds.
3. The gate opens for gold cows only.
4. Swipe over a present to get three curved fences (they throw cows at the gate) or three two-piece fences (gold lasts twice as long).

| Floor | New |
|---|---|
| 1 | presents |
| 2 | a wolf dressed as a cow: it scares the herd and takes their gold; draw a fence in its way to chase it off |
| 3 | a firefly: a cow it touches turns gold |
| 4 | a dog: it sends cows to the gate |
| 5 | storm clouds: they burn the fences they touch |

**Score = cows x 10 + floors cleared x 50 + wolves chased off x 20.** The end screen shows the sum, so anyone can check it by hand.

## Made for a booth

- **Draws people in:** a robot player keeps playing on the title screen.
- **Keeps the line moving:** one game is about a minute. After 30 seconds without a touch, the screen goes back to the demo.
- **Gives a reason to come back:** a top 5 with three letters per name, kept on the device. No emails, no accounts, no personal data.
- **Staff can reset it:** hold the "Top 5" line for 3 seconds.
- **Staff see today's numbers:** hold the version label on the title screen for 3 seconds: games finished, average score, best score, prizes won.
- **Any event can use it:** put your name, colour, game length and prize score in `config.js`.
- English and Vietnamese, sound on or off, less motion for people who ask their device for it.

## Files

| File | Job |
|---|---|
| `config.js` | booth settings, version label, share link |
| `rules.js` | the rules, with no drawing, so they can be tested |
| `game.js` | drawing, touch, sound, scores |
| `tests/` | rule tests and the balance test |

## JetBrains tools used

**WebStorm 2026.3**, using its agent session with Claude, built the hidden staff panel (`game.js`, `index.html`, `style.css`).

- The brief had five requirements, with `rules.js` off limits and no new libraries.
- The agent read the project, made the change, ran `npm test` (12 of 12 passed) and compared the folder with a copy taken before the change: only those three files differed.
- The panel was then checked in a browser: the 3 second hold, the Close button, the four numbers and the reset on a new day.

Claude wrote the code of the whole game under my direction. The staff panel is the part built inside WebStorm.

## Credits

Game, pictures and sounds are original. Font: Baloo 2, SIL Open Font License (`fonts/OFL.txt`).
Idea inspired by virtual fencing collars used on real dairy farms.
