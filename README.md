# yoga

Alder yoga website, with registration, WhatsApp verification through Gallabox, class links, reminders and referrals.
Needs Node 22.13 or newer. No packages to install.

```bash
ADMIN_PASSWORD=test npm start
```

Then open http://localhost:3000, and http://localhost:3000/admin (any username, password `test`). Tests: `npm test`.

## How it works

1. Someone enters their name and number. They are saved with an internal ID such as `PRIYA-4821`, and WhatsApp opens with "VERIFY" typed.
2. Gallabox passes the message to `/webhooks/gallabox`. The sender's number is matched to the registration and marked verified.
3. They get a class link (`/live/PRIYA-4821-<private code>`) and a referral link (`/r/PRIYA-4821`).
4. Reminders go out 60, 30, 15 and 5 minutes before their session.
5. The class link opens an Alder page that plays the YouTube video from 15 minutes before the start.
6. A referral counts when the invited friend has verified. Each phone number counts once.

Sessions, people and referral counts are on `/admin`.

## Hosting

Use a host that runs Node, such as Railway. Static hosting (GitHub Pages) shows the site but can't save anyone.

1. Set the variables listed in `.env.example`.
2. Attach a permanent disk and set `DATA_DIR` to its folder. Without it, all registrations are lost at each deploy.
3. Run one copy of the app only, so reminders aren't sent twice.

## Gallabox

1. Connect +91 98701 40021. To use another number, change `WHATSAPP` in `js/data.js`.
2. Create an API key and copy the channel ID.
3. In Settings > Webhooks, add `https://yourdomain.com/webhooks/gallabox` for the `Message.Received` event, with a Secret. Put the same Secret in `GALLABOX_WEBHOOK_SECRET`.
4. Get a reminder template approved, for example: "Hi {{1}}, your free yoga session starts in {{2}}. Join here: {{3}} See you on the mat."
5. Turn off any Gallabox bot reply to "verify", or keep it to a short greeting. This app sends the links.

`server/gallabox.js` holds the Gallabox request and message formats. Confirm them against the Gallabox docs with a real message before launch.
