# LinkPro (Cloudflare Workers + D1)
1. Upload this folder to a GitHub repo.
2. Cloudflare > Storage & Databases > D1 > Create database `linkdb`. In its Console, run the contents of schema.sql.
3. Put the database id in wrangler.toml (database_id). Set SITE_NAME, ZONE_ID (Monetag). Edit SITE in public/app.js and the email in public/legal.html.
4. Workers & Pages > Create > Import a repository > Deploy.
5. Worker > Settings > Domains & Routes > Add your custom domain.
