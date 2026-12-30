# yoga

Alder yoga website, with registration, WhatsApp verification through Gallabox, class links, reminders and referrals.
Needs Node 22.13 or newer. No packages to install.

```bash
ADMIN_PASSWORD=test npm start
```

Then open http://localhost:3000, and http://localhost:3000/admin (password `test`). Tests: `npm test`.

## How it works

1. Someone enters their name and number. They are saved with an internal ID such as `PRIYA-4821`, and WhatsApp opens with "VERIFY" typed.
2. Gallabox passes the message to `/webhooks/gallabox`. The sender's number is matched to the registration and marked verified.
3. They get a class link (`/live/PRIYA-4821-<private code>`) and a referral link (`/r/PRIYA-4821`).
4. When you add a session in the admin, each verified person without one gets the time and their own class link. You can include people from past sessions too.
5. Reminders go out 60, 30, 15 and 5 minutes before their session.
6. The class link opens an Alder page that plays the YouTube video from 15 minutes before the start.
7. A referral counts when the invited friend has verified. Each phone number counts once.

Log in at `/admin`. **Sessions** is where you add the YouTube link, and change it later if needed. **People** shows everyone, their links and referral counts.

The YouTube link is never sent in a message. The class page gets it only for a valid class link and only during the class. The YouTube player still carries YouTube branding, so keep the video Unlisted.

## Hosting

Use a host that runs Node, such as Railway. Static hosting (GitHub Pages) shows the site but can't save anyone.

1. Set the variables listed in `.env.example`.
2. Attach a permanent disk and set `DATA_DIR` to its folder. Without it, all registrations are lost at each deploy.
3. Run one copy of the app only, so reminders aren't sent twice.

## Gallabox

1. Connect +91 98701 40021. To use another number, change `WHATSAPP` in `js/data.js`.
2. Create an API key and copy the channel ID.
3. In Settings > Webhooks, add `https://yourdomain.com/webhooks/gallabox` for the `Message.Received` event, with a Secret. Put the same Secret in `GALLABOX_WEBHOOK_SECRET`.
4. Get two templates approved:
   - Session: "Hi {{1}}, your free yoga session is on {{2}}. Your class link: {{3}} Please keep it for the day."
   - Reminder: "Hi {{1}}, your free yoga session starts in {{2}}. Join here: {{3}} See you on the mat."
5. Turn off any Gallabox bot reply to "verify", or keep it to a short greeting. This app sends the links.

`server/gallabox.js` holds the Gallabox request and message formats. Confirm them against the Gallabox docs with a real message before launch.
