
# Bongo Vibes Blog — Firebase + GitHub Pages

A responsive Swahili/international news blog starter. It includes:
- Homepage with an automatically rotating featured-news slideshow.
- Latest articles, category filters, search, trending list and article pages.
- Admin-only dashboard to create, edit, publish/unpublish and delete news.
- Image URLs for news and advertisements (Firebase Storage upload is currently not enabled).
- Firestore and Storage security rules.
- GitHub Pages-ready static files.

## Important before launch
This project is a working starter, not a fully configured live website. You must create your Firebase project, add its web config, create your admin user, set the admin UID in three places, publish the rules, and deploy the files. Never share your admin password or put it in the code.

## 1. Create Firebase project
1. Open https://console.firebase.google.com/ and create a project.
2. Add a Web App (`</>`), register it, and copy the Firebase config.
3. In **Authentication → Sign-in method**, enable **Email/Password**.
4. In **Authentication → Users**, add your admin user using a strong unique password. Do not create a public sign-up form.
5. Copy the user's **UID** from the Users list.
6. In **Firestore Database**, create a database (production mode is fine).
7. Firebase Storage currently requires a billing upgrade in this project. Do not upgrade unless you have decided to enable billing; this version uses external image URLs instead.

## 2. Add Firebase config and admin UID
Open `js/firebase.js` and replace:
- `PASTE_API_KEY`
- `PASTE_PROJECT_ID`
- `PASTE_SENDER_ID`
- `PASTE_APP_ID`
- `PASTE_ADMIN_UID`

Use the values from Firebase Console → Project settings → General → Your apps.
The `ADMIN_UID` must exactly match the admin user's UID.

The administrator UID is already configured in `js/firebase.js` and in `firestore.rules`. The published Firebase Console rules remain the source of truth; do not publish local rules unless we intentionally update and review them together.

Publish the Firestore rules in Firebase Console → Firestore Database → Rules.
Publish the Storage rules in Firebase Console → Storage → Rules.

**Security note:** Firebase web config and the admin UID are not passwords. The security boundary is Firebase Authentication plus the published server-side rules. Do not weaken the rules or let visitors write to the `posts` collection.

## 3. Deploy to GitHub Pages
1. Create a GitHub repository, for example `bongo-vibes-blog`.
2. Upload the project contents so `index.html` is in the repository root (not buried inside another folder).
3. In GitHub, open **Settings → Pages**.
4. Under Build and deployment, choose **Deploy from a branch**, select `main` and `/ (root)`, then Save.
5. Wait for the Pages URL to appear. Open it using HTTPS.

If using a custom domain, add it in GitHub Pages settings and update Firebase Authentication → Settings → Authorized domains with your domain. Also add your `username.github.io` domain to Firebase Authorized domains.

## 4. Add news like a modern newsroom
1. Open your live site and tap **Admin login** in the top strip (or open `/admin.html`).
2. Sign in with the admin email/password you created in Firebase.
3. Fill in title, summary, category, author and full article text.
4. Paste a direct image URL for the article. Use an image you own or are licensed to publish.
5. Tick **Featured** if you want the story in the homepage slideshow.
6. Tick **Publish now** to make it public, or untick it to save as a draft.
7. Press **Publish article**. Use Edit or Delete in the dashboard to manage stories.

The slideshow rotates through the latest published stories marked Featured. If none are marked Featured, it uses the latest published articles.

## 5. Suggested editorial workflow
- Write your own headline and short summary.
- Use clear categories: Music, Entertainment, Sports, Lifestyle, Technology, Business, Education, Health, Travel and World.
- Use original photos or images you have permission to publish.
- Verify claims and add the original source/attribution in the article text where appropriate.
- Publish a mix of Tanzanian, African and international stories.
- Review spelling and mobile layout before publishing.

## 6. Monetization readiness
Ad placeholders are included, but ads are not active. To monetize:
- Apply to Google AdSense and use its approval process.
- After approval, add the official AdSense script and ad-unit code supplied in your AdSense account.
- Add a Privacy Policy, Terms, About and Contact pages before applying.
- For affiliate links, disclose clearly that you may earn a commission.
- The newsletter form is currently a visual/demo form. Connect it to a mailing-list provider before collecting subscribers.
- Premium subscriptions and payments are not implemented in this starter.

## Troubleshooting
- **FirebaseError: auth/unauthorized-domain:** add your GitHub Pages/custom domain under Firebase Authentication → Settings → Authorized domains.
- **Permission denied:** confirm the admin UID is identical in `firebase.js`, `firestore.rules`, then publish both rules again.
- **Posts don't appear:** make sure `published` is checked and the Firestore rules are published.
- **Images fail:** make sure Firebase Storage is enabled and Storage rules are published.
- **Blank page on local file preview:** ES modules and Firebase require a web server/HTTPS. Test using GitHub Pages, not by opening the HTML file directly.

## Project files
- `index.html` — public homepage
- `article.html` — single article page
- `admin.html` — private editor interface
- `js/firebase.js` — Firebase configuration
- `js/main.js` — homepage data, slideshow, filters and search
- `js/article.js` — article rendering
- `js/admin.js` — admin login and publishing tools
- `firestore.rules` / `storage.rules` — backend security rules


## Advertising display note (December 2026)
The public ad loader uses only `active` and `position` equality filters, then checks the scheduled timestamps before rendering. This avoids a Firestore composite-index requirement. To allow this public query, update the `advertisements` read rule in Firebase Console to `allow read: if isAdmin() || resource.data.active == true;` while keeping writes restricted to the admin. The page itself hides ads outside their scheduled dates.


Advertising placement note: this build supports two public placements only: the top header bar and the sidebar. The homepage banner placement is intentionally not enabled.
