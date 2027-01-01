# GO DELIVERY

## Product, UI/UX and Backend Engineering Handoff

### Implementation brief for Claude Code

**Market:** Addis Ababa, Ethiopia\
**Applications:** Customer web/mobile, Restaurant portal, Rider mobile,
Admin portal\
**Direction:** Market Signal • Adaptive light/dark • English first,
complete Amharic support\
**Stack context:** Existing Express.js/PostgreSQL backend; React web;
React Native/Expo mobile.

------------------------------------------------------------------------

# 1. Mission and instructions to the coding agent

Go Delivery is a multi-sided food-delivery platform. Use this document
as the product and engineering target while inspecting and improving the
existing codebase.

**Do not blindly rewrite the project.** The backend and admin portal
already exist and working functionality must be preserved.

Before editing, the agent must: 1. Inventory repositories, applications,
package versions, routes, screens, components, API clients, auth,
database schema/migrations and tests. 2. Map each requirement here to
implemented, partial, missing, conflicting or not applicable. 3. Trace
the current order, payment, delivery and refund lifecycles. 4. Inspect
Chapa initiation, callback/webhook authenticity and server-side
verification. 5. Identify existing real-time, notification, caching,
queue and offline mechanisms. Do not invent infrastructure. 6. Run
existing builds/tests and report baseline failures. 7. Return a gap
analysis, risks, files likely to change and staged plan. 8. Wait for
approval before broad changes.

Preserve existing API contracts and database semantics unless a change
is justified. Use migrations for schema changes. Never expose secrets or
real customer data. Work incrementally, test each phase and report
exactly what changed.

**Server-authoritative rule:** clients may request transitions, but the
backend decides whether an order, payment, delivery, refund or financial
operation succeeded.

------------------------------------------------------------------------

# 2. Product context and local requirements

Go Delivery targets Addis Ababa and must account for: - Mid-range
Android devices, limited memory and expensive/unstable mobile data. -
Landmark-based addresses, nearby buildings, gates, floors, directions
and phone instructions. - English-first UI with complete Amharic
localization. - Ethiopian local timezone, optional Ethiopian clock
display and Ethiopian calendar display where supported. -
Fasting-compatible food discovery and accurate dietary/allergen
information. - Chapa-supported payment methods such as Telebirr, bank
and card, plus cash where enabled. - Customers/riders who need clear
location instructions and reliable recovery when connectivity drops.

Product principles: - Trust and price clarity before decoration. - Fast,
lightweight interfaces before visual effects. - Local usability without
assumptions or stereotypes. - One consistent server-authoritative order
lifecycle. - Human accountability for financial, account and safety
decisions. - Rider safety over speed. - Every failure state must explain
what happened and the safe next action.

------------------------------------------------------------------------

# 3. Actors and permissions

## Customer

Discover restaurants/dishes, manage cart and addresses, checkout, pay,
track, view history, receive notifications and request support.

## Restaurant portal

Receive/manage orders, maintain menu and availability, manage restaurant
profile/staff, review insights and payouts.

Suggested restaurant roles: - **Owner:** full restaurant access. -
**Manager:** orders, menu, staff within permissions and reports. -
**Kitchen staff:** preparation and readiness actions. - **Cashier:**
permitted order/payment visibility and handover. - **Analyst:**
read-only reporting.

## Rider app

Duty status, delivery offers, pickup/dropoff workflow, proof of
delivery, earnings, cash reconciliation, issue reporting and safety
support.

## Admin portal

Operations, users, restaurants, riders, orders, finance, refunds,
complaints, verification, reports, permissions and audit logs.

Suggested admin roles: - Super admin. - Operations manager. - Finance
manager. - Support agent. - Restaurant reviewer. - Rider reviewer. -
Analyst.

Enforce permissions in backend middleware/service logic, not just by
hiding UI controls. Apply least privilege. Audit sensitive actions.

