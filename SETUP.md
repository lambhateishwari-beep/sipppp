# Golden Sip: menu saving + forgot password (setup, 10 minutes, one time)

## Files in this package (only the changes)
- `app.js`          -> REPLACE the existing app.js
- `api/_lib.js`     -> NEW (create a folder named `api` in the project root, next to index.html)
- `api/menu.js`     -> NEW
- `api/auth.js`     -> NEW
Do NOT change index.html, styles.css, images.js, menu-data.js or menu.json.

## 1. Add the database (free)
Vercel dashboard -> your project -> Storage -> Create / Marketplace -> **Upstash Redis** (free plan) -> connect to the project.
Vercel adds the keys automatically (KV_REST_API_URL / KV_REST_API_TOKEN, or UPSTASH_REDIS_REST_URL / _TOKEN). Both work.

## 2. Set up the reset email (free)
1. Go to resend.com and sign up using **lambhateishwari@gmail.com** (important: the free test sender can only deliver to the email you signed up with).
2. API Keys -> Create API Key -> copy it.

## 3. Add settings in Vercel
Project -> Settings -> Environment Variables:
- `RESEND_API_KEY` = the key from Resend
- `SESSION_SECRET` = any long random text (e.g. 40 random characters)
- (optional) `SITE_URL` = https://thegoldensipp-five.vercel.app   (used inside the reset email link)
- (optional) `OWNER_EMAIL` = lambhateishwari@gmail.com (already the default)

## 4. Deploy
Put the 4 files in your repository (GitHub) and commit; Vercel redeploys automatically.
If you add the settings AFTER deploying, click Redeploy once.

## How it works now
- Owner page (#owner): sign in with your CURRENT email/phone + password (still works until you reset it).
- Every price change, availability toggle, new dish, new category, deleted dish or deleted category is saved to the server instantly and all guests see it on refresh. No more downloading menu.json.
- Forgot password? On the sign-in page tap **Forgot password?** -> a reset link is emailed to lambhateishwari@gmail.com (valid 15 minutes, one use) -> choose a new password.
- After the first reset, only the new password works. Sign-in id stays your saved email or phone.
- The first save copies your current menu to the server. Until then the site uses menu.json as before.

## Test checklist
1. Open /#owner, sign in, change a price -> toast says "Live for all guests".
2. Open the site in another browser/phone -> new price is visible.
3. Add a dish and a category; delete a dish; delete a category (tap the bin twice).
4. Sign out -> Forgot password -> check the Gmail inbox/spam -> set a new password -> sign in.
