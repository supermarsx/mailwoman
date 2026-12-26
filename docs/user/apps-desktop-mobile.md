---
title: Desktop and mobile apps
---

# Desktop and mobile apps

## Multiple Mailwoman instances on Android

Install the standalone Android app on Android 9 or later. Enter the HTTPS address you use for Mailwoman, including any deployment path. You can give it a name such as Work. Choose **Save and open**, check the address and sign in with that instance's usual login page.

Return to **Your instances** to **+ Add instance** or **Open** another one. Each instance has separate browser storage. You may need to sign in again when switching if your server uses session cookies. **Remove** clears that instance's local browser data and leaves your server mailbox intact. Downloaded files remain on your device.

The following instructions cover managed builds that connect to one organisation's server.

## Get the app

Your administrator builds the app for your server and tells you where to get it. The
server's address is part of the app, so you never type it. If you start an app that was
not built for a server, it shows "This app has not been set up for a server. Contact your
administrator." and offers no way to continue.

On Windows, the desktop app needs the Microsoft Edge WebView2 Runtime. If it is missing
the app says so when it starts; install the runtime and start the app again.

## Sign in

The sign-in screen is the one in the browser: **Email or username**, **Password** and
**Sign in**, with no server field. Two-factor authentication works the same way.

The app signs in with its own session instead of a browser cookie, and keeps that
session in your device's secure storage: Windows Credential Manager, the macOS Keychain
or the Linux Secret Service on a computer, and Android's encrypted storage on a phone.

If the app cannot reach the server when it starts, it shows an error with **Retry** and
the line "If this keeps happening, contact your administrator."

## What the apps add

| Feature | Desktop | Android |
|---|---|---|
| New-mail notifications | Yes. Clicking one brings the window to the front and opens the message. | Yes |
| Unread count | A badge on the dock icon (macOS), the launcher (Linux) or the taskbar icon (Windows, up to 9, then 9+) | A notification that reads "N unread" |
| Push while the app is closed | No | Yes, through UnifiedPush; see below |
| Sending queued changes in the background | Yes; see below | No; keep the app open |
| Screen-capture protection | When your administrator requires it | When your administrator requires it |
| Open `mailto:` links | Yes | Yes |
| Open `.eml`, `.ics`, `.vcf` and `.msg` files | Yes | Yes |
| Receive files, text and links from the system Share menu | | Yes |
| Drag an attachment into a folder on your computer | Yes | |

**Notifications.** The notification settings are in **Settings**, then **Notifications**; see
[Settings: interface](/user/settings/interface).

**Push on Android.** The app receives push messages through UnifiedPush, so it does not
need Google Play Services. You need a UnifiedPush distributor app on the phone. If you
have several installed and have not chosen one, the app uses the first one Android
lists.

**Background sending on desktop.** While offline changes are waiting to be sent, the app
asks your operating system to start it every five minutes (Task Scheduler on Windows, a
user timer on Linux, a LaunchAgent on macOS). The background run opens a hidden window,
sends what is queued, and exits within about two minutes. It works only while you are
logged in to the computer, and the operating system may delay or refuse it. On Android,
and for anything else, keep the app open. See
[Sync and offline access](/user/offline-sync).

**Screen-capture protection.** If your administrator requires it, the app asks the
operating system to keep its window out of screenshots and screen recordings.

## Open links and files

Choose **Mailwoman** in your operating system’s default-app settings for email links.
When another app opens a `mailto:` link, Mailwoman starts an editable draft with the recipients,
subject and message from the link. Review the draft before sending.

In your file manager, choose **Open with → Mailwoman** for an email message (`.eml` or `.msg`),
calendar file (`.ics`) or contact card (`.vcf`). It opens in a preview tab. Outlook message previews show
the subject and body. Email message previews support files up to 4 MiB. Opening a calendar or contact
file leaves your calendar and address book as they are.

On Android, choose **Share → Mailwoman** in another app to start a draft with the shared text or
files. You can attach files from the Compose editor if the source app’s share exceeds the 8 MiB limit.

On desktop, drag the handle beside a message attachment onto your desktop or into a folder.
Downloading attachments must be permitted for the account. With Flatpak, the destination app
needs to accept files through the desktop portal. You can also use the attachment’s **Download** action.

Windows Hello and fingerprint app locking are unavailable.

## Updates

Desktop apps update only when your administrator has set up an update feed for them. The
Android app has no updater of its own; you get new versions from the store or repository
you installed it from. Ask your administrator which applies.

## Troubleshooting

- **"This app has not been set up for a server. Contact your administrator."** The app
  was built without a server address. Ask your administrator for a build for your server.
- **The app closes right after it starts, or reports a mismatch in its files.** The
  installation is damaged. Reinstall the app.
- **Notifications do not arrive on Android.** Check that a UnifiedPush distributor app
  is installed and that notifications are allowed for Mailwoman.

## Related

- [Sync and offline access](/user/offline-sync)
- [Settings: interface](/user/settings/interface)
- [Desktop app (for administrators)](/deploy/desktop)
- [Android app (for administrators)](/deploy/mobile-android)