------------------------------------------------------------------------

# 4. Visual direction: Market Signal

Market Signal is a modern, information-forward, editorial and locally
grounded identity. It should feel confident, warm, clear and
operationally dependable.

**Use:** warm neutral light surfaces, deep green-black dark surfaces,
restrained tomato-red primary actions, amber accent, strong typography,
real food photography and clear hierarchy.

**Avoid:** purple AI gradients, excessive glassmorphism, glowing
borders, decorative blobs, heavy animation, repeated generic card grids,
color-only statuses, fake ratings/reviews/urgency, public rider
rankings, unsafe gamification, high-frequency GPS, open chat as a core
dependency and unreviewed AI-generated menu content.

## 4.1 Color tokens

  Token               Light       Dark
  ------------------- ----------- -----------
  Background          `#F6F7F4`   `#101714`
  Surface             `#FFFFFF`   `#17211C`
  Surface secondary   `#EEF1EC`   `#202C25`
  Text                `#17211D`   `#EDF3EE`
  Muted text          `#59665F`   `#B2C0B6`
  Border              `#D9E0D9`   `#35443B`
  Primary             `#B83A25`   `#F0785E`
  Primary hover       `#982F1E`   `#FF9279`
  On primary          `#FFFFFF`   `#25110D`
  Accent              `#D6A545`   `#E4B95D`
  Success             `#276749`   `#70C59A`
  Warning             `#8B5A12`   `#E8B45C`
  Danger              `#B42318`   `#FF8177`
  Info                `#245B8F`   `#82B7EA`

Treat these as starting tokens. Verify contrast for every actual
foreground/background pairing; target WCAG 2.2 AA, at least 4.5:1 for
normal text. Never rely on color alone to convey state.

## 4.2 Typography and layout

-   English: Inter.
-   Amharic: Noto Sans Ethiopic.
-   Keep font license notices; bundle only necessary weights.
-   Body text generally 16px; metadata 12--14px without making critical
    content tiny.
-   Test Amharic line-height, wrapping and text expansion.
-   Spacing follows a 4px grid: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
-   Radii: 8, 12, 16, 24px.
-   Touch targets: aim for 44--48px minimum; larger for primary rider
    actions.
-   Dark mode uses surfaces/borders, not merely inverted colors.

## 4.3 Theme and accessibility

Offer Light, Dark and System. Persist explicit user choice; System
follows device preference. Avoid a flash of the wrong theme on web
startup.

Target WCAG 2.2 AA: semantic HTML/native roles, keyboard navigation,
visible focus, screen-reader labels, adequate contrast, reduced motion,
large touch targets, associated form errors, text resizing and Amharic
expansion. Test real devices.

------------------------------------------------------------------------

# 5. Screen and UX specification

## 5.1 Customer experience

### Home and discovery

-   Visible delivery location, editable at any time.
-   Restaurant/dish search and useful cuisine/category shortcuts.
-   Genuine open/closed status and estimates only when backed by current
    data.
-   Useful nearby/popular discovery without fabricated ranking.
-   Loading, empty, error and offline states.

### Search and restaurant detail

-   Search restaurants and dishes; useful filters only when supported by
    real data.
-   Restaurant page shows name, cuisine, operating status, genuine
    rating if available, delivery fee/estimate and categorized menu.
-   Clearly mark sold-out items and applicable minimum order/delivery
    conditions.

### Dish details and customization

-   Image, name, description, price and availability.
-   Required/optional modifiers with accurate price changes.
-   Structured dietary/allergen metadata.
-   Fasting-compatible label only when explicitly maintained/verified by
    the restaurant.
-   Add-to-cart reflects the selected options and total.

### Cart and checkout

-   **One restaurant per cart** in initial scope.
-   Edit quantities and modifiers.
-   Show subtotal, delivery fee, service fee/tax where applicable,
    discount and final total separately.
