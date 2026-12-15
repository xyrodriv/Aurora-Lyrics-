# Aurora Lyrics Privacy Policy

**Last updated:** 14 December 2026

Aurora Lyrics is a browser extension for YouTube Music. This document explains what it does with your information.

**The short version:** the extension requires no account and runs no analytics. The website uses Cloudflare analytics as described under [This website](#this-website). Aurora Lyrics reads a small public announcement feed, sends the current track's metadata to lyric services, uses the Spicy Lyrics SDK for community lyrics, and sends one view report when an Aurora Community sync starts. The SDK's verification frame is remote and performs a Cloudflare Turnstile human check; that is described under [What is transmitted, and to whom](#what-is-transmitted-and-to-whom). Makers may optionally sign in on the website with Discord to customise their public profile; that sign-in is described under [This website](#this-website). The optional community-offset feature shares a timing value and an optional display name; it is described under [Community offsets](#community-offsets).

## What we collect

The extension runs no analytics and requires no account. The optional community-offset feature can store a display name you type and a random owner token on your device; no Aurora account is created. Aurora Lyrics has no crash reporting and no user accounts. The announcement relay stores only the announcement text you see in the app; it does not receive anything about you. Aurora Community lyric lookups send the current YouTube video ID and nothing else about you. Spicy Lyrics lookups send the track metadata described below and use the Spicy SDK's verification frame. When an Aurora Community-synced track starts playing, the extension sends one report containing that upload's id so its public profile can count the view. There is no account, install id, or other track metadata in that report.

## Community uploads

Using `/upload-ttml` in the Aurora Lyrics Discord server is optional. The bot sends your Discord user ID, display name, and avatar URL to the Aurora Community API along with the TTML file and track link. Approved uploads display your display name and avatar publicly in the lyrics panel, and may appear on a public maker profile with the aggregate views for each synced track. A maker may also sign in to add optional social links and choose a profile background; those details are public. Staff can remove an upload; ask in Discord if you want one taken down. Do not upload lyrics or a sync you do not have permission to share.

## Lyric requests

When you open the lyric request dialog, the extension checks whether the track has already been requested. It sends the Aurora Community API the YouTube video ID, track duration and type, lyric provider, timing quality, and a random ID generated in your browser. This status check happens before you confirm. It does not post a request.

If you send or support a request, the API records your vote with the video ID, time, a hash of the browser ID to prevent duplicate votes, and a hash of your IP address to limit abuse. The API can look up the track on YouTube. The Aurora Lyrics Discord server shows the track details, link, lyric availability and listener count. The public request does not show your name, browser ID or IP address.

## Community offsets

In the Sync tab you can share one lyric-timing offset for the current YouTube video and playback mode. Posting sends the YouTube video id, mode, offset value, and optional title, artist, and display name to the Aurora Community API. The display name is capped at 24 characters, defaults to Anonymous, and is shown publicly next to the offset; it is not verified and creates no account. The API stores the offset and a salted hash of a random owner token. The raw owner token is returned once and kept only in your browser's localStorage so this browser can Undo the post. A shared offset is public and is applied to other listeners' tracks when they load the same video.

Anyone can report a shared offset from the extension. A report sends the offset id, an optional reason you type, and a salted SHA-256 hash of your IP address to the Aurora Community API; the raw IP is not stored. The report is mirrored into the Aurora Lyrics Discord moderation channel with the offset's public details (track, mode, value, display name, and id) so a moderator can Keep or Delete it. Discord receives that message, as it would any message in that server. Keep leaves the offset active; Delete removes it.

## What is stored on your device

Aurora Lyrics stores data locally with `chrome.storage.local` and with the YouTube Music page's localStorage. It never uses `chrome.storage.sync`.

`chrome.storage.local` holds:

- Your add-on settings and preferences, including YouTube Music player preferences.
- Which announcements you have seen or dismissed.
- A cache of fetched lyrics, so tracks you have already played do not need to be looked up again.
- Any TTML lyric files you import, saved per track.
- The public display name, Discord avatar, and public profile URL of a signed-in maker, so the offset form can show who is posting and link to their profile. The avatar is not uploaded with the offset.

The YouTube Music page's localStorage holds:

- A random ID for lyric requests and the last known listener count for tracks you supported.
- The optional community-offset display name, so you do not have to retype it.
- The owner token for an offset you posted, so Undo works after a reload.
- Per-video offset values and fullscreen layout/rating choices.
- Plain-text song notes you save for a track.

The Spicy SDK frame's own localStorage keeps its six-hour verification pass, so the human check is not repeated for every song. The pass is scoped to the Spicy frame's origin and the current browser/network; Aurora does not read it. The frame deletes an expired pass the next time it loads, and clearing that site's data removes it immediately; Spicy's [SDK Privacy Notice](https://developers.spicylyrics.org/privacy/sdk) explains the pass and its lifetime. Cloudflare Turnstile may also store and read its own data in the frame under [Cloudflare's Turnstile privacy policy](https://www.cloudflare.com/turnstile-privacy-policy/).

This data stays on your device. Only the posted community offset and its optional display name are sent to the community API; if you are signed in as a maker, only the display name is posted with an offset. Uninstalling the extension removes the extension's local data; site data can be cleared from the browser's site settings.

## What is transmitted, and to whom

To find lyrics for the track you are playing, Aurora Lyrics sends the track's metadata (title, artist, album, and duration) to third-party lyric and metadata services. This is necessary: a lyric service cannot return lyrics without being told which song you want.

Aurora's own lyric requests contain only track metadata. No account, no identifiers, no browsing history; they contain only what is needed to identify the song. They do come from your browser, so the service answering one sees your IP address, the same way it would for any page you opened. The Spicy Lyrics SDK also performs a verification check, described below, which processes the IP address and technical details of your browser and connection.

Aurora Lyrics also reads a small public announcement feed. That is a plain GET for a JSON file: no track metadata, no account, and no identifier. The feed server sees your IP address, like any other request.

The services contacted are:

| Service | Purpose |
| --- | --- |
| `api.spicylyrics.org` | Spicy Lyrics sync/search API, called by the SDK frame |
| `fhost.sdkcompanion.spicylyrics.org` | Spicy SDK session endpoint and verification frame; Cloudflare Turnstile human check |
| Cloudflare Turnstile | Human-check challenge inside the Spicy SDK frame |
| `unison.boidu.dev` | Synced lyrics |
| `lrclib.net` | Synced lyrics |
| `api.aurora-lyrics.com` | Aurora Community TTML, offsets, profiles, uploads and view counts |
| `discord.com` | Optional Discord sign-in for maker profiles |
| `cdn.discordapp.com` | Community uploader and maker avatars |
| `raw.githubusercontent.com` | Update check (release notes only) |
| `site-ecb11ddf30644a24b5d9f12c57480dbd.freebuff.page` | Announcements (read-only) |

The Spicy Lyrics SDK is run by Spicy Lyrics. Its verification frame receives your IP address and technical details of your browser and connection, and passes them to Cloudflare Turnstile to check that a person is using the lyrics feature. The SDK keeps the short-lived session in page memory and hands it to its frame; Aurora does not store it. Spicy's [SDK Privacy Notice](https://developers.spicylyrics.org/privacy/sdk) explains what Spicy and Cloudflare process, why, and your rights, and applies to this SDK/Turnstile check. The SDK JavaScript is bundled inside Aurora Lyrics; its verification frame and session endpoint are remote.

The lyrics and metadata services are independent third parties with their own privacy policies. Aurora Lyrics does not control them and is not responsible for their practices. The announcement relay is operated for Aurora Lyrics and stores only the announcement text; it receives nothing about you. The Aurora Community API is also operated for Aurora Lyrics; it serves community syncs keyed by YouTube video ID, builds public maker profiles, and records aggregate view counts. The view report contains the upload id and no account, install identifier, or other track metadata; like any request it carries an IP address. The count is an aggregate view total, not a unique-listener or profile-visit metric. Community credits may load an uploader's Discord avatar from `cdn.discordapp.com`; that image request goes to Discord and carries your IP address, like any other image request.

The update check requests a release-notes file and nothing else; it carries no track metadata. The announcement feed is also read-only and carries nothing about you. The lyrics typeface ships inside the extension; no stylesheet is fetched from a third party for it.

## Data handled by the extension

For Chrome Web Store disclosure, the extension handles these categories:

- **Website content:** the video id, title, artist, album, and duration of the track playing on YouTube Music. They are read from the page and sent only to the lyric and metadata services listed above to find the track's lyrics.
- **Personally identifiable information, only if you choose to provide it:** a signed-in maker's public display name, avatar, and profile URL are stored locally for the offset form. A community-offset display name is optional and is sent publicly only when you post an offset.
- **User activity, limited to one anonymous view report:** when a community-synced track starts, the extension sends that upload's id so its aggregate view count can be updated. It contains no account, install id, or browsing history.
- **Local-only data:** settings, player preferences, announcements, lyric cache, imported TTML, song notes, offsets, fullscreen choices, and owner tokens. These stay on your device.

The Spicy Lyrics SDK's verification frame also processes your IP address and
technical details of your browser and connection, and passes them to Cloudflare
Turnstile for the human check. Aurora does not receive those details; Spicy and
Cloudflare handle them under the [SDK Privacy Notice](https://developers.spicylyrics.org/privacy/sdk).
No health, financial, authentication, personal-communications, location, or web
history data is collected.

## This website

Public pages use [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/) to measure visits, referring sites and page performance without analytics cookies. The site excludes community profile pages, submission pages, error pages and embedded lyric previews from this beacon.

When you click a Chrome Web Store install link, the website sends a separate request to our Cloudflare Worker. We count clicks using Cloudflare Workers Logs. The site logs the event name and button placement. Automatic request logging is disabled. A click does not tell us whether you installed the extension.

The homepage demo requests public lyrics from Aurora Community and cover art from YouTube. Choosing sound loads the YouTube player, which may use cookies.

A community profile page fetches the public maker profile from the Aurora Community API;
that request carries no account or persistent identifier. Profile avatars, banners and avatar
decorations load from `cdn.discordapp.com`, which receives your IP address
when your browser requests an image. Aurora caches the Discord image identifiers
for these profiles. Banners and avatar decorations are public by default.
Makers can turn either off in the Appearance tab of Edit profile.

If you are a maker with an approved community upload, you may optionally sign in
with Discord to edit your profile. During sign-in, the Aurora Community API
receives your Discord user id, display name, and avatar. It stores that id,
name, and avatar, plus the social links and background you choose, so it can
render your public profile. The sign-in session is stored as a token in this
browser's `localStorage`; it is not a cookie and is sent only to the Aurora
Community API for profile requests, not to Discord or other services. You can
clear it by signing out or clearing site data. Signing in is not required to
read any profile.

One panel on the home page lists who is online in the community Discord. When
that panel comes close to the viewport, the page asks `discord.com` for the
server's public widget data, and the avatars it draws come from
`cdn.discordapp.com`. Discord therefore sees that request and the IP address it
came from. Nothing travels the other way: no account, no identifier, and no
record of what you clicked. If you never scroll as far as the panel, the
request is never made.

## What we do NOT do

- No analytics or tracking pixels in the extension.
- No advertising.
- No selling or sharing of data.
- No reading of your browsing history, bookmarks, or other tabs.
- No access to any site other than `music.youtube.com`, the Aurora Lyrics website for the optional maker identity handoff, and the services listed above.

## Permissions, and why each is needed

- **`storage`:** saves your settings, player preferences, lyric cache, imported TTML, which announcements you have seen or dismissed, and maker identity locally on your device.
- **Host permissions:** allow the extension to request lyrics and track metadata from the services listed above, and to run on YouTube Music.

## Limited Use

Aurora Lyrics uses the information it accesses only to provide its single purpose: synced lyrics. It does not sell that information, use it for advertising, or share it outside the services and purposes described in this policy, except where the law requires it. The Spicy SDK's verification frame processes the IP address and technical details described above for its human check under the [SDK Privacy Notice](https://developers.spicylyrics.org/privacy/sdk). This use follows the Chrome Web Store User Data Policy, including the Limited Use requirements.

## Children

Aurora Lyrics is not directed at children under 13.

## Changes

If this policy changes, the "last updated" date above will change with it.

## Contact

Questions or concerns: email [mitsyonsp@gmail.com](mailto:mitsyonsp@gmail.com), open an issue at [github.com/xyrodriv/Aurora-Lyrics-](https://github.com/xyrodriv/Aurora-Lyrics-/issues) or join the [Discord](https://discord.gg/wsZxTSnaMa).
