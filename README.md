# @shiprepo/cli

> Fix bugs and open pull requests from your terminal.

```bash
npm i -g @shiprepo/cli
```

## Usage

```bash
export SHIPREPO_TOKEN=sr_...   # https://cp.shiprepo.com/tokens.html

shiprepo fix https://github.com/acme/app "fix login null-check"
# queued abc123
# · clone: done
# · planner: done
# · inspector: done
# · fixer: done
# · reviewer: done
# · validator: done
# · pr: done
# PR: https://github.com/acme/app/pull/142
# done: done
```

## Commands

| Command | What it does |
|---|---|
| `shiprepo fix <repo> <prompt>`        | Run a fix task end-to-end |
| `shiprepo scaffold <brief>`            | Generate a marketing site (no repo needed) |
| `shiprepo status <id>`                 | One-shot status |
| `shiprepo stream <id>`                 | Follow logs via SSE |
| `shiprepo demo-token <email>`          | Claim a free demo token (no signup) |
| `shiprepo tokens list`                 | List your PATs |
| `shiprepo limits`                      | Your plan limits + usage |

## Try without an account

```bash
shiprepo demo-token you@company.com
# copy the sr_demo_... and:
export SHIPREPO_TOKEN=sr_demo_...
shiprepo fix https://github.com/expressjs/express "find multipart handler"
```

Demo tokens run Planner → Locator → Inspector (file-level insights) so you can see accuracy without burning credits. 2 tasks per token. Public repos only.

## Links

- Dashboard — <https://cp.shiprepo.com>
- Docs — <https://shiprepo.com/docs.html>
- API — <https://shiprepo.com/api.html>
- OpenAPI spec — <https://shiprepo.com/openapi-public.yaml>

MIT.