-   Revalidate price and availability before submission.
-   If price changes, explain and require confirmation.
-   Landmark-based address, map pin where available,
    gate/floor/directions, delivery note and phone.
-   Payment choices: configured Chapa methods (e.g. Telebirr, bank,
    card) and cash where enabled.
-   Server creates order/payment attempt; online payment requires
    server-side provider verification.
-   Handle pending, success, failure, expiry and unknown status.
-   Prevent duplicate order/charge when user double-taps, retries or
    returns after app closure.

### Tracking and account

-   Timeline: Placed → Accepted → Preparing → Ready → Picked up →
    Delivered.
-   Also communicate cancellation, refund and incident states.
-   Show rider/map details only when assigned and authorized.
-   Profile, verified phone, addresses, order history/receipts, payment
    history, language/theme/time preferences, notifications and support.

## 5.2 Rider app

### Home and offers

-   Clear online/offline duty control; going offline must not silently
    abandon an active job.
-   Show current assignment, available offers, earnings and cash
    reconciliation.
-   Offer details: estimated payout, pickup/dropoff areas, distance/time
    estimates, cash to collect and expiry.
-   Explain assignment factors where exposed; avoid unfair hidden
    penalties.
-   Acceptance must be atomic on backend so only one rider can win.

### Active delivery

Three stages: 1. Navigate to restaurant. 2. Confirm pickup. 3. Navigate
to customer and complete delivery.

Use large, clear controls. Never require phone interaction while moving.
Navigation may hand off to a navigation app. GPS assists but does not
alone prove pickup/delivery. Use customer PIN as primary proof where
configured. Do not show Delivered until server confirms. Provide issue
reporting for restaurant delay, customer unreachable, wrong location,
unsafe situation and vehicle issue.

### Earnings and cash

Show separately: - Gross delivery earnings. - Adjustments/bonuses. - Net
payable. - Cash collected. - Cash handed over. - Outstanding cash
balance.

**Cash collected is not rider income.** Show transaction history and
confirmed handover. Include safety/help, low-battery/network/GPS
warnings, session recovery and safe contact rules. No speed incentives
or public rider rankings.

## 5.3 Restaurant portal

### Live orders / kitchen board

Tablet-first (10--12 inch), responsive desktop. Operational columns:
New, Preparing, Ready.

Ticket shows order reference, received time, items/quantities/modifiers,
notes, payment state, prep time and next action.

Actions: accept/reject with reason, set prep time, preparing, ready,
pause incoming orders/busy mode, confirm rider handover. Use visual plus
optional sound alerts; never sound alone. Show connection/sync state.
Never claim an offline action reached the server.

### Menu and insights

-   Categories, dish list, add/edit, price, image, description,
    availability and modifiers.
-   Structured dietary information (fasting-compatible, vegetarian,
    vegan, dairy, egg, nuts, gluten and declared allergen/cross-contact
    information where applicable).
-   Restaurant maintains labels; do not infer from dish name.
-   Local draft is not server-confirmed availability until sync
    succeeds.
-   Insights show period, freshness, orders, revenue, average order
    value, popular/slow dishes, busy hours and feedback.
-   AI insight must be labeled and grounded in actual data; no
    unsupported forecasts.
-   Separate staff accounts and roles; no shared login.
-   Profile, location, hours, prep settings, busy mode, notifications
    and payout statements.

## 5.4 Admin portal

### Operations overview

Show orders, active riders, restaurants online and an attention queue:
late orders, unaccepted orders, no rider, payment issues, refund review
and incidents. Prioritize exceptions over vanity metrics.

### Order intervention

Show order/payment/delivery/incident states separately, full event
timeline, authorized party details, payment verification/reference,
complaints and responses. Actions may include assign/reassign, contact,
cancellation review, refund review and escalation. Require reason and
audit sensitive actions.

### Finance

Separate transactions, provider matching, restaurant payouts, rider
payouts, commission, cash reconciliation, refunds, discrepancies,
statements and exports.

