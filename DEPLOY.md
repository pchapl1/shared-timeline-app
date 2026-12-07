# Putting the Timelines server online (free)

The server runs on Fly.io's free plan, the database on Neon's free plan, and
photos in Cloudflare R2's free tier. Live updates run without Redis because
there is only one server machine. All of this costs $0 for a couple of people.

You need accounts at fly.io (a card is required for the free plan), neon.com
and cloudflare.com.

## 1. Database (Neon, in the browser)

1. Create a project at https://console.neon.tech, region **Europe (Frankfurt)**.
2. Copy the connection string (it starts with `postgresql://`).

## 2. Photo storage

Simplest: Tigris, built into Fly. After `fly launch` below, run
`fly storage create` and it sets the bucket secrets for you (billed on your
Fly account, pennies for a couple of people).

Alternative: Cloudflare R2 (10 GB free), set up in the browser:

1. Cloudflare dashboard → R2 → **Create bucket**, name it `timelines-photos`.
   Leave public access off (the server hands out signed links that expire).
2. R2 → **Manage API tokens** → create a token with **Object Read & Write**
   on that bucket. Copy the Access Key ID, the Secret Access Key, and the
   S3 endpoint (`https://<account id>.r2.cloudflarestorage.com`).

## 3. Server (Fly.io, in the terminal)

Install the Fly command line tool (macOS: `brew install flyctl`; Windows
PowerShell: `iwr https://fly.io/install.ps1 -useb | iex`), then from the
`server/` folder:

```sh
fly auth login
fly launch --no-deploy --copy-config --name <your-app-name>
fly secrets set \
  SECRET_KEY="$(python3 -c 'import secrets; print(secrets.token_urlsafe(50))')" \
  ALLOWED_HOSTS="<your-app-name>.fly.dev" \
  CSRF_TRUSTED_ORIGINS="https://<your-app-name>.fly.dev" \
  DATABASE_URL="<neon connection string>" \
  R2_BUCKET="timelines-photos" \
  R2_ENDPOINT_URL="<r2 endpoint>" \
  R2_ACCESS_KEY_ID="<r2 access key id>" \
  R2_SECRET_ACCESS_KEY="<r2 secret access key>"
fly deploy
```

Check it: `https://<your-app-name>.fly.dev/health/` should show `{"ok": true}`.

The machine stops when nobody is using the app and starts on the next
request, so the first request after a break takes a few seconds.

## 4. Point the app at it

In `client/`, copy `.env.example` to `.env` and set
`EXPO_PUBLIC_API_URL=https://<your-app-name>.fly.dev`.

## 5. Close sign-up

Once both of you have created your accounts in the app:

```sh
fly secrets set REGISTRATION_OPEN=False
```

## 6. Build the iPhone app and send it to TestFlight

The app is set up as **Timelines** with bundle ID
`com.openpassagestudios.timelines`, and `client/eas.json` points the
`preview` and `production` builds at `https://timelines-server.fly.dev`.

From `client/` (needs a free Expo account and your Apple Developer login):

```sh
npx eas-cli login
npx eas-cli init            # links the app to your Expo account (adds a project id to app.json)
npx eas-cli build -p ios --profile production
npx eas-cli submit -p ios --latest
```

EAS creates the signing certificates and the App Store Connect app record the
first time. Then, in App Store Connect → TestFlight, add yourself and your
girlfriend as internal testers; you both install the build through Apple's
TestFlight app. Builds expire after 90 days.
