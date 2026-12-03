# Making Google sign-in work for everyone

LuminaPane signs people in through Google. For that, Google needs to know your app.
You do this **once**, and then every installer you build has it built in.
Your users never configure anything.

## 1. Create the Google project

1. Open the Google Cloud Console and create a project, for example "LuminaPane".
2. Go to **Google Auth platform**.
3. **Branding:** app name `LuminaPane`, user support email, developer contact email.
   Add a homepage and a privacy policy link if Google asks for them (public apps normally need a privacy policy).
4. **Audience:** choose **External**, then press **Publish app** so the status is **In production**.
   While the status is *Testing*, users see a testing warning. Publishing makes it a normal sign-in for any Google account.
5. **Data access:** add the scopes `openid`, `.../auth/userinfo.email` and `.../auth/userinfo.profile`.
   These only give name, email and picture. They are non-sensitive scopes, so no review is needed.
   Without brand verification, Google does not show your app name and logo on the consent screen.

## 2. Create the client

1. **Clients > Create client**, application type **Desktop app**, name it "LuminaPane Windows".
2. Copy the **Client ID** and the **Client secret**.
   Google treats desktop apps as public clients, so this secret is not confidential, but Google's token endpoint still expects it.

## 3. Put them in the app

**Release builds (what your users get):** in your GitHub repository open
Settings > Secrets and variables > Actions and add:

- `LUMINAPANE_GOOGLE_CLIENT_ID`
- `LUMINAPANE_GOOGLE_CLIENT_SECRET`

Then run the **release** workflow. The installer it builds already contains them.

**Building on your own PC** (PowerShell):

```powershell
$env:LUMINAPANE_GOOGLE_CLIENT_ID = "xxxx.apps.googleusercontent.com"
$env:LUMINAPANE_GOOGLE_CLIENT_SECRET = "..."
npm run tauri build
```

**Quick testing without rebuilding:** on the sign-in screen open **Developer setup**, paste the client ID and secret and press Save. Or create `%APPDATA%\com.thor.luminapane\config.json`:

```json
{ "google_client_id": "xxxx.apps.googleusercontent.com", "google_client_secret": "..." }
```

## 4. Test it

Open LuminaPane, choose **Sign in** or **Sign up**, and use your own Gmail account.

| Message | Meaning |
| --- | --- |
| "not set up in this build" | The client ID was not built in. See step 3. |
| `invalid_client` | Wrong client ID, or the secret is missing or wrong. |
| `redirect_uri_mismatch` | The client type is not **Desktop app**. Create a new client. |
| Testing warning screen | The audience is still *Testing*. Publish the app (step 1.4). |

## Sign in and sign up

With Google there is no password to create, so signing in for the first time **is** signing up.
The two tabs in LuminaPane use the same Google step. Sign up adds a screen to choose a display name.
Profiles are stored on the user's own PC. LuminaPane has no server, so you cannot see who signed up.
If you later want real accounts you can look up (a user list, email updates, syncing between PCs),
that needs a backend such as Firebase Auth or Supabase.