Never conflate gross order value, customer paid, platform commission,
restaurant payable, rider payable, cash held, refunds and completed
payouts. Use ledger-driven calculations and documented formulas. No
financial mutation offline. Refunds must be authorized, idempotent and
reconciled with provider.

### Insights and governance

Reports cover orders, completion, delivery time, acceptance/preparation,
rider/restaurant performance, customer experience and finance. AI output
shows period, freshness, supporting data and method. AI must not
autonomously refund, change commission/payout, suspend accounts, approve
applications or alter permissions. Humans decide.

------------------------------------------------------------------------

# 6. Cross-app order lifecycle and state model

Do not overload one status field with unrelated state domains. Keep
separate order, payment, delivery and incident states. Map these
conceptual values to the existing schema; do not blindly rename
persisted enums.

**Order:** `PENDING_PAYMENT`, `PLACED`, `ACCEPTED`, `PREPARING`,
`READY`, `PICKED_UP`, `DELIVERED`, `CANCELLED`

**Payment:** `NOT_REQUIRED`, `PENDING`, `PROCESSING`, `SUCCEEDED`,
`FAILED`, `EXPIRED`, `REFUND_PENDING`, `PARTIALLY_REFUNDED`, `REFUNDED`,
`RECONCILIATION_REQUIRED`

**Delivery:** `UNASSIGNED`, `OFFERED`, `ASSIGNED`, `AT_PICKUP`,
`PICKED_UP`, `AT_DROPOFF`, `DELIVERED`, `FAILED`, `RETURN_REQUIRED`

**Incident:** `NONE`, `OPEN`, `UNDER_REVIEW`, `ESCALATED`, `RESOLVED`

Define allowed transitions centrally in backend domain/service logic.
Example: an order may be delivered while payment reconciliation is
pending. One domain must not misrepresent another.

### Customer flow

Location → browse/search → restaurant → dish/customize →
single-restaurant cart → address/landmark → price review → payment →
server confirmation → restaurant acceptance → rider assignment →
tracking → PIN/proof → delivered → review/support.

### Restaurant flow

New order → fetch authoritative order → accept/reject with reason →
preparing → ready → verify rider/order → handover.

### Rider flow

Online → offer → atomic accept → restaurant → pickup confirmation →
customer → cash if applicable → PIN/proof → backend confirms delivery →
earnings/cash reconciliation.

### Admin incident flow

Exception → inspect timeline/payment evidence → contact parties →
resolve/reassign/escalate/refund review → reason/audit event → notify
parties.

Failure paths to test include sold-out item, price change, closed
restaurant, payment timeout, duplicate callback, rejection, no rider,
customer unreachable, network loss, cancellation and refund.

------------------------------------------------------------------------

# 7. Backend engineering requirements

Existing Express.js/PostgreSQL backend is the foundation. Audit before
changing.

## 7.1 Architecture

-   PostgreSQL is durable source of truth for users, restaurants, menus,
    orders, payment attempts, assignments, ledger and audit records.
-   Express routes handle authentication, validation, authorization and
    delegation; keep business rules in domain/service layer.
-   Centralize state transitions and invariants.
-   Use database transactions for multi-record operations.
-   Use unique constraints/idempotency keys for duplicate-sensitive
    operations.
-   Use background jobs for retryable external side effects when needed.
-   Use WebSockets or existing real-time mechanism with
    polling/reconnect fallback.
-   Redis can help ephemeral cache/dispatch/rate-limit workloads, but is
    not a replacement for durable records.
-   Do not add infrastructure without a clear need.

## 7.2 Logical modules

Auth/sessions; users/roles; restaurants/staff; menu/modifiers;
addresses; pricing/discounts; orders/events; payments/provider adapter;
dispatch/rider assignments; rider earnings/cash; restaurant
settlements/commission; refunds; notifications; support/incidents;
reviews; reports; audit logs.

