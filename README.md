# Echo Show Remote

Echo Show Remote is a phone and web remote for Amazon Echo Show devices. The public site is [echoshowremote.com](https://echoshowremote.com). It ships with a built-in **demo Echo** so the app is usable immediately, plus a live relay path for real devices.

## Website, app, and widget

- Website: [https://echoshowremote.com](https://echoshowremote.com)
- Full web app: [https://echoshowremote.com/app](https://echoshowremote.com/app)
- Compact widget: [https://echoshowremote.com/widget](https://echoshowremote.com/widget)

The current Vercel deployment is [https://echo-show-remote.vercel.app](https://echo-show-remote.vercel.app). Point `echoshowremote.com` at that project and wait for HTTPS before using the custom domain.

## What you can do right now

- Use the on-screen remote: power, volume, mute, playback, Alexa text commands
- Open Now Playing, Fire TV, Smart Home, and Macros in demo mode
- Switch to a local or cloud relay when you have a real Echo and Amazon session
- Open the compact widget on the website or embed `/widget`

Demo mode simulates an Echo Show in the app. It does not contact Amazon.

## Quick start

Requirements: Node.js 20 or 22.

```bash
npm install
npm install --prefix relay
npm start
```

Then open [http://localhost:8081](http://localhost:8081).

`npm start` launches:

- the demo relay on port `8080` with a token printed at startup
- the Expo web app on port `8081`

The app starts in **Demo** mode, so you can press remote buttons without configuring Alexa.

### Other useful commands

```bash
npm run web          # Expo web only
npm run demo         # demo relay only
npm run relay        # live Alexa relay (needs credentials)
npm run type-check
npm test
npm run build:web
```

## Store builds

App Store and Play Store metadata, privacy copy, and the EAS submission checklist live in [`store/`](store/RELEASE_CHECKLIST.md). Native store builds still need your Apple Developer and Google Play accounts.

## Live Echo control

Amazon does not provide a public API for treating a consumer Echo Show as a TV remote. Live control uses a trusted relay running `alexa-remote2`.

1. On a computer on the same network as the Echo:

```bash
cd relay
cp .env.example .env
# set RELAY_TOKEN to a long random secret
npm run setup:alexa
```

2. Open the printed proxy URL, sign in to Amazon, and copy `ALEXA_COOKIE_JSON` into the relay environment.
3. Start the live relay with `npm start` from `relay/`.
4. In the app Settings:
   - choose **Local Relay**
   - enter the relay IP, port `8080`, and the same token
   - tap **Save & Test Connection**

Keep `ALEXA_COOKIE_JSON` and `RELAY_TOKEN` off Git and off the mobile app bundle. See [relay/README.md](relay/README.md) and [PRODUCTION_ARCHITECTURE.md](PRODUCTION_ARCHITECTURE.md).

### Cloud relay

Deploy the Expo web app and `/api` routes, then set:

- `RELAY_URL`
- `RELAY_TOKEN`
- `APP_ORIGIN`
- `EXPO_PUBLIC_API_URL`

In the app, choose **Cloud Relay** and enter the same relay token.

## Supported live commands

Media: play, pause, play/pause, next, previous, rewind, fast-forward, stop.  
Volume: up, down, set, mute.  
Device: stop, do-not-disturb.  
Voice: Alexa text commands and speech.

Touchscreen navigation, app launching, camera, and similar buttons work in demo mode. Against a live relay they are rejected until a device-specific transport exists.

## Premium demo

Demo mode unlocks premium screens so the full UI can be tried. Promo codes `DEMO` and `ECHOREMOTE` also unlock premium when the promotions API is not configured.

## Project layout

- `src/` — Expo / React Native app
- `relay/` — live Alexa relay and demo relay
- `api/` — Vercel gateway for cloud mode, health, and promotions
- `alexa-skill/` — legacy skill package; live control no longer uses it
