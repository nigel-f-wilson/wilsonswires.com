# Claude API

A read-only way for Claude to look up clients without signing in to the admin pages
or controlling a computer, per the "Claude access" design rule in `ROADMAP.md`.

## Setup

1. Make a token: `openssl rand -base64 32`
2. Add it in Vercel as `CLAUDE_API_TOKEN` (Production), then redeploy.
3. Give the same token to Claude when you want it to use the API.

To revoke access, change or delete `CLAUDE_API_TOKEN` in Vercel and redeploy.

## Endpoints

`GET /api/clients?q=<search>` with header `Authorization: Bearer <token>`

Same substring search as the admin page; leave out `q` to list every client.

```
curl -H "Authorization: Bearer $CLAUDE_API_TOKEN" "https://wilsonswires.com/api/clients?q=burgundy"
```

Returns `{ query, count, clients: [...] }`. It cannot change anything; write access will be added
with its own, separately revocable permission when there is something to write.