## 7.3 API and database rules

-   Preserve established API conventions; do not create duplicate
    endpoints.
-   Validate all inputs server-side; authorize every resource/action.
-   Never trust client price, fee, role, payment state, ownership or
    rider assignment.
-   Use stable error codes, safe messages, pagination and request IDs.
-   Use foreign keys, unique constraints and indexes for common filters.
-   Persist money using decimal/numeric or integer minor units, never
    floating-point.
-   Snapshot item names/prices/modifiers on order records for historical
    receipts.
-   Store canonical timestamps in UTC; format for user preferences.
-   Keep financial ledger/audit history immutable or append-only where
    required.
-   Use reversible/forward-safe migrations.

## 7.4 Order creation and pricing

Backend must authenticate customer; verify restaurant and item
availability; verify modifiers belong to restaurant/item; recalculate
item prices, fees, discounts and taxes; validate service coverage;
create order, item snapshots and payment records transactionally;
enforce idempotency; return authoritative state. Client-calculated
totals are display hints only.

## 7.5 Chapa lifecycle

-   Initiate payment from backend using server-side credentials.
-   Persist internal payment attempt and provider reference.
-   Verify status server-to-server using provider's documented
    verification process.
-   Validate amount, currency, reference and expected order/attempt.
-   Treat redirect as navigation only, not proof.
-   Verify callback/webhook authenticity as documented.
-   Make callback processing idempotent; duplicate callbacks must not
    duplicate financial effects.
-   Handle delayed/out-of-order callbacks and unknown/pending states.
-   Do not create another charge on retry without checking prior
    attempt.
-   Keep secrets server-side; redact sensitive provider metadata in
    logs.
-   Reconcile provider transactions against internal records. Cash
    collection is a separate process, not a successful online payment.

## 7.6 Ledger, payouts and cash

Use immutable financial entries or equivalent auditable ledger. Track
customer payment/collection, commission, restaurant payable, rider
payable, cash collected, cash handed over, refund lifecycle, adjustments
and settlement payouts. Document formulas. Rider cash collection is
money held for reconciliation, not earnings.

## 7.7 Dispatch and notifications

-   Atomic rider assignment; prevent two riders owning one delivery.
-   Expire offers safely; retain assignment history.
-   Handle rider offline during active delivery.
-   Make reassignment auditable.
-   Location updates only as frequently as operationally necessary.
-   Push notifications are signals to refresh server state, not source
    of truth.
-   Handle duplicate notifications, token rotation and reconnect.
-   WebSocket reconnect must refresh authoritative state; use polling
    fallback.
-   Do not leak sensitive details in lock-screen notifications.

## 7.8 Offline rules

Safe cached/read-only data: recent restaurants/menu, order history/last
known status, assigned rider job details, recent restaurant tickets and
reports marked with last-updated time.

Must require server confirmation: new order, online payment, restaurant
accept/reject, rider offer acceptance, delivery completion, refunds,
payouts, permission changes and account restrictions.

Use durable queues only for explicitly supported operations, idempotency
keys, bounded exponential backoff and conflict detection. Never replay
operations that could duplicate an order, charge, acceptance or
delivery.

------------------------------------------------------------------------

# 8. Security and privacy baseline

-   Modern password hashing; safe session/token expiry, rotation and
    revocation.
-   Rate-limit OTP, login, password reset, payment initiation and
    sensitive endpoints.
-   Validate OTP server-side; avoid account enumeration.
-   Validate/normalize input; parameterized SQL or safe ORM patterns.
-   Resource-level authorization to prevent IDOR/BOLA.
-   Safe file upload type/size/storage/access controls.
-   TLS, security headers and carefully configured CORS.
-   Never log tokens, OTPs, payment secrets or unnecessary personal
    data.
-   Least-privilege database/service credentials.
-   Audit privileged and financial actions.
-   Protect customer/rider phone and precise location from unauthorized
    access.
