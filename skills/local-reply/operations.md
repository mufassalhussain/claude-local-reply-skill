# Configure and operate the bot

Run commands inside the private folder created by init.mjs. Use Node.js 24. Keep the terminal in this directory because the bot reads its configuration from the current directory.

## Understand the files

| File | Purpose |
| --- | --- |
| `.env` | Local Page token, IDs, API version and LIVE flag |
| `rules.json` | Per-post rules and shared limits |
| `state/` | Hashed launch markers, attempted recipients and rolling attempt timestamps |
| `bot.mjs` and `engine.mjs` | Runner, validation, matching and delivery |
| `test.mjs` | Offline tests using fake posts and temporary state |

## Preview a rule

```sh
node bot.mjs preview instagram 18000000000000001 "GUIDE please"
node bot.mjs preview facebook 123456789_987654321 "checklist!"
node bot.mjs preview instagram 18000000000000001 "guidelines"
node bot.mjs preview instagram 18000000000000001 "STOP GUIDE"
```

The first two match the demo. The last two should print `No match`. Preview is format-only and uses neither the token nor live state.

## Edit rules

Open `rules.json` in your private directory. [Full example](template/rules.example.json). The object below belongs inside the `rules` array.

```json
{
  "platform": "instagram",
  "post": "18000000000000001",
  "keywords": ["GUIDE", "NOTES"],
  "name": "application workbook",
  "link": "https://example.org/workbook",
  "message": "Thanks for commenting {keyword}! Here’s your {name} {link}",
  "publicReply": true
}
```

- Replace the example URL and ID. Preserve link fragments, spelling and case. Use `facebook` and a quoted `PAGEID_POSTID` from published_posts for a Page post. Instagram uses a quoted numeric ID. Never use a Reel shortcode.
- Use specific single-word keywords and add aliases deliberately. Matching ignores case, normalizes Unicode and treats punctuation as boundaries. The earliest matching token wins. A keyword may appear on different posts. Avoid everyday words that would trigger on questions. STOP, CANCEL or UNSUBSCRIBE suppress that particular comment.
- Private templates require `{link}`. Optional `{name}` and `{keyword}` refer to the rule and matched alias. Keep public lines generic. Choose `publicReply: false` for private delivery alone.
- `hourlyLimit` and `dailyLimit` cap attempts across both platforms. Defaults are 12 and 60. Each private or public POST consumes one attempt. These are local settings, not quotas from Meta. Use lower limits for a pilot. Avoid running overlapping automations on the same post.
- Stop before making changes. Back up rules.json and state privately. Run `node bot.mjs check` and preview both a match and a nonmatch with your real post ID. Restart to load edits.

## Start and stop

```sh
node bot.mjs discover
node bot.mjs doctor
node bot.mjs once
```

These are read-only API operations. `once` simulates eligible matches from recent comments, without writing claims. It does not confirm send permissions or check every reply thread. `doctor` reads account and post ownership and comment listings.

**Foreground** — run `node bot.mjs run`. Stop with Ctrl+C. Closing the terminal ends the process. Set LIVE=false for continuous previews or LIVE=true for approved live operation.

**Docker Compose** — start Docker, then run the following in the same private directory. No Node installation is needed inside the container beyond the supplied image.

```sh
docker compose config --quiet
docker compose up -d
docker compose ps
docker compose logs --tail 30 bot
```

Stop with `docker compose down`. To pick up edits use `docker compose up -d --force-recreate` after stopping. The container stops on errors and stays stopped after a reboot. Start it again after reviewing its logs. Do not run the foreground version at the same time. Do not print expanded Compose config or attach private logs to issues.

## Verify a live pilot

1. Wait for `LIVE` and `Poll complete`. From an authorized second account, leave a fresh keyword on the configured post. Keep your own account out of the test.
2. Allow a full minute plus API time. Look for `dm_attempt`, `dm_sent` and, if enabled, `public_sent`. Check the private inbox and Requests. Confirm that the public reply contains no resource link.
3. A repeated comment from the same account on that post should cause no further send. Repeat the pilot separately on each platform. Stop if anything is unexpected.

## Diagnose before retrying

| Observation | What to do |
| --- | --- |
| `Page token identity mismatch` | Use the Page token for PAGE_ID. Recheck [Meta setup](meta.md). |
| Code 190, 10 or 200 | Inspect token validity, Page tasks, app mode, permissions and review status. Correct access before restarting. |
| Rate limit or restriction | Stop. Follow the platform's guidance and wait for recovery. Avoid repeated requests. |
| No comment logged | Check the correct post, API visibility, author ID, timestamp and entire keyword. Compare with notifications. Do not guess recipients when a comment is invisible. |
| `skip_existing_reply` | At least one reply exists or an empty thread could not be established. Inspect manually. |
| `dm_attempt` without `dm_sent` | Delivery is uncertain. Inspect the inbox. The claim persists even after an error so a restart will not send twice. |
| `dm_sent` without `public_sent` | Check the public toggle, thread, budget and comment permissions. Do not resend the DM. |
| `limit` or `public_limit` | The runner stops at the configured budget. Review timestamps and wait for capacity before restarting. Missed public replies are not retried. |
| Page limit reached | Only the first 150 returned comments are inspected. Busy posts may need a different ingestion design. |
| File or network error | Check the working directory, write access to state, JSON syntax, Node version and internet connection. The bot stops on API or network errors. |

A post's first live timestamp persists by account and post. Comments from downtime can be processed for up to 6.5 days within the scan window. Changing keywords on a previously monitored post can match previously unmatched comments in that window. Hashed claims are kept for the life of that installation. Never delete state to retry.

## Update or remove

Update the Claude plugin separately. For a runtime update, generate a fresh directory, compare changes and run its tests. Stop the old runner. Migrate your private .env, rules.json and **entire state directory** locally. Check access and start exactly one copy. To retire the bot, stop it, revoke its access and remove its private data according to your retention policy.
