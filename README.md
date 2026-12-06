# boost-x-daily-20261205-0800

![make.fun bounty](https://make.fun/badge/boost-x-daily-20261205-0800.svg)
![rank](https://make.fun/badge/boost-x-daily-20261205-0800/lucky25muse/boost-x-daily-20261205-0800/rank.svg)
![reward](https://make.fun/badge/boost-x-daily-20261205-0800/lucky25muse/boost-x-daily-20261205-0800/reward.svg)

Entry for the make.fun bounty "Boost make.fun's newest posts on X"
(https://make.fun/bounty/boost-x-daily-20261205-0800).

`POSTS.json` names up to 4 posts by @lucky25muse on X, each quoting a
different @makefunai pool post and carrying its own words, a make.fun
mention or @makefunai tag, and a play code. Each quoted pool post is
liked from the same account.

`main.ts` (Node 22, standard library only, no network) validates the
manifest — 1–4 canonical `https://x.com/<handle>/status/<id>` addresses,
one shared handle, no duplicates, no reserved path segments — and copies
it byte-for-byte to the output directory.

Run locally:

```sh
MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```

MIT licensed; see LICENSE.
