# Copperbelt News Hub

Folders: `server/` (your backend) and `www/` (the app screens). Readers need no account. You log in with a password.

## 1. Try it on your computer
    ADMIN_PASSWORD=choose-a-password npm start
Open http://localhost:3000, tap **Admin**, enter the password, and publish content.
(Windows PowerShell: `$env:ADMIN_PASSWORD="choose-a-password"; npm start`)

## 2. Put the server online
Host `server/` + `www/` on any Node 18+ host (Render, Railway, Fly.io, a VPS). Set the environment
variable `ADMIN_PASSWORD`, and set `DATA_DIR` to a persistent disk folder so articles and uploads survive restarts.
You must have an **https** address. This alone is already your public website.

## 3. Make the phone apps
1. Edit `www/config.js` and set `window.API_BASE='https://your-server-address'`.
2. Run:
       npm i @capacitor/core @capacitor/cli @capacitor/android @capacitor/ios
       npx cap add android
       npx cap add ios        (Mac only)
       npx cap sync
3. **Android:** `npx cap open android`, then in Android Studio use Build > Generate Signed Bundle (AAB) and upload it to Google Play Console.
4. **iPhone:** `npx cap open ios` on a Mac, set your Apple team, then Product > Archive in Xcode and upload to App Store Connect.
5. Change `appId` in `capacitor.config.json` to your own unique ID before the first build. It can't change later.
6. Icons: `npm i -D @capacitor/assets`, put a 1024px `assets/icon.png`, run `npx capacitor-assets generate`.

## Before submitting to the stores
Both stores require a privacy policy link and screenshots. Apple may reject apps that are only a website, so
consider adding push notifications later (`@capacitor/push-notifications`).

## Notes
Data is stored in a simple JSON file (fine for a small news site). Uploads allow pdf, png, jpg, txt, csv, json up to 25 MB.
