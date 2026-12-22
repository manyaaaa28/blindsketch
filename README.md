# 👻 Blind Sketch

![Three people say yes, the ghost says no](devpost/0-thumbnail-crazy.jpg)

**Everyone said yes. Nobody meant the same thing.** Blind Sketch shows what your team and client misunderstood before you build it, right inside Jira.

▶️ [Watch the 3-minute video](https://youtu.be/wmZDdkdpEv0)

## How it works
1. **Draw.** Everyone gets 60 seconds to sketch what they picture, in secret.
2. **Reveal.** Everyone bets on how alike the sketches are, then the cards flip. One extra card belongs to the ticket itself. It quotes the exact words everyone missed.
3. **Agree.** Settle each difference with one tap. The decision is saved in Jira.

Then one click makes a small demo page the client can open without a login, and their answer lands back in Jira.

![The reveal](devpost/2-reveal.jpg)

## What it is made of
Everything runs on Atlassian Forge, with no outside servers.

| Part | What it does |
|---|---|
| `src/core` | Round rules, sketch comparison and ticket reading. No Forge code, so it runs anywhere. |
| `src/platform.js`, `src/index.js` | Forge storage, Jira, Confluence, the web trigger and the agent's actions |
| `static/app` | The screens, in React (Forge Custom UI) |
| `manifest.yml` | Jira panel and page, web trigger, and the Rovo agent with its three actions |
| `test` | Automated tests |

The match score uses plain rules, not AI. The Rovo agent, Blind Sketch Guide, plans what a website needs and explains where a team disagreed. Its plan stays sealed until the reveal, and people make every decision.

![How it works](devpost/6-how-it-works.jpg)

## Try it on your computer
You need Node.js 22. No Atlassian account is needed for this.

```
npm install
npm --prefix static/app install
npm test
npm run preview
```

Then open http://localhost:5199/?page=home. Here the AI plan is a canned example, because Rovo only runs inside Atlassian.

To run it in your own Jira, follow [SETUP.md](SETUP.md).

Built for Codegeist 2026.
