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
4. When you add a session in the admin, each verified person without one gets the time and their own class link. **All users** books every verified person into it, whatever time they chose, and they keep any class they already have. The other option sends it only to people who chose that time or haven't chosen one.
5. Reminders go out 60, 30, 15 and 5 minutes before their session.
6. From 15 minutes before the start, the class link sends people on to that session's YouTube, Zoom, Google Meet or other https link. Before that it shows the start time and moves on by itself.
7. A referral counts when the invited friend has verified. Each phone number counts once.

Log in at `/admin`. **Sessions** is where you add the class link, and change it later if needed. **People** shows everyone, their links and referral counts.

Messages contain only the person's Alder link. The real link is given out only for a valid class link and only during the class, but anyone who opens the class can then see and share it, so keep YouTube videos Unlisted.

**Messages** is where you write your own WhatsApp messages, preview them and send them to everyone, to a class or to one person. Without a template name they go out as ordinary text, which WhatsApp only accepts for people who wrote in the last 24 hours. For everyone else, create the template in Gallabox with the text the page gives you, and enter its name once it is approved. If you change a message after that, the template has to be changed and approved again.

## Hosting

Use a host that runs Node, such as Railway. Static hosting (GitHub Pages) shows the site but can't save anyone.

1. Set the variables listed in `.env.example`.
2. Attach a permanent disk and set `DATA_DIR` to its folder. Without it, all registrations are lost at each deploy.
3. Run one copy of the app only, so reminders aren't sent twice.

## Gallabox

1. Connect +91 98701 40021. To use another number, change `WHATSAPP` in `js/data.js`.
2. Create an API key and copy the channel ID.
3. In Settings > Webhooks, add `https://yourdomain.com/webhooks/gallabox` for the `Message.Received` event, with a Secret. Put the same Secret in `GALLABOX_WEBHOOK_SECRET`.
4. Get these two templates approved (category Utility, language English).

   `alder_session`: {{1}} name, {{2}} day and time, {{3}} class link

   ```text
   Namaste {{1}}! 🙏✨

   Your free yoga session is booked 💚

   🗓️ *When:* {{2}}
   🧘 *Your class link:* {{3}}

   Keep a mat and some water ready, wear something comfy, and come just as you are. See you on the mat! 🌸
   ```

   `alder_reminder`: {{1}} name, {{2}} time left, {{3}} class link

   ```text
   Hi {{1}}! 🌞

   Your free yoga session starts in *{{2}}* ⏰

   🧘 *Join here:* {{3}}

   Roll out your mat, take a deep breath, and let’s feel good together 💚🌿
   ```
   `alder_review` (set as `GALLABOX_REVIEW_TEMPLATE`), sent when a class ends to people who opened it: {{1}} name, {{2}} session title

   ```text
   Hi {{1}}! 🌸

   Thank you for joining *{{2}}* with us today 💚

   How was it? Reply with a rating from 1 to 5 ⭐ and tell us what you loved or what we can do better.

   Your words help us grow 🙏✨
   ```

   `alder_missed` (set as `GALLABOX_MISSED_TEMPLATE`), sent when a class ends to people who had the link and didn't open it: {{1}} name, {{2}} day and time

   ```text
   Hi {{1}}! 💚

   We missed you at your free yoga session on {{2}} 🧘

   No worries, there is always another chance. Reply *VERIFY* to pick a new class time 🌿
   ```

   "Joined" means they opened their class link while the class was open.
5. Choose who answers VERIFY:
   - **This app** (default): turn off any Gallabox bot for that word.
   - **A Gallabox bot:** set `BOT_KEY` to a long random key. As the bot's first step, call `GET https://yourdomain.com/api/bot/contact?phone=<contact's phone>` with the header `x-bot-key: <the key>`. It answers with `name`, `class_link`, `referral_link`, `trainer`, `session_when`, `session_date`, `registered` (yes/no) and `returning` (yes when they already picked a time and that class isn't over, even if its session isn't added yet, so the bot can just send their link) for use in the bot's messages. Add `&name=<contact's name>` to also register people who write on WhatsApp without filling in the website form. To let people pick a class time, call `/api/bot/choose?phone=<phone>&time=<choice>` after they pick, with the same header. The choice must include AM or PM, such as `6:30 AM`. It moves them to the next session at that time and returns the same fields. Once that works, set `GALLABOX_BOT_REPLIES=yes` so this app stops sending its own reply.

`server/gallabox.js` holds the Gallabox request and message formats. Confirm them against the Gallabox docs with a real message before launch.
