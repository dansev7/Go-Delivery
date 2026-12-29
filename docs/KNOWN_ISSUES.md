# Known issues

| Issue | Effect | Plan |
|---|---|---|
| Refunds through Chapa were tested against a stand-in | The real service can answer differently | Refund one payment made with the Chapa test key before release |
| The exact spot of an address comes from the phone's GPS | A customer who is elsewhere can only describe the place | Add a map to pick a point, once there is a maps key |
| The rider's position is shared only while the delivery is open on the screen | The distance stops when the phone is locked | Needs background location, which the stores review strictly |
| Payouts to restaurants and riders are calculated, not sent | The office transfers the money itself | Chapa transfers, after the business account is set up |
| Browsing needs an account | Some visitors leave before they see the food | Open the restaurant list to guests |
| Some older controllers still contain SQL | Harder to change, no effect on users | Move it to `queries` when they are next changed |
| Unused photos and logos in `apps/customer/assets` and `apps/rider/assets` | About 80 files, not part of the installed apps | Delete after the owner agrees |
| No password reset by email | A customer who forgets a password needs an admin | Needs an email provider |
| Notifications are built but not linked | Phones get none yet; apps check for changes while open | Follow [NOTIFICATIONS.md](NOTIFICATIONS.md), then test on a phone |
| Two high advisories in `domutils` and `css-select`, used by `react-native-svg` | They concern reading SVG files from outside, which the apps never do | Update when a fixed version is out |
| Three moderate advisories in Expo's build tools | Affects development only, not the installed apps | Wait for Expo's update |
| Photos in `apps/customer/assets` have unknown licences, some show real brands | Must not ship publicly | Replace before release |
| Rider terms still say "[Your Country]" and "[Your City]" | The text is not legally complete | Owner to fill in, ideally with a lawyer |
| Road routes come from OSRM's public demo server | No guarantee it stays available, and not meant for business use | Host OSRM or choose a paid provider before release |
| Google Maps needs a key in an installed Android app | The map works in Expo Go but is blank in a release build | Add a key when building for the store |
| Mobile apps were tested in a browser and as Android bundles, not on a phone | Maps, dragging and payment pages can differ | Check on a real phone |
| Request limits are counted in the server's memory | With several servers, each counts for itself | Fine for one server; use a shared store when there are more |
