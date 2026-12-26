# Connect your accounts

This package uses the **Facebook Login** route for one Facebook Page and, optionally, its linked Instagram professional account. It uses a Page access token with graph.facebook.com. An Instagram Login token has a different setup. Personal Facebook profiles, Groups, personal Instagram accounts and unlinked Instagram accounts are outside this release.

## 1. Prepare the Page

Use an account authorized to manage the Page, messages and comments. For Instagram, switch to a professional account and connect the correct Facebook Page under linked accounts. Check that connected tools can access messages in Instagram's message controls. If you only want Instagram, the Page is still required for this login route.

## 2. Prepare a Meta app

1. Sign in at [Meta for Developers](https://developers.facebook.com/apps/) and create or select your own app. Choose the business use cases for the Page, Messenger and Instagram APIs you will use. Configure Facebook Login for access to your Page. Dashboard labels vary by app.
2. In the app's use cases or permissions panel, review the scopes below. Enable only the features you need. Use test assets and accounts with appropriate app roles during development.
3. Check the requirements for your app and intended audience under App Review. Complete any required business verification, privacy policy, data deletion instructions, Advanced Access and live-mode steps before serving the public. A successful admin test does not establish access for ordinary visitors.

| Feature | Permissions to check |
| --- | --- |
| Find Pages and read posts | `pages_show_list`, `pages_read_engagement` |
| Facebook user comments and public replies | `pages_read_user_content`, `pages_manage_engagement` |
| Facebook private replies | `pages_messaging` |
| Linked Instagram media and comments | `instagram_basic`, `instagram_manage_comments`, `pages_read_engagement` |
| Instagram messages | `instagram_manage_messages` |

Meta controls availability by app, asset, role, API version and access level. Check [Meta permissions](https://developers.facebook.com/docs/permissions/) for current requirements. This bot polls. It does not require a public callback.

## 3. Get a Page token privately

Use [Graph API Explorer](https://developers.facebook.com/tools/explorer/) with your app selected. Generate a user token for the required permissions and select the right Page in the consent screen. Use the Graph version supported by your app for each step.

Run this GET in Explorer for a linked Instagram account.

```text
me/accounts?fields=id,name,access_token,instagram_business_account
```

For Facebook only, omit `,instagram_business_account`. Choose the intended Page in `data`. Copy that entry's `id` to PAGE_ID, its `access_token` to PAGE_TOKEN and its `instagram_business_account.id` to IG_ID. For Facebook only leave IG_ID empty. Do not copy the top-level user token. Never share the result or screenshots.

Open the generated `.env` in a local editor. Set GRAPH_VERSION to your app's supported version, for example `v25.0`. Keep LIVE=false. Save the file without sending it to Claude. Never paste a token into a command, issue, prompt or repository. See [Meta's Page token walkthrough](https://www.postman.com/meta/instagram/http-request/23987686-78137ba3-2f22-4f9d-a67d-b594e7c1df01).

## 4. Connect content

Run `node bot.mjs discover` from the private bot directory. It lists up to 25 recent posts per enabled account. For an older post, use Explorer with the Page token and follow pagination on `me/published_posts?fields=id,permalink_url` or `<IG_ID>/media?fields=id,permalink`. Match the permalink, then copy the exact quoted ID. Cross-posts need separate rules.

Edit `rules.json` as described in [Operations](operations.md). Run `node bot.mjs doctor`. It checks Page identity, account linkage, post ownership and comment reads. It never sends a message.

## 5. Maintain access

Review expiration and granted permissions with [Meta's token debugger](https://developers.facebook.com/tools/debug/accesstoken/). For ongoing use follow Meta's [access token guide](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/) for an appropriate long-lived credential. Tokens can expire or be revoked. Stop the bot, rotate locally, run doctor and restart. Revoke compromised credentials immediately.

Review [Instagram APIs](https://developers.facebook.com/docs/instagram-platform/), [Messenger private replies](https://developers.facebook.com/docs/messenger-platform/send-messages/private-replies/) and [Facebook comment publishing](https://developers.facebook.com/docs/graph-api/reference/object/comments/). Only reply to a genuine request for the promised resource. Local budgets do not guarantee platform approval.
