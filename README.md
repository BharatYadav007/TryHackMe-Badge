# TryHackMe badge

[![BharatYadav007's TryHackMe badge](assets/tryhackme-badge.png)](https://tryhackme.com/p/BharatYadav007)

Use this Markdown in your GitHub profile README:

```markdown
[![TryHackMe badge](https://raw.githubusercontent.com/BharatYadav007/TryHackMe-Badge/main/assets/tryhackme-badge.png)](https://tryhackme.com/p/BharatYadav007)
```

## Refresh

GitHub Actions checks the public profile at 12:00 UTC (noon) on the first day of each month, on the default branch. You can also run **Refresh TryHackMe badge** from the **Actions** tab. The workflow commits only changed stats and keeps the previous PNG if the profile request or render fails. The avatar and design stay as configured in `index.html`.

TryHackMe can block unattended requests to its public profile endpoint. If a run reports HTTP 429 or a bot check, the workflow cannot refresh from that runner. Run `npm ci`, `npx playwright install chromium`, and `npm run refresh` on a trusted machine with normal access to the public endpoint. These commands update local files only; commit and push those files to publish them.

For a trusted private runner that can already access the endpoint normally, set the repository Actions variable `BADGE_RUNNER` to its dedicated label. Provision Chromium system dependencies first on Linux. Avoid attaching a self-hosted runner to a public repository; use the local commands above instead.

Run `npm test` to check profile parsing and the HTML update. Set `TEST_RENDER=1` to include a Chromium render test that loads the badge's public image and font assets.
