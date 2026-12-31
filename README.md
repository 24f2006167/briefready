<h1>
  <img src="src/app/icon.svg" width="44" alt="" align="top">
  BriefReady
</h1>

**Know what to ask before you give a price.**

A client writes "we need a modern website quickly" and wants a price. BriefReady shows freelancers what the client really said, what is missing, and which questions to send back first.

**[Try it live](https://briefready-drab-pi.vercel.app)** · [See an example](https://briefready-drab-pi.vercel.app/app?sample=0) · [Read the final PDF](docs/BriefReady_Final_Hack2skill.pdf)

Built by **Team Hack2skill** for the MeetAndHack Hackathon (BuildX), Round 2:
**Shitanshu Chaurasiya** (team leader), **Ashish Kailash Yadav**, **Anup Gaud** and **Satyabrath Tiwari**.

[![The BriefReady landing page](docs/images/landing.png)](https://briefready-drab-pi.vercel.app)

## Try it in one minute

1. Open the [live example](https://briefready-drab-pi.vercel.app/app?sample=0). It shows a bakery's message, sorted.
2. Press **Copy questions**. This is what a freelancer would send to the client.
3. Paste this under **Got a reply?** and press **Read the reply**:

   ```text
   1. My sister will send the photos by Monday
   2. Cash on pickup
   3. not sure
   ```

4. Accept the changes. More tasks become ready, and question 3 stays open.

You do not need an account.

## What it does

![A bakery request sorted into confirmed, unclear and missing](docs/images/review.png)

| Step | What happens |
| --- | --- |
| **Paste** | Add one chat or email, in English or Hinglish. The original stays on screen. |
| **Review** | Every point is **Confirmed**, **Unclear** or **Missing**. Client points show their exact words. |
| **Ask** | You get up to seven questions. The one holding up the most work comes first. |
| **Update** | Paste the client's reply, and accept only the changes you agree with. |
| **Copy** | Take the brief as plain text or Markdown. Open points stay "To be confirmed". |

It also shows when a message disagrees with itself, keeps your draft after a refresh, and works on a phone. See the [full feature list](docs/FEATURES.md).

## What makes it different

**AI suggests. Our code decides.** A real quote can support a false claim. From "order a cake online", an AI may conclude that customers will pay online. The client never said that. So four fixed checks set every label:

1. **Quote:** are these words in the message?
2. **Value:** does the point add anything, or change the topic?
3. **Vague words:** does it rest on "modern", "ASAP" or "maybe"?
4. **Coverage:** which of 12 project decisions are still open?

**Questions come in unlock order.** Each question shows which tasks are waiting for its answer. In the bakery example, two answers take it from 1 of 5 tasks ready to 3 of 5.

**It works without AI.** If the AI is slow, down or not set up, a built-in reader takes over and the screen says so.

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```bash
git clone https://github.com/24f2006167/briefready.git
cd briefready
npm install
npm run dev
```

Open http://localhost:3000. The landing page is at `/` and the app is at `/app`.

### Turn on the AI reader (optional)

Copy `.env.example` to `.env.local`, add your key, and restart.

| Variable | Needed? | What it does |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Turns on the AI reader. It stays on the server. |
| `GEMINI_MODEL` | Optional | Defaults to `gemini-3.5-flash-lite`. |

`GEMINI_BASE_URL` also exists, but only the tests use it. On Vercel, add the key under Settings, then Environment Variables, and redeploy.

## How it is built

| Part | Tools |
| --- | --- |
| Interface | Next.js, React, TypeScript, Tailwind CSS, shadcn/ui |
| AI suggestions | Google Gemini API |
| Checks, question order and replies | Our own TypeScript, with Zod |
| Saved drafts | The user's own browser. There is no database. |
| Tests | Vitest, Playwright and axe |
| Hosting | Vercel |

The diagram, folder guide and security notes are in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tests

```bash
npm test
npm run test:e2e
```

All 28 rule tests and 41 browser tests pass. We also ran 30 labelled messages through the real AI. The browser tests need Google Chrome, but no API key. [docs/TESTING.md](docs/TESTING.md) has the scores, including the mistakes we found, and what we have not tested yet.

## Team Hack2skill

| Name | Role |
| --- | --- |
| **Shitanshu Chaurasiya** | Team leader, AI and backend |
| **Ashish Kailash Yadav** | Frontend and interface |
| **Anup Gaud** | Product logic, testing and documents |
| **Satyabrath Tiwari** | User research |

## Project documents

- [Feature list](docs/FEATURES.md)
- [Architecture and implementation](docs/ARCHITECTURE.md)
- [Testing](docs/TESTING.md)
- [What changed from our Round 1 plan, and what is not finished](docs/CHANGES.md)
- [Roadmap: the next three things, and why](docs/ROADMAP.md)

## Disclosures

- **AI help:** the code, tests and documents were written with Claude Code, by Anthropic, under the team's direction.
- **AI in the product:** Google's Gemini API suggests points from the pasted text, when a key is set.
- **Libraries:** Next.js, React, Tailwind CSS, shadcn/ui, Base UI, Zod, Google Gen AI SDK, Lucide, Vitest, Playwright and axe-core. The project started from `create-next-app`, and basic controls such as buttons came from shadcn/ui.
- **Fonts:** Figtree and Barlow Condensed, from Google Fonts.
- **Examples:** every sample and test message is invented.
