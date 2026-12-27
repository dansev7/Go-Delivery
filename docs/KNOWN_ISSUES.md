# Known issues

| Issue | Effect | Plan |
|---|---|---|
| "Today" uses the server's time zone | Near midnight, daily figures can fall on the wrong day | Store times with a zone, report in Addis Ababa time |
| Refunds are not automated | Cancelling a paid order does not return the money; it must be done in the Chapa dashboard | Needs a decision on refund rules |
| Customer addresses are text | No map route to the customer, only to the restaurant | Add a map pin at checkout |
| No password reset by email | A customer who forgets a password needs an admin | Needs an email provider |
| No push notifications | Apps check for changes while open | Needs Expo push set-up |
| Three moderate advisories in Expo's build tools | Affects development only, not the installed apps | Wait for Expo's update |
| Two moderate advisories in nodemon | Affects development only | Replace with `node --watch` |
| Photos in `client/assets` have unknown licences, some show real brands | Must not ship publicly | Replace before release |