-   Review injection, mass assignment, session handling, upload abuse,
    authorization bypass and payment callback spoofing.

------------------------------------------------------------------------

# 9. AI boundaries and explicit exclusions

AI may summarize verified trends, explain restaurant performance using
real period data, help explore reports or draft support summaries for
human review. Label AI output; show period, freshness, evidence,
calculation and uncertainty.

AI must not autonomously issue refunds, alter payouts/commission,
suspend accounts, approve applications or change permissions. No
fabricated data.

Initial scope exclusions unless separately approved: - Multi-restaurant
checkout. - Open chat as a core dependency. - Subscriptions, blockchain
or social feed. - Public rider rankings and excessive gamification. -
High-frequency continuous GPS without clear need. - Voice ordering and
heavy animated maps. - Autonomous financial AI. - AI-generated dish
prices or unreviewed menu content.

------------------------------------------------------------------------

# 10. Frontend implementation

Suggested monorepo only if it fits existing code; do not force
migration:

``` text
apps/
  customer-web/
  restaurant-web/
  admin-web/
  customer-mobile/
  rider-mobile/
packages/
  design-tokens/
  ui-web/
  ui-native/
  localization/
  api-client/
  shared-types/
```

Share tokens, types and business contracts, not DOM components with
React Native.

Reusable components: - Button, input, password, search, select,
checkbox, radio, toggle. - Status badge, alert, toast, confirmation
dialog. - Restaurant card, dish card, order ticket, order timeline. -
Price breakdown and landmark/location field. - Modal, mobile bottom
sheet, skeleton, empty/error/offline state. - Web data table, filters,
navigation and layout primitives.

Every component documents default, hover (web), focus, pressed,
disabled, loading, error, success and selected states as relevant.

Localization: - Use established i18n library (or adopt i18next if no
current solution). - Group translations by
common/customer/restaurant/rider/admin/order/payment. - No hardcoded
user-facing strings. - Translate stable backend error codes. - Format
currency/numbers by locale. - Test Amharic expansion, wrapping, forms
and tables. - Ethiopian clock display and Ethiopian calendar are
separate preferences. - Store UTC timestamps; test Ethiopian calendar
support in target runtimes and provide fallback.

Responsive: - Customer web: mobile-first. - Customer mobile:
Android-first, one-handed. - Rider mobile: large safety-first
controls. - Restaurant: tablet-first, desktop capable. - Admin:
desktop-first, usable on smaller screens.

Performance: - Responsive WebP/AVIF images; lazy load. - Virtualized
lists for long data. - Pagination and compact API responses. - Avoid
unnecessary requests and heavy dependencies. - Lazy-load maps and large
screens. - No autoplay video or decorative animation. - Cache safe
read-only data with timestamps.

------------------------------------------------------------------------

# 11. Loading, empty, error and offline standards

**Loading:** skeletons for regions, avoid blocking the whole app and
reduce layout shift.

**Empty:** explain why no data exists and offer a useful next action;
distinguish no records from no filter matches.

**Error:** plain-language explanation, preserve input safely, offer
retry/alternative, never show stack trace.

**Offline:** clear connection state and last sync time; mark cached data
outdated; distinguish local pending action from server-confirmed action.
Never imply payment/order/financial success without server confirmation.

------------------------------------------------------------------------

# 12. Roadmap and definition of done

## Phase 0 --- Audit

Inventory apps/routes/schema/integrations; run tests/builds; map
requirements; rank risks. **Gate:** approved gap analysis and safe plan.

## Phase 1 --- Foundations

Tokens, themes, fonts, localization, shared components, accessibility.
**Gate:** all relevant apps use consistent theme and localization
without regressions.

## Phase 2 --- Core transaction

Customer discovery/cart/checkout; Chapa verification; restaurant live
orders; rider offer/active delivery; tracking and delivery PIN.
**Gate:** test order completes end-to-end without duplicate charge,
assignment or delivery.

