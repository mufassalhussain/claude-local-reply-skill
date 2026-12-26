# Security and privacy

Keep the working directory on a private local disk. Only grant the operating account access to .env and state. Do not paste tokens into Claude, issues, command lines or screenshots. Never run code from an unreviewed pull request with credentials. Use fake data for tests.

The bot reads Meta account IDs, posts, comment text and author IDs through the Graph API. It sends the configured private message and optional public reply to Meta. It does not intentionally log comment bodies, tokens or recipient IDs. Logs include post IDs and outcomes. Hashed claim filenames are pseudonymous. Protect them and keep them only as long as needed to prevent duplicate contact.

If a token leaks, stop the bot, revoke the credential, review account activity and replace the token. Removing it from a file alone does not revoke access.

Report security issues privately to the repository owner through GitHub private vulnerability reporting when available. Otherwise request a private contact channel without disclosing sensitive details. Never include a live token or customer conversation.
