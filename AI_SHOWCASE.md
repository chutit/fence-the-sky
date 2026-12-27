# How the staff panel was built in WebStorm

Fence the Sky is a 60 second booth game. This note covers one feature, the hidden panel for the people who run the booth, and how it was built with the agent session in **WebStorm 2026.3** (Claude). I direct, the agent writes.

## The brief

> This is a small browser game in plain JavaScript. Rules are in rules.js, screens are in game.js, booth settings are in config.js.
>
> Add a hidden staff panel for the people who run the booth.
> 1. Open it by holding the version label (#ver, bottom left of the title screen) for 3 seconds. A Close button hides it.
> 2. Show four numbers for today: games finished, average score (rounded to a whole number), best score, prizes won.
> 3. Count a game only when it ends. A game with 0 points counts too. A prize counts only when BOOTH.prizeAt is above 0 and the score reaches it.
> 4. Store the numbers with the existing load() and save() helpers. Start again from zero on a new day.
> 5. Add the words in English and Vietnamese through the existing TEXT object.
> Do not change rules.js. Do not add any library. Keep everything else as it is.
> When you finish, tell me in 5 short lines what you changed and in which file.

## What the agent did

1. Read the project files.
2. Made the change in `game.js`, `index.html` and `style.css`.
3. Ran `npm test`: 12 of 12 passed.
4. Compared the folder with a copy taken just before the change. Only those three files differed.

It took under a minute from the brief to the passing tests.

![The agent's summary inside WebStorm](evidence/webstorm-agent.jpg)

## What went wrong

Right after the change, the session stopped with "Credit balance is too low". An old API key saved on the computer was taking priority over my subscription. A small project setting that ignores that key in this folder fixed it, and the same session could be continued with the brief and the history intact.

## Checking the result

The agent said plainly that it had not opened the panel in a browser. That check was done afterwards, outside WebStorm:

- holding the version label for 3 seconds opens the panel, 1.5 seconds does not, Close hides it;
- scores of 40, 90 and 0 with a prize score of 50 show 3 games, average 43, best 90, 1 prize;
- a real game that ended with 0 points was counted;
- saved numbers from an earlier day are not carried over.

## What I learned

- A short brief with clear limits (what not to touch, what to report) gives a small, easy to check change.
- Ask for a comparison with the previous version, not only for passing tests.
- Passing tests do not show that a button works. Try it in the browser.
