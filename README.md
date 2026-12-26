# Claude Local Reply Skill

**Turn a keyword comment into a private resource delivery on Instagram and Facebook Pages.** A Claude Code skill walks you through local installation, account connection, keyword rules, previews and launch. Your computer runs the bot.

[Install](#install) · [Connect Meta](skills/local-reply/meta.md) · [Configure and run](skills/local-reply/operations.md) · [Skill source](skills/local-reply/SKILL.md)

## What a follower sees

| Step | Example |
| --- | --- |
| Someone comments on a selected Reel | “GUIDE please!” |
| They receive a private message | “Thanks for asking! Here’s the starter checklist you requested. https://example.org/guide” |
| After the API accepts the message | “Just sent you a DM 😊” |

Choose your own keywords, links, message templates and public reply variations. A private message contains the link. A public reply never needs it. You can switch public replies off per rule.

## Install

Start Claude Code in a private working folder. Paste this request.

```text
Install https://github.com/mufassalhussain/claude-local-reply-skill as a Claude Code plugin.
Start the local-reply setup skill. Create a separate reply-bot folder, run
the offline tests, then guide me through connecting my accounts one step
at a time. Keep my token out of chat. Stay in preview until I approve.
```

Or enter these commands one at a time in Claude Code.

```text
/plugin marketplace add mufassalhussain/claude-local-reply-skill
/plugin install local-reply@local-reply-tools
/reload-plugins
/local-reply:local-reply setup
```

If the command is missing, start a fresh Claude Code session and check `/plugin`. For project-only use, clone the repository and copy the full `skills/local-reply` folder into your project's `.claude/skills/`. Invoke the project copy with `/local-reply setup`. Choose one installation method. [Claude Code plugin installation](https://code.claude.com/docs/en/plugins/install)

## Try it without an account

With Git and [Node.js 24 LTS](https://nodejs.org/en/download) installed, run these commands in PowerShell, macOS Terminal or a Linux shell. No npm packages are required.

```sh
git clone https://github.com/mufassalhussain/claude-local-reply-skill.git
node claude-local-reply-skill/skills/local-reply/init.mjs reply-bot
cd reply-bot
node --test test.mjs
node bot.mjs check
node bot.mjs preview instagram 18000000000000001 "Guide please!"
node bot.mjs preview facebook 123456789_987654321 CHECKLIST
```

Both previews should show a private message and a sample public reply. Nothing is sent. The installer refuses to overwrite an existing folder.

## From preview to live

1. **Connect your accounts.** Follow the [Meta walkthrough](skills/local-reply/meta.md). You need a Facebook Page, a Meta developer app and the appropriate permissions. For Instagram, link a professional account to the Page. Only the account owner can grant access.
2. **Choose your posts.** Run `node bot.mjs discover`. Replace both sample rules with your own real post IDs, keywords and URLs. Delete any unused examples.
3. **Verify access.** Run `node bot.mjs check`, `node bot.mjs doctor` and `node bot.mjs once`. These commands cannot publish. Inspect the preview copy first.
4. **Go live deliberately.** Set `LIVE=true` locally, then run `node bot.mjs run` or `docker compose up -d` from the private folder. Use one runner. Keep the computer awake and online.
5. **Test one new comment.** Use a second eligible account after the first live poll. Confirm the private message and the public reply. See [verification and stop commands](skills/local-reply/operations.md#start-and-stop).

## Ask Claude

Use `/local-reply:local-reply` followed by any of these instructions.

| Task | What to ask |
| --- | --- |
| Connect | “Help me connect just my Facebook Page and check read access.” |
| Configure | “Use GUIDE and NOTES on this Reel. Send my worksheet URL privately and thank the commenter.” |
| Preview | “Show what happens for GUIDE, guidelines and STOP GUIDE.” |
| Launch | “Start the approved rules in Docker and verify the first poll.” |
| Diagnose | “A comment is missing. Check visibility and duplicate history without sending again.” |
| Stop | “Stop this bot and show me how to resume safely.” |

## Scope and privacy

- This release monitors **top-level comments** on selected Instagram posts or Reels and Facebook Page posts. It does not automate general inbox chat, nested comments, story replies, personal profiles or follower verification.
- One private attempt per author per post across all its keywords. Existing comment replies suppress delivery. A missing author ID or ambiguous send result is skipped for safety. An accepted message does not prove receipt.
- Each poll checks up to three pages of 50 comments per post. Instagram and Facebook may omit comments. The first live start excludes earlier comments. Later restarts can catch recent downtime. No automatic bulk replay.
- Node runs locally with outbound Graph API calls. No inbound port, hosted dashboard or public tunnel is needed. Claude guides setup and can be closed once Docker is running.
- The private folder contains your token, rules and deduplication records. Keep it out of source control and cloud-shared folders. Read [security guidance](SECURITY.md) before going live.
- The included tests simulate API responses. Real delivery depends on your app's permissions, current Meta policies and the recipient. Confirm each platform with a controlled live test.

## Repository map

| Path | Purpose |
| --- | --- |
| [Skill instructions](skills/local-reply/SKILL.md) | Claude's setup and operating procedure |
| [Installer](skills/local-reply/init.mjs) | Creates a separate working copy |
| [Runtime](skills/local-reply/template/) | Node source, Docker Compose, examples and tests |
| [Operations](skills/local-reply/operations.md) | Rules, monitoring, troubleshooting and upgrades |
| [Offline CI](.github/workflows/test.yml) | Runs without credentials on pushes and pull requests |