## Phase 3 --- Operations

Admin intervention, incidents/support, rider earnings/cash, restaurant
menu/staff, finance/refunds/audit. **Gate:** common operational and
financial exceptions handled through authorized workflows.

## Phase 4 --- Insights/expansion

Reporting, evidence-backed AI, loyalty/scheduled/group features only
after core stability. **Gate:** new features do not degrade
reliability/security/performance.

Definition of done for every feature: - Existing behavior reviewed and
preserved unless approved otherwise. - Backend validation and
authorization. - Loading/empty/error/offline states. - English and
Amharic copy. - Light/dark support. - Accessibility and responsive
behavior. - Tests for success, failure, duplicate/retry and permissions
as applicable. - No secrets or sensitive data in logs. - Build/lint pass
and known limitations documented.

------------------------------------------------------------------------

# 13. Mandatory test scenarios

**Customer/payment:** double-tap checkout; timeout retry; app closes
after payment; duplicate/delayed callback; redirect success but
verification failure; price/item changes; restaurant rejection; network
loss; address outside service area.

**Restaurant:** new order while disconnected; duplicate notification;
concurrent staff actions; invalid rejection; dish becomes unavailable;
offline draft; wrong rider/order handover.

**Rider:** two riders accept same offer; offer expires during
acceptance; offline active delivery; app restart; inaccurate GPS;
customer unreachable; wrong PIN; cash discrepancy; completion without
proof.

**Admin/finance:** unauthorized refund; duplicate refund;
provider/ledger mismatch; cash discrepancy; reassignment conflict;
missing audit actor/reason; unauthorized export.

**Localization/accessibility:** long Amharic labels; Amharic keyboard;
theme change; system theme update; screen-reader statuses/errors;
keyboard-only admin; reduced motion.

------------------------------------------------------------------------

# 14. Required coding-agent deliverables

1.  Audit report and architecture inventory.
2.  Requirement mapping: implemented / partial / missing / conflicting /
    deferred.
3.  Change summary with files and rationale.
4.  Database migrations, indexes, rollback and data impact.
5.  API contracts, validation and authorization changes.
6.  UI screens/components and theme/localization coverage.
7.  Security/payment/financial notes.
8.  Test commands and results.
9.  Honest known limitations.
10. Ordered next steps.

A UI that exists without correct backend behavior, permissions, failure
states and tests is not a completed feature.

------------------------------------------------------------------------

# 15. Copy-ready first prompt for Claude Code

Read `Go_Delivery_Product_and_Technical_Handoff.md` completely. You have
access to the existing Go Delivery codebase. First perform a read-only
architecture and implementation audit. Do not modify files yet.

Inventory all apps, frameworks, package versions, routes, screens,
shared components, API clients, authentication/authorization, PostgreSQL
schema/migrations, order lifecycle, Chapa integration, notifications,
real-time mechanisms, offline behavior and tests.

Map every major requirement in the handoff to current implementation as
implemented, partial, missing, conflicting or not applicable. Identify
security, payment, financial and data-integrity risks.

Return a comprehensive audit and staged plan, including exact
files/modules likely to change, dependencies, migration risks and test
strategy. Preserve working features and contracts. Do not invent
infrastructure or silently change database enums/API behavior.

After the audit, wait for approval before broad changes. Once approved,
work in small phases, test each phase and report exactly what changed.
The backend remains authoritative for order, payment, delivery and
financial state.

------------------------------------------------------------------------

# 16. Final product standard

A customer should understand the price and trust the order status. A
restaurant should never miss an order silently. A rider should complete
delivery safely and reconcile cash correctly. An administrator should
resolve incidents and account for every financial action.

**Success is not the number of screens or animations. Success is a real
order moving reliably, safely and transparently from customer checkout
through restaurant preparation and rider handover to final financial
reconciliation.**

