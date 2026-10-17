# cfw-mirror

## Configuration

Everything site-specific is a **secret**. Generic behavior flags are **vars** in [wrangler.toml](wrangler.toml) (gitignored; copy it from [wrangler.example.toml](wrangler.example.toml)).

| Variable                     | Kind   | Required | Default | Description                                       |
| ---------------------------- | ------ | -------- | ------- | ------------------------------------------------- |
| `TARGET_ORIGIN`              | secret | yes      | —       | Bare origin to mirror, e.g. `https://example.com` |
| `START_PATH`                 | secret | no       | `/`     | Path that `/` redirects to                        |
| `REFERER`                    | secret | no       | —       | `Referer` header sent to the target               |
| `INJECTION_HTML`             | secret | no       | —       | HTML appended before `</body>` of proxied pages   |
| `ENABLE_CORS`                | var    | no       | off     | Enable CORS headers + preflight handling          |
| `ACCESS_CONTROL_ORIGIN`      | var    | no       | `*`     | Value for `Access-Control-Allow-Origin`           |
| `ENABLE_HTML_INJECTION`      | var    | no       | off     | Inject `INJECTION_HTML` into HTML responses       |
| `ENABLE_CONTENT_REPLACEMENT` | var    | no       | off     | Replace target-origin strings in text bodies      |
| `REMOVE_SECURITY_HEADERS`    | var    | no       | off     | Strip CSP / `Clear-Site-Data` from responses      |

Boolean vars accept `"true"` / `"false"` and are trimmed and case-insensitive.

HTML injection:

```sh
cp inject.example.html inject.html   # then edit (file is gitignored)
bun run config:upload
```