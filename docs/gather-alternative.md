# Open source Gather alternatives

Tilework, WorkAdventure, SkyOffice and Open Office For All are virtual offices you can run on your own server instead of paying for Gather. **WorkAdventure** is the most established. **Tilework** is the one to look at if you want the full source under a plain AGPL-3.0 licence, a small server footprint and media through a self-hosted LiveKit server. If you need a finished product with support, stay on **Gather**.

This page is written by the Tilework project, so read it as an interested party's comparison. The facts about other products come from their own pages, linked below, and were checked on 25 December 2026.

## Comparison

| Product | Licence | Self-hosting | Price | Audio and video |
| --- | --- | --- | --- | --- |
| **Tilework** | AGPL-3.0 | Docker Compose | free, plus your server | LiveKit media server |
| **Gather** | proprietary | no public option found | $12 per member a month billed yearly, or $15 monthly; 30-day trial, no free plan | managed by Gather |
| **WorkAdventure** | AGPL-3.0 with the Commons Clause | Docker Compose or Helm | free to self-host; paid hosted and premium versions | peer-to-peer for small groups, LiveKit above that |
| **SkyOffice** | MIT | from source | free, plus your server | peer-to-peer (PeerJS) |
| **Open Office For All** | MIT | Docker Compose | free, plus your server | WebRTC, optional LiveKit for meeting rooms |

What the table does not show:

- **Tilework** is alpha. The administration panel (members, invites, roles, activity log) and the map editor are part of the open source version.
- **WorkAdventure** is established, with thousands of GitHub stars. By its own account the Commons Clause means its licence is not OSI compliant, and the free self-hosted version does not include the administration dashboard.
- **SkyOffice** had its last code push in December 2025 and does not support mobile browsers.
- **Open Office For All** is a young project with an admin role, channels and a shared calendar.

Sources: [WorkAdventure on its open source version](https://workadventu.re/open-source/) and its [repository](https://github.com/workadventure/workadventure), [SkyOffice](https://github.com/kevinshen56714/SkyOffice), [Open Office For All](https://github.com/VictorSandovalDev/OpenOfficeForAll), [Gather pricing](https://www.gather.town/pricing) and [Gather on its plans](https://www.gather.town/blog/cosmos-alternative). We have not benchmarked the other products.

## When Tilework fits

- You want the office, its chat and its media on a machine you control.
- You want every feature in the open source version, including the member list, invites, roles, the activity log and the map editor.
- You have a small server. The [public demo](https://office.152-67-49-137.sslip.io) runs on a free virtual machine with 1 GB of RAM.
- You like the original pixel-art map where a call starts when you walk up to someone.

## When something else fits better

- **You need proven capacity or support:** Tilework is alpha and [does not claim a number of users yet](benchmark-results.md). Gather and WorkAdventure sell hosted services.
- **You need calendar or chat integrations:** Tilework has none today.
- **Your network blocks UDP:** Tilework's TURN setup for such networks [has not been tested](status.md).
- **You need a permissive licence:** SkyOffice and Open Office For All are MIT.

## What does moving from Gather to Tilework involve?

There is no importer: maps, members and chat history do not move over. You [install Tilework](../deploy/README.md) on a server with two DNS names, open the first administrator invite, draw your office in the built-in map editor and send invite links to your team. People join from the browser with a name and an avatar.

## Is Tilework affiliated with Gather?

No. It is an independent project that shares no code, maps, sprites or branding with Gather or with any other product on this page. Names belong to their owners.

## See also

- [Overview](overview.md): what Tilework is and how it works.
- [FAQ](faq.md): cost, privacy, capacity and browsers.
- [Self-hosting](../deploy/README.md): the production install.
