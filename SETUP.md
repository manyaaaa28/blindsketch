# Blind Sketch: get it running

Run every command from this folder (`Codegeist`).

## 1. Get a free Atlassian site
Go to https://go.atlassian.com/cloud-dev and sign up. Open Jira on the new site and create a project named `Shop`.
Check that Confluence and Rovo open too. Confluence is optional for the app. Rovo is needed for the agent. If your free site has no Rovo, run `forge site provision` in PowerShell for a free demo site that includes it.

## 2. Log in to Forge
1. `npm install -g @forge/cli`
2. Create an API token for the Forge app at https://id.atlassian.com (Security, API tokens).
3. `forge login`, then enter your email and the token. Never paste the token into a chat or a file here.

## 3. Register and publish the app
1. `forge register "Blind Sketch"` (this replaces the placeholder app id in `manifest.yml`)
2. `forge lint`
3. `npm run build`
4. `forge deploy`
5. `forge install` (choose Jira and your site)

If you want Confluence evidence, add the app to Confluence on the same site when Forge offers it, or run `forge install` again and choose Confluence. A page counts as evidence only if it names the ticket key, or its title shares at least two main words with the ticket title.

## 4. Check it works
1. In Jira, open **Apps, Blind Sketch**, then click **Draw now**. One line such as "I want a website for my salon" is enough. It makes a ticket and opens the drawing area.
2. Click pieces to add them, choose **Done**, then tap an answer to each question.
3. Choose **Play with sample teammates**, place a bet, then flip the ghost's purple card.
4. Tap through the decisions, then choose **Save to Jira**. A comment and the label `aligned` should appear on the ticket.
5. In Rovo, choose **Blind Sketch Guide** and ask: `Where does my team disagree on SHOP-1?`

6. On the finished ticket, choose **Make a demo site**, then **Open it**. The link works without a login until you choose **Turn off the link**.

After changing code: `npm run build`, then `forge deploy`.

## 5. Before you submit
1. `forge deploy --environment production`
2. `forge install --environment production`
3. In https://developer.atlassian.com/console choose Blind Sketch, Distribution, turn on sharing and copy the installation link.
4. Test that link in a private browser window.
