# LinkPro - link shortener + Ads Agent Mini App (Cloudflare Worker + D1)

Deploy
1. Upload everything in this folder to a GitHub repo (keep wrangler.toml at the top level).
2. Cloudflare > D1 > your database > Console: run the 3 commands from schema.sql (skip if the tables already exist).
3. Put your D1 database_id in wrangler.toml.
4. Workers & Pages > Create > Import a repository > Deploy. Then add your custom domain (Worker > Settings > Domains & Routes).

Ads Agent setup
1. BotFather: /newbot (Ads Agent), then /newapp for that bot with Web App URL = https://YOUR_DOMAIN/app and a short name (for example go).
2. wrangler.toml: TG_APP = "YourAdsBot/go"
3. Monetag > Telegram Mini Apps > Add new app (@YourAdsBot). Take the rewarded interstitial zone id and put it in ZONE_ID.
4. Create links on the Home page or with the API; use the returned telegramUrl on your bots' Verify buttons.
