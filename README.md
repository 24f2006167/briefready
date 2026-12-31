# BriefReady

**Know what to ask before you give a price.** For freelancers and small teams who build websites and apps. Paste a client's message. BriefReady shows what they actually said, what is unclear, what is missing, and which question to ask first.

Built by Team Hack2skill for the MeetAndHack Hackathon (BuildX), Round 2.

![The BriefReady landing page](docs/images/landing.png)

![The review screen for a bakery request](docs/images/review.png)

## Run it

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. The landing page is at `/` and the app is at `/app`. **It works without any key**, using the built-in reader. To add the AI reader:

```bash
cp .env.example .env.local
```

Then put your key in `.env.local` and restart.

| Variable | Needed? | What it does |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Turns on the AI reader. It stays on the server. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite`. |

`GEMINI_BASE_URL` also exists, but only the tests use it.

For production, run `npm run build` and then `npm start`. On Vercel, import the repository and add `GEMINI_API_KEY` under Environment Variables.

## What it does

1. **Paste.** One chat or email, in English or Hinglish. The original stays on screen.
2. **Review.** Every point is Confirmed, Unclear or Missing, with the client's exact words.
3. **Ask.** Up to seven questions, starting with the one that holds up the most work.
4. **Update.** Paste the client's reply and accept the changes you agree with.
5. **Copy.** The brief as plain text or Markdown. Open points stay "To be confirmed".

Full list: [docs/FEATURES.md](docs/FEATURES.md)

## The main idea: AI suggests, our code decides

A real quote can support a false claim. From "order a cake online", an AI may conclude "online payment needed". The client never said that. So the AI only suggests points, and four fixed checks set the label:

1. **Quote:** are these words in the message?
2. **Value:** does the point add anything, or change the topic?
3. **Vague words:** does it rest on "modern", "ASAP" or "maybe"?
4. **Coverage:** which of 12 project decisions are still open?

If the AI is slow, down or out of quota, a built-in reader takes over and the screen says so. More in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tests

```bash
npm test
npm run test:e2e
```

The browser tests need Google Chrome, but no API key. Results, and what we have not tested, are in [docs/TESTING.md](docs/TESTING.md).

## More documents

- [What changed from our Round 1 plan](docs/CHANGES.md)
- [Roadmap: the next three things, and why](docs/ROADMAP.md)

## Disclosures

- **AI help:** the code, tests and documents were written with Claude Code, by Anthropic, under the team's direction.
- **AI in the product:** Google's Gemini API suggests points from the pasted text.
- **Libraries:** Next.js, React, Tailwind CSS, shadcn/ui, Base UI, Zod, Google Gen AI SDK, Lucide, Vitest, Playwright and axe-core. The project started from `create-next-app`, and basic controls such as buttons came from shadcn/ui.
- **Fonts:** Figtree and Barlow Condensed, from Google Fonts.
- **Examples:** every sample and test message is invented.
