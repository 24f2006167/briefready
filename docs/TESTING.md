# Testing

Last full run: 31 December 2026, on macOS with Google Chrome.

| What | Result |
| --- | --- |
| Engine tests (Vitest) | 28 of 28 pass |
| Browser tests (Playwright), desktop and phone sizes | 41 pass, 1 skipped (the keyboard test is for desktop only) |
| Automated accessibility checks (axe) | No problems found, down to 320 pixels wide |

## Does a guess ever get labelled Confirmed?

We wrote 30 client messages and labelled what each one really says. A mistake is a Confirmed point the client did not ask for or say. We ran all 30 through both readers. The real AI ran on the live site with `gemini-3.5-flash-lite`.

| Reader | Real mistakes we found | Mistakes now | Labelled points found now |
| --- | --- | --- | --- |
| Real Gemini AI, plus our checks | 2 | 0 | 101 of 107 |
| Built-in reader, no AI | 7 | 0 | 103 of 107 |

**The "mistakes we found" column is the fairer guide to new messages.** We fixed our rules using these messages, so the scores after that are flattering.

The AI's two mistakes were "We sell handmade bags" and "The menu is old". The first is background and the second is a complaint, but both were Confirmed as features. A new rule now stops them.

The scoring also flagged 7 points where our own label was wrong, because the client did say them. We corrected those labels. The labels were drafted with AI help.

The messages and Gemini's saved answers are in `tests/data/`. `npm test` scores them again, without needing a key.

## Faults we found and fixed

- The live Gemini service rejected our first request format, and our stand-in had not caught it. We fixed the format and made the stand-in stricter.
- Curly apostrophes, which phones type, hid the word "don't". "We don’t need a blog" was read as a request for a blog.
- "I think we also need tickets" was Confirmed. It is now Unclear.
- "No online payment, they pay at the desk" was flagged as a contradiction.
- One button had a hidden label that did not match its text, and the phone tabs were outside the main part of the page.

## Bad days we test on purpose

- **AI:** broken, busy, out of quota, never answering, replying with nonsense, or in the wrong format
- **Wrong AI answers:** invented quotes, the wrong topic, added words
- **Input:** empty, only spaces, too short, too long, code, emoji, and 1,500 random messages
- **Browser:** no network, damaged saved draft, saving blocked, copying blocked
- **Repeats:** refresh, second message, the same reply twice, undo
- **API:** badly formed requests, oversized requests, and too many from one visitor

## Not tested yet

- Real users. The interviews and sessions in our plan are not done.
- A screen reader.
- Safari and Firefox.

## Good to know

- An AI review took 1 to 8 seconds in our runs. After 12 seconds the built-in reader takes over.
- Google's free plan has its own limits. In a burst of 30 messages it refused one and was busy for another. The app switched to the built-in reader both times, and now tries once more when Google is busy.
