# BaghChal 
 
Standalone static site for the traditional Nepali BaghChal game.

The home page introduces the game and links to [Choose](./choose.html), where players pick a mode and side before starting the game on [Play](./play.html). The [About](./about.html) page explains the rules, the [Guide](./guide.html) page is an interactive, step-by-step tutorial with guided practice for placements, movements, captures, and win conditions, and the [Download](./download.html) page links to the Android app on [Google Play](https://play.google.com/store/apps/details?id=com.sajilo.baghchal).

## Deploy to Vercel

Create a separate Vercel project and set its root directory to `bagh-chal` when using the portfolio repository. If you move this folder into its own GitHub repository, use the repository root. No build command or output directory is required.

The project includes its own CSS, JavaScript modules, and image assets, so it does not depend on files outside this directory at runtime.

## Facebook Instant Games

Build a separate upload bundle (the website version and its Google Analytics tag are not changed):

```powershell
node .\scripts\build-instant-games.mjs
Compress-Archive -Path .\dist\instant-games\* -DestinationPath .\dist\bagh-chal-instant-games.zip
```

Upload the ZIP in the app dashboard under **Instant Games > Web Hosting**. The build script packages the game from `play.html` as the bundle’s `index.html`; bundle assets use paths relative to that entry page so they work from Meta’s versioned hosting URL. The bundle includes the required root-level `fbapp-config.json`, uses portrait orientation and the platform navigation bar, initializes the Instant Games SDK before showing the game, and does not include website Google Analytics. Gameplay and scores are not uploaded, and this version does not use Facebook player data, social APIs, ads, or payments. Google Fonts and Tailwind’s CDN remain external requests; they are described in the [Privacy Policy](./privacy-policy.html).

Upload `assets/icon-1024.png` as the app icon in the Meta dashboard. It and the unused PWA icon sizes are excluded from the runtime ZIP; `assets/icon-16.png` is included and used as the small favicon.

Before release, set the app dashboard’s public Privacy Policy URL to the deployed policy page, finish the app’s platform and content settings, and test the uploaded build in the Instant Games test environment and on supported mobile and desktop clients. Uploading a bundle does not publish or approve the game automatically.
