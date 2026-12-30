# Hosting and supported devices

Type: grilling
Status: resolved
Map: [Luke's Island](../map.md)

## Question

How is the game delivered from its host, and which phones and tablets must it run on?

**Already decided by Paul (30 December 2026):** a public GitHub repo, served from GitHub Pages. It provides HTTPS and can serve a service worker file. Published site limit is 1 GB, with a soft bandwidth limit of 100 GB a month ([GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)).

**Also decided by Paul (30 December 2026):** the game goes live without full phone testing, so that beta testers can try it on their own phones.

[Single-file and phone browser limits](01-single-file-and-phone-browser-limits.md) conflicts with the settled "one HTML file, working offline" constraint on iPhone and iPad. Must settle:

- **Delivery:** accept a proposed rewording? "One self-contained HTML game file. Desktop players can open it directly. Phones and tablets use a hosted copy, with a small service worker file beside it for offline play."
- **Offline on touch devices:** is it needed at all? If not, the second file is unnecessary.
- **Publishing:** how the built file reaches GitHub Pages. What may be public is settled in the map's Notes.
- **Devices:** which exact phones and tablets will Paul and Luke test on? An iPad ran the [greybox](03-walkable-greybox-of-lukes-map.md) smoothly, even with "Heavy" scenery; no phone, and no 15-minute iPad session, has been tested.
- **Beta:** who the testers are, how they report problems, and what they are told about phones being untested.
- **Saves:** is a copy-and-paste save code worth having as a backup?

## Answer

Decided by Claude while building, 30 December 2026, because Paul asked for sensible decisions. Paul and Luke have not yet played it, so treat these as assumptions to confirm.

- **Delivery:** one HTML file. Desktop players can open it directly; phones and tablets use the hosted copy.
- **Offline on touch devices:** not offered. There is no service worker.
- **Publishing:** [a workflow](../../../.github/workflows/pages.yml) tests, builds and publishes on every push to `main`. The repo is [phaakma/lukes-island](https://github.com/phaakma/lukes-island) and the game is at <https://phaakma.github.io/lukes-island/>.
- **Saves:** kept on the device. No save code.
- **Beta:** the README says phones and tablets are not fully tested.

**Still open:** which phones and tablets Paul and Luke will test, and how testers report problems.
