# Testing

Last full run: 31 December 2026, on macOS with Google Chrome.

| What | Result |
| --- | --- |
| Engine tests (Vitest) | 25 of 25 pass |
| Browser tests (Playwright), desktop and phone sizes | 39 pass, 1 skipped (the keyboard test is for desktop only) |
| Automated accessibility checks (axe) | No problems found, down to 320 pixels wide |

## Does a guess ever get labelled Confirmed?

We wrote client messages and labelled what each one really says. A "guess" is a Confirmed point the label does not support. These scores are for the built-in reader, without AI.

| Messages | Guesses, first run | Confirmed points found, first run | Guesses, now | Found, now |
| --- | --- | --- | --- | --- |
| 20 labelled requests | 4 | 54 of 62 | 0 | 65 of 65 |
| 10 fresh requests | 3 | 28 of 38 | 0 | 36 of 38 |

**The first-run numbers are the fairer guide to new messages.** We fixed the reader using what these messages showed us, so the later scores are flattering.

Of the 4 guesses in the first set, 1 was a real mistake: "Teachers will send the text by Monday" was read as the project deadline. The other 3 were things the client did say and our labels had missed, so we corrected the labels. We also added one missing "unclear" label.

The labels were drafted with AI help. The messages are in `tests/data/`, so anyone can check them.

## Faults we found and fixed

- Curly apostrophes, which phones type, hid the word "don't". "We don’t need a blog" was read as a request for a blog.
- "I think we also need tickets" was Confirmed. It is now Unclear.
- "No online payment, they pay at the desk" was flagged as a contradiction.
- One button had a hidden label that did not match its text, and the phone tabs were outside the main part of the page.

## Bad days we test on purpose

- **AI:** broken, out of quota, never answering, replying with nonsense, or in the wrong format
- **Wrong AI answers:** invented quotes, the wrong topic, added words
- **Input:** empty, only spaces, too short, too long, code, emoji, and 1,500 random messages
- **Browser:** no network, damaged saved draft, saving blocked, copying blocked
- **Repeats:** refresh, second message, the same reply twice, undo
- **API:** badly formed requests, oversized requests, and too many from one visitor

## Not tested yet

- Real users. The interviews and sessions in our plan are not done.
- A screen reader.
- Safari and Firefox.
- The live Gemini service. The AI tests use a stand-in, so they need no key.
