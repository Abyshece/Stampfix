# Social posting: setup

Admin > Social posting posts one video to YouTube, TikTok and Instagram through each
platform's official API. Each platform needs a free developer app, made once. You
never give Stampfix your passwords: you press **Connect** and log in on the
platform's own page.

Throughout this guide, `<ref>` is your Supabase project ref (the part before
`.supabase.co`), and the **redirect URI** for all three platforms is:

```
https://<ref>.supabase.co/functions/v1/social-post
```

Keys go into Supabase secrets (`supabase secrets set ...`, or Dashboard > Edge
Functions > Secrets). Never put them in chat, in the code or in Vercel.

## 1. Stampfix (once)

1. Apply the migration `20261226000000_social_posting.sql` (`supabase db push`, or paste it in the SQL editor).
2. Set the key that encrypts the platform tokens. Any long random string works; for example:
   ```bash
   supabase secrets set SOCIAL_TOKEN_KEY=$(openssl rand -hex 32)
   ```
   Keep it fixed: if it changes, connect the three accounts again.
3. Deploy the function:
   ```bash
   supabase functions deploy social-post
   ```
4. Scheduled posts use pg_cron and pg_net, plus the `project_url` vault secret. These are the same ones Outreach uses, so they're already set up.

## 2. YouTube (Google Cloud)

1. Go to https://console.cloud.google.com and create a project (for example "Stampfix social").
2. APIs & Services > Library: enable **YouTube Data API v3**.
3. Google Auth Platform (OAuth consent screen):
   - Choose **External**, then fill in the app name and support email.
   - Under Audience, add your own Google account as a test user.
   - Under Data access, add the scopes `.../auth/youtube.upload` and `.../auth/youtube.readonly`.
4. Clients > Create client > **Web application**. Under Authorized redirect URIs, add the redirect URI above.
5. Set the client's ID and secret:
   ```bash
   supabase secrets set GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=...
   ```
6. Under Audience, press **Publish app** (status "In production"). While the app is in "Testing", Google ends the connection after 7 days. When you connect, Google warns that the app is unverified. It's your own app, so choose Advanced > Go to ... to continue.
7. Limits to know:
   - Google keeps API uploads **private** until the project passes the YouTube API audit (projects made after July 2020). Until then, make each video public in YouTube Studio with one click.
   - The audit form is "YouTube API Services – Audit and Quota Extension".
   - The daily quota is about 6 uploads.
   - Custom thumbnails need a phone-verified channel. Without one, the video still posts.

## 3. TikTok

1. Go to https://developers.tiktok.com, then Manage apps > **Connect an app**.
2. Fill in the app details:
   - Name, icon, category and description.
   - Terms of Service URL: `https://stampfix.app/terms`
   - Privacy Policy URL: `https://stampfix.app/privacy`
   - Platform: **Web**
3. Add products:
   - **Login Kit**: set its redirect URI to the redirect URI above.
   - **Content Posting API**: turn on **Direct Post**.
4. Scopes: `user.info.basic`, `video.publish`.
5. Set the app's client key and secret:
   ```bash
   supabase secrets set TIKTOK_CLIENT_KEY=... TIKTOK_CLIENT_SECRET=...
   ```
6. Submit the app for review. Then apply for the **Content Posting API audit**, with a screen recording of Admin > Social posting. That page already follows TikTok's posting rules: it shows the account name, has a privacy choice with no default, interaction toggles that start off, the commercial-content disclosure and the Music Usage Confirmation.
7. Until the audit passes, TikTok only accepts **"Only me"** posts, and only while the TikTok **account itself is set to private**. After posting, make the account and the video public in the TikTok app.

## 4. Instagram

1. Your Instagram account must be **Professional** (Creator or Business). To switch, in the Instagram app go to Settings > Account type and tools.
2. Go to https://developers.facebook.com, then My Apps > Create app.
   - Use case: **Manage messaging & content on Instagram**.
   - App type: **Business**.
3. In the Instagram product, open **API setup with Instagram login**.
   - Copy the **Instagram app ID** and **Instagram app secret**. These are not the Meta app ID.
   - Under Business login settings > OAuth redirect URIs, add the redirect URI above.
4. App roles > Roles > Add people > **Instagram Tester**: add your account. Then accept the invite in the Instagram app (Settings > Website permissions > Apps and websites > Tester invites).
   - While the app stays in Development mode, it works for accounts that have a role on it, so no App Review is needed for your own account.
5. Set the app ID and secret:
   ```bash
   supabase secrets set INSTAGRAM_APP_ID=... INSTAGRAM_APP_SECRET=...
   ```
6. Limits to know:
   - Covers must be JPEG.
   - Meta caps API posts per account per day (50–100).
   - The API has no AI label, so add it in the app if needed.
   - The token lasts 60 days, and Stampfix renews it automatically.

## 5. Connect and post

Open Admin > Social posting and press **Connect** on each card. Then:

1. Choose the video, title and captions.
2. Choose the TikTok privacy setting.
3. Press **Post to all 3**, or pick a time to schedule it.

Each platform shows Uploading, then Processing, then Posted. If one fails, its error is shown and you can press **Retry**.

Videos are stored privately in the `social-posts` bucket and deleted once every platform has them. On Supabase's free plan, a file can be at most 50 MB.
