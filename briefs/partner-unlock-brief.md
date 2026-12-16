# Developer brief: Partner Unlock (iOS)

> **How to use this file:** put it in the root of a new, empty repository as `docs/BRIEF.md`, and copy the "Rules for the agent" section into `CLAUDE.md`. Then start Claude Code **on a Mac with Xcode 16 or later** and say: *"Read docs/BRIEF.md and start Milestone 0."* Screen Time APIs do not run in the iOS Simulator. Every milestone ends with a test on a **physical iPhone**, done by the human.

---

## 1. Product in one paragraph

An app blocker in which **only a chosen partner can unlock your apps**. The user picks distracting apps, and they are shielded with Apple's Screen Time API. When the user opens one, the shield offers just one way out: *"Ask Sam for 15 minutes."* The partner gets a push notification with **Approve / Deny** buttons. On approval, the apps unlock for 15 minutes and then lock again automatically. Both people see a shared streak in a widget. Every new user has to invite a partner, and that invite is the growth loop.

**What it competes against:** Opal, one sec, ScreenZen and Jomo, which the user unlocks themselves; Brick, which costs $59 and can be bypassed; Covenant Eyes, which sends reports but gives the partner no approve button. As far as we know, no app lets an adult partner approve an unlock in real time.

## 2. Scope

