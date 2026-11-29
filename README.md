# Bagh-Chal 
 
Standalone static site for the traditional Nepali Bagh-Chal game.

## Deploy to Vercel

Create a separate Vercel project and set its root directory to `bagh-chal` when using the portfolio repository. If you move this folder into its own GitHub repository, use the repository root. No build command or output directory is required.

`vercel.json` enables clean URLs: `index.html` serves `/`, `privacy-policy.html` serves `/privacy-policy`, `terms-of-service.html` serves `/terms-of-service`, and requests ending in `.html` redirect to extensionless URLs.

The project includes its own CSS, JavaScript modules, and image assets, so it does not depend on files outside this directory at runtime.
