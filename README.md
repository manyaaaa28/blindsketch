# 👻 Blind Sketch

![Three people say yes, the ghost says no](devpost/0-thumbnail-crazy.jpg)

**Everyone said yes. Nobody meant the same thing.** Blind Sketch shows what your team and client misunderstood before you build it, right inside Jira.

🚀 **[Install Blind Sketch in Jira](https://developer.atlassian.com/console/install/abd77ef9-4b4b-4ff0-824e-229e701b7792?signature=AYABeJwtzMpKJdZyzO64AtWQt7YAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucB2YKVmKwjG%2BFGpQxjcz6mVgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDAzeP9pzST5r7mm%2FRgIBEIA7l1WgmN%2FoOgtV%2BLOYt7aAVippcrcRPO23rYMQddyI3fOLi%2Fv4dQZAaVi0wSVHiytxOzhfcAUDwUMahXYAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgH1iZg5t7qtk7ILwF3nZCz2AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMa9RduWvOxY%2BKJEifAgEQgDviaZhYicx2TXfI6%2FY%2FObM9a6QqW4NGK6RzOcU704nXwiIIlWRSwIgcA%2F444iMbDBi4L5%2FXfM3wDfuSbAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAbZ8zGERrBG8fAELUwd1s0EAAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAy0OsxFSI4IL2qEzjUCARCAOwsqHNO81HLAJU9kCCXoTiIWyLj56PybTj5%2FhP9v77nVg2jHtmpAcUsCHDYlCh%2FygKOVUiwdYtMOu4tiAgAAAAAMAAAQAAAAAAAAAAAAAAAAAK7HaBcW48ozuJomKdgYMnn%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADLQwIlYqWD4ly3d%2BKPLVZbhBIFXIrEmmRk2Fkxidfw69GtImd55I1ovKM9wsV%2BGWjhRlwjdlxQJlU6WlYtdLpJZiTE%3D&product=jira&product=confluence)**

▶️ [Watch the 3-minute video](https://youtu.be/wmZDdkdpEv0)

## Try it in 2 minutes
1. Open the install link above, choose your Jira site and install. You need to be an admin of that site.
2. In Jira, open **Apps**, then **Blind Sketch**.
3. Type `I want a website for my hot dog shop. No login please.` and choose **Draw now**.
4. Add a few pieces, including **Login**, then choose **Done** and answer the questions.
5. Choose **Play with sample teammates**, place a bet, then flip the ghost's card.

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