### In the MVP (Milestones 0–4)
- Sign in with Apple
- Pairing with one partner by invite link
- Picking apps, categories and websites to block (Apple's picker)
- A custom shield screen with an "Ask partner" action
- The request sent to the partner as a push with Approve / Deny actions
- On approval: unlock for 15 minutes, then automatic re-lock
- Safety: an always-allowed list, a slow emergency unlock, and unpairing with notice
- Detection of turned-off protection, with a notice to the partner
- Shared streak, shown in the app and in a Home and Lock Screen widget
- Paywall (RevenueCat): free tier, a lifetime unlock and a group annual plan

### Later (v2, do not build now)
- The request as a Live Activity (push-to-start, buttons on the Lock Screen)
- An App Clip, so a partner can approve without installing the app
- Groups (one user, several partners; first approval wins)
- Approving from Android or the web through a signed link
- Scheduled blocks, such as weekdays 9–17

### Never
- Sending app names, usage time or browsing data off the device. Apple's tokens are opaque by design; keep it that way.
- Any way for a partner to lock someone in permanently or remotely, or to block extra apps.
- Private APIs, MDM profiles or VPN-based blocking.

## 3. Tech stack (decided; do not change without asking)

| Layer | Choice |
|---|---|
| Language / UI | Swift 6, SwiftUI, strict concurrency |
| Minimum iOS | 17.2, needed for push-to-start Live Activities in v2 |
| Project generation | **XcodeGen** (`project.yml`). Never hand-edit `.pbxproj`. |
| Shared logic | Local Swift package `PartnerCore` (pure Swift, no Apple frameworks, runnable with `swift test`) |
| Backend | **Supabase**, EU region: Postgres with row-level security (RLS), Auth (Sign in with Apple), Edge Functions (Deno/TypeScript), `pg_cron` |
| Push | APNs over HTTP/2 with token auth (.p8 key), sent from an Edge Function |
| Payments | StoreKit 2 through the **RevenueCat** SDK |
| Analytics | TelemetryDeck (privacy-friendly, no personal data) |
| Invite links | Universal links on our domain (`/i/<code>`), with an `apple-app-site-association` file served statically |

## 4. Xcode targets

All targets share one **App Group** (`group.<bundle-prefix>.partnerunlock`) for the block selection, state and widget data.

| Target | Type | Needs Family Controls entitlement | Job |
|---|---|---|---|
| `PartnerUnlock` | App | yes | Onboarding, picker, pairing, partner inbox, paywall |
| `ShieldConfig` | Shield Configuration extension | yes | Draws the branded shield ("Locked by your pact with Sam") |
| `ShieldAction` | Shield Action extension | yes | Handles the "Ask partner" button |
| `ActivityMonitor` | Device Activity Monitor extension | yes | Re-locks when the 15-minute window ends; daily heartbeat interval |
| `NotifService` | Notification Service extension | maybe (spike) | Tries to unlock in the background when the approval push arrives |
| `Widgets` | WidgetKit extension | no | Streak widgets (Live Activity UI in v2) |

> ⚠️ **Human:** the Family Controls *distribution* entitlement must be requested from Apple separately **for every bundle ID marked yes**. Do this on day one; it can take weeks. Development builds work on your own device without it.

## 5. Key Apple APIs and how to use them

- **Authorization:** `try await AuthorizationCenter.shared.requestAuthorization(for: .individual)`. Check `authorizationStatus` on every launch.
- **Selection:** `FamilyActivityPicker` writes into a `FamilyActivitySelection`, which is `Codable`. Persist it as JSON in the App Group. Store a user-chosen **label** ("Social", "Games") next to it. This label is the only thing the partner ever sees.
- **Shielding:** use a named store, `ManagedSettingsStore(named: .init("pact"))`. Set `shield.applications`, `shield.applicationCategories = .specific(...)` and `shield.webDomains`. To unlock, set them to `nil`. To lock, apply the saved selection again. Put this in **one** function, `ShieldController.apply(locked: Bool)`, inside the App Group code that every target links.
- **Re-locking:** `DeviceActivityCenter().startMonitoring(.unlockWindow, during: schedule)`, where the schedule runs from now to now + 15 minutes. **Apple's minimum schedule length is 15 minutes.** In `ActivityMonitor.intervalDidEnd`, call `apply(locked: true)` and write the event to the App Group. Also keep a 24-hour repeating `.heartbeat` schedule.
- **Shield button:** `ShieldActionDelegate.handle(action:for:completionHandler:)`. Developers report that this extension **cannot open the containing app**. Plan:
  1. Write `pendingRequest = {label, createdAt}` to the App Group.
  2. Try a direct network call to the `create-request` Edge Function. Whether networking works in this extension is **unverified**; Milestone 0 tests it.
  3. Either way, post a local notification, *"Tap to send your request to Sam"*, which opens the app; the app then sends any pending request.
  4. Return `.defer`.
- **Partner actions:** a `UNNotificationCategory` "UNLOCK_REQUEST" with the actions `approve` (`.authenticationRequired`) and `deny`, without `.foreground`. Handle them in `UNUserNotificationCenterDelegate.didReceive` by calling the `respond-request` Edge Function.
- **Requester unlock after approval:** the order of attempts is part of Milestone 0.
  - **A.** A `mutable-content` push, where `NotifService` calls `ShieldController.apply(locked: false)` and starts the 15-minute window. It is **unknown** whether this extension may use ManagedSettings and DeviceActivity, so test it.
  - **B.** A silent `content-available` push that wakes the app. This is throttled by iOS and not reliable.
  - **C.** Fallback: a visible notification, *"Sam approved 15 min, tap to unlock"*. Tapping it opens the app, which unlocks. **C must always work. A and B are improvements on it.**
- **Widgets:** a timeline read from the App Group. Call `WidgetCenter.shared.reloadAllTimelines()` whenever the streak changes.

## 6. Backend (Supabase)

### Tables (all with RLS: users can see only their own rows and their pair's rows)
```sql
profiles(id uuid pk references auth.users, display_name text, created_at timestamptz)
devices(id uuid pk, user_id uuid, apns_token text, env text check (env in ('sandbox','production')), updated_at timestamptz)
pairs(id uuid pk, requester_id uuid, partner_id uuid, status text check (status in ('pending','active','leaving','ended')),
      leave_requested_at timestamptz, created_at timestamptz)
invites(code text pk, pair_id uuid, expires_at timestamptz, accepted_at timestamptz)
unlock_requests(id uuid pk, pair_id uuid, label text, minutes int default 15,
      status text check (status in ('pending','approved','denied','expired','emergency')),
      created_at timestamptz, decided_at timestamptz)
heartbeats(user_id uuid pk, last_seen timestamptz, authorized boolean)
streak_days(pair_id uuid, day date, kept boolean, primary key(pair_id, day))
settings(pair_id uuid pk, daily_auto_approve int default 0, quiet_start time, quiet_end time)
```
**MVP rule:** one active pair per requester. The table allows several pairs for v2.

### Edge Functions
| Function | Does |
|---|---|
| `create-invite` | Makes a 6-character code with a 72-hour expiry and returns the link |
| `accept-invite` | Validates the code and activates the pair |
| `create-request` | Rate limit: at most 1 pending request per pair and 6 a day. Applies auto-approve if the pair has it set. Pushes to the partner. |
| `respond-request` | Partner only. Sets the status and pushes the result to the requester. |
| `heartbeat` | Upserts `heartbeats` |
| `leave-pair` | Sets `leaving`. A cron job ends the pair 24 hours later and notifies both people. |
| `cron-sweeper` (pg_cron, every 5 min) | Expires requests older than 10 minutes, finishes leaving pairs, flags heartbeats older than 48 hours or `authorized=false` and notifies the partner ("Alex's protection looks off"), and closes the previous day's streak |

APNs keys live in Supabase secrets, never in the app or the repository.

## 7. Safety rules (these are also App Review requirements)
1. **Always allowed:** Phone, Messages, Maps and an emergency contact are never shielded. The picker UI must say so.
2. **Emergency unlock:** after holding a button for 3 seconds and a 10-minute countdown, the user unlocks without the partner. The partner is notified, and the streak breaks.
3. **Leaving:** a user can always unpair. It takes effect after 24 hours, and the partner is told.
4. **Partner powers are limited** to approving or denying a request. A partner can't add apps, extend locks or see usage.
5. **Honesty about removal:** if the app is deleted or permission is revoked, it can't be prevented. The partner is told through the heartbeat check, and the app says so in onboarding.

## 8. Milestones and acceptance criteria

**Milestone 0: technical test (most important)**
A throwaway app with the six targets that proves the loop on a real iPhone. A second device or a curl script plays the partner.
- [ ] Authorization, picker and shield work on an iPhone running iOS 17.2 or later
- [ ] The shield button leads to a request reaching the backend. Record whether the direct network call worked or the notification fallback was needed.
- [ ] An approval push unlocks the apps, and they re-lock after 15 minutes ±1 minute while the phone stays locked
- [ ] Unlock attempts A, B and C each tested, with results written to `docs/SPIKE_RESULTS.md`
- [ ] The full loop succeeds 20 times out of 20 with path C

**Milestone 1: foundations.** XcodeGen project, `PartnerCore` package with unit tests, Supabase schema and RLS migrations, Sign in with Apple, device token registration.

**Milestone 2: pairing and blocking.** Onboarding (explain, grant authorization, pick apps, name the label, invite partner), universal-link invites, partner onboarding, shield UI.

**Milestone 3: the request loop.** Shield action, request, partner actions, unlock and re-lock using the best path from Milestone 0, rate limits, expiry, auto-approve, quiet hours.

**Milestone 4: safety, streaks, widget, paywall.** Emergency unlock, leaving, heartbeat alerts, streak logic, widgets, RevenueCat paywall.
- **Free:** 1 partner and 1 blocked label.
- **Lifetime ($29.99):** unlimited labels and custom unlock lengths.
- **Group plan ($19.99/year):** reserved for v2.

**Ready for TestFlight when:** a new pair can install, pair, block, request, approve, unlock and re-lock with no help. All safety rules work. Nothing personal except the display name leaves the device.

## 9. Testing
- `PartnerCore` holds the state machines (request lifecycle, streak rules, rate limiting, quiet hours). Keep them pure so `swift test` runs them anywhere, including CI on Linux.
- Edge Functions have Deno tests: `supabase functions serve` plus `deno test`.
- RLS has SQL tests proving that a user can't read another pair's rows.
- Anything that touches Screen Time APIs gets a **manual device checklist** in `docs/DEVICE_TESTS.md`, which the human runs at the end of each milestone.

## 10. Human-only tasks (the agent must ask; it cannot do these)
- [ ] Apple Developer Program ($99/year). Team ID and bundle prefix go in `project.yml`.
- [ ] Request the Family Controls distribution entitlement for `PartnerUnlock`, `ShieldConfig`, `ShieldAction`, `ActivityMonitor` and `NotifService` if it is used
- [ ] Create the App Group, the APNs .p8 key and the Sign in with Apple service
- [ ] Create the Supabase project (EU region) and add the APNs key and IDs as secrets
- [ ] Register the domain and host `apple-app-site-association`
- [ ] Create the RevenueCat account and the App Store Connect products
- [ ] Write a privacy policy, terms and an Impressum (needed for Germany and the EU)
- [ ] Run tests on a physical device every milestone, then TestFlight

## 11. Rules for the agent (copy into CLAUDE.md)
- Work one milestone at a time. Start with Milestone 0 and don't build product UI before `docs/SPIKE_RESULTS.md` exists.
- Never hand-edit `.pbxproj`; change `project.yml` and run `xcodegen`.
- All shield changes go through `ShieldController`. No other code touches `ManagedSettingsStore`.
- Keep business logic in `PartnerCore` with tests. Targets stay thin.
- No secrets in the repository. Use `.xcconfig` files that are gitignored, plus Supabase secrets.
- Never send app names, tokens, usage data or browsing data off the device. Never weaken the safety rules in section 7.
- If an Apple API doesn't behave as this brief says, stop, write down what you saw in `docs/SPIKE_RESULTS.md`, and ask. Don't invent workarounds that use private APIs.
- Building and running on a device needs the human. Say exactly what to test and what result to report back.

## 12. Open questions to settle in Milestone 0
1. Can the Shield Action extension make network requests?
2. Can a Notification Service extension change ManagedSettings and start DeviceActivity monitoring?
3. How reliably does the 15-minute `intervalDidEnd` fire on a locked phone in Low Power Mode?
4. What exactly happens to shields when the app is deleted or authorization is revoked, and can the heartbeat check detect it within 48 hours?

## 13. Running costs (for reference)
Apple Developer $99/year. Supabase free tier, then about $25/month (Pro) up to tens of thousands of users. APNs is free. RevenueCat is free under about $2.5k monthly revenue, then about 1%. Apple takes 15% of revenue under the Small Business Program. Most of the budget goes to marketing (creator videos), not infrastructure.
