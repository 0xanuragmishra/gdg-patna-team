# GDG Patna Team

Simple website where GDG Patna group members upload their photo. Photos are saved on the server in Vercel Blob, not in the browser.

## What it does
- Upload form: Name, Role, Photo (phone camera works)
- Gallery: search by name or role, download each photo, Download all photos
- Edit: click Edit on a card, change name, role or photo, Save changes
- Delete: click Delete on a card
- Photos survive clearing cookies, cache or history - open the link anytime to download or edit

## How storage works
- Frontend: `index.html` - talks to `/api/members` only, no localStorage
- API: `api/members.js` - Vercel serverless function, uses `@vercel/blob`
- Photos: stored as public Blob objects under `photos/<id>.jpg`
- Member list: stored as `members.json` in the same Blob store
- Blob store: `gdg-patna-team-blob` (region bom1), connected to the Vercel project, `BLOB_READ_WRITE_TOKEN` is set automatically

## Files
- `index.html` - the website
- `api/members.js` - GET / POST / DELETE members API
- `package.json` - `@vercel/blob` dependency
- `vercel.json` - Vercel config
- `favicon.png` - GDG logo favicon

## Live site
https://gdg-patna-team.vercel.app

## GitHub
https://github.com/0xanuragmishra/gdg-patna-team
