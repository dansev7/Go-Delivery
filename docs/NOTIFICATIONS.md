# Phone notifications

| Who | Hears about |
|---|---|
| Customer | Order accepted, on its way, delivered, or cancelled after paying |
| Rider on duty with nothing to deliver | A new delivery waiting |
| Rider with a delivery | The office cancelled it |

The server sends them through Expo (`apps/api/services/push.js`); phones register in `packages/mobile/notifications.tsx`. Until an app is linked to an Expo project, it works as before, without notifications. **They do not work in Expo Go on Android: the app has to be built and installed.**

## Link the apps, once
1. In `apps/customer`, then in `apps/rider`, run `npx eas-cli@latest login` (once) and `npx eas-cli@latest init`. This writes a project ID into `app.json`. It is not secret.
2. At [console.firebase.google.com](https://console.firebase.google.com) create a project and add two Android apps to it: `com.godelivery.customer` and `com.godelivery.rider`. Then download `google-services.json`; it covers both. It is not secret.
3. Put that file in `apps/customer` and in `apps/rider`, and add `"googleServicesFile": "./google-services.json"` under `android` in both `app.json` files.
4. In Firebase, open Project settings, Service accounts, Generate new private key. **This file is secret: keep it outside the project and never send it to anyone.**
5. In `apps/customer`, then in `apps/rider`, run `npx eas-cli@latest credentials`. Choose Android, then Google Service Account, then the push notifications (FCM V1) entry, and upload the key.

## Build and try
1. In each app folder run `npx eas-cli@latest build --profile development --platform android`. Expo builds it online and gives a link to install it on the phone.
2. Start the app's server with `node scripts/dev.mjs customer --device --installed` (or `rider`) and open the installed app.
3. Place an order, allow notifications, close the app, and accept the order in the restaurant dashboard.

The rider app's map stays empty in an installed app until it has a Google Maps key. iPhones need a paid Apple developer account.
