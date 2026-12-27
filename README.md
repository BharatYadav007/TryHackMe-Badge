# TryHackMe badge

[![BharatYadav007's TryHackMe badge](assets/tryhackme-badge.png)](https://tryhackme.com/p/BharatYadav007)

Use this Markdown in your GitHub profile README:

```markdown
[![TryHackMe badge](https://raw.githubusercontent.com/BharatYadav007/TryHackMe-Badge/main/assets/tryhackme-badge.png)](https://tryhackme.com/p/BharatYadav007)
```

## Refresh

Copy your level, highest league, completed rooms, and earned badges from your [TryHackMe profile](https://tryhackme.com/p/BharatYadav007). In GitHub, open **Actions > Refresh TryHackMe badge > Run workflow**, select the default branch, and enter those values. Enter the level in decimal (for example, `10` for `0xA`) and choose a league from the dropdown: [Bronze, Silver, Gold, Platinum, Sapphire, Ruby, or Diamond](https://help.tryhackme.com/en/articles/10517530-how-leagues-work).

The workflow does not fetch your profile or run on a schedule. TryHackMe blocked the automated profile request with HTTP 429. The manual workflow commits only changed stats and keeps the previous PNG if validation or rendering fails. The avatar and design stay as configured in `index.html`.

Run `npm test` to check input validation and the HTML update. Set `TEST_RENDER=1` to include a Chromium render test that loads the badge's public image and font assets.
