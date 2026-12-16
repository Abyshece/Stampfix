# iOS platform features third-party B2C apps can build on (iOS 17 / 18 / 26 / 27, as of Dec 2026)

Note on method: about 18 searches and fetches, mostly Apple newsroom and developer pages, MacRumors, 9to5Mac, TechCrunch and Apple Developer Forums. I did not find any r/iOSProgramming thread that ranks APIs by how underused they are, so all saturation judgments below are my own inference. Several features on the requested list could not be verified within the tool budget. They are listed under Gaps and labeled as unverified background knowledge.

## Which features opened new B2C product categories?

### Takeaway
Three surfaces produced breakout consumer hits by indie or startup teams:
- **Widgets** produced Locket, which reached No. 1 in the US App Store in Jan 2022.
- **Screen Time API** produced a whole app-blocker category (Opal, one sec, ScreenZen, Jomo, plus the Brick NFC hardware puck, which reports multiple eight figures of revenue).
- **Live Activities** became standard for flight, food-delivery and sports trackers.

All three are now crowded. The pattern behind each hit was a new system surface, one emotional use case, and TikTok-friendly visual demos.

### Cited Findings
**Widgets (WidgetKit, iOS 14; interactive widgets iOS 17)**
- Locket let friends send photos that appear on each other's Home Screen widgets. Its founder, Matt Moss, credits TikTok demo videos for its growth. It launched on New Year's Day 2022, passed 2M sign-ups and hit No. 1 overall in the US App Store. — [TechCrunch](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store); [9to5Mac](https://9to5mac.com/2022/01/13/locket-app-iphone-widgets/)
- Appfigures estimated about 1.5M App Store downloads in Locket's first weeks. — [Appfigures](https://appfigures.com/resources/insights/20220114?f=5)
- German outlet OMR reported Locket at about 600,000 downloads per day at its peak via TikTok. — [OMR](https://omr.com/de/daily/locket-social-app-tiktok/)
- Apple named Locket a "Cultural Impact" winner in the 2022 App Store Awards. — [App Store story](https://apps.apple.com/us/story/id1647059807)
- Early on, Locket had only a 3.4-star rating because of widget setup and onboarding trouble. — [TechCrunch](https://techcrunch.com/2022/01/11/locket-an-app-for-sharing-photos-to-friends-homescreens-hits-the-top-of-the-app-store)
- In iOS 26, regular CarPlay gained a customizable widgets screen. Widgets from third-party iPhone apps that have no CarPlay version can now appear in the car. — [MacRumors](https://www.macrumors.com/2025/06/13/everything-new-for-carplay-on-ios-26/)
- iOS 27 WidgetKit: widgets can be customized through App Intents and dynamic styling. — [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/)

**Screen Time API (FamilyControls, ManagedSettings, DeviceActivity; iOS 15/16)**
- Apple documents the API as three frameworks: Family Controls, Managed Settings and Device Activity. Distribution requires a special Family Controls entitlement. — [Apple docs](https://developer.apple.com/documentation/screentimeapidocumentation.md)
- Third-party estimates (Adapty) for Opal: about 200K downloads and about $400K revenue per month, 30K ratings averaging 4.7. These are modeled figures, not disclosures. — [Adapty paywall library](https://adapty.io/paywall-library/opal-screen-time-for-focus/)
- Brick is a $59 battery-free NFC puck plus a free app. It launched in Sept 2023. The company claims over 500K active users in 180 countries and multiple eight figures of revenue (self-reported). — [Entrepreneur](https://www.entrepreneur.com/business-news/these-founders-built-a-device-that-solves-phone-addiction); [Fast Company](https://www.fastcompany.com/91628593/brick-night-bedtime-screentime)
- Brick has since added a "Brick Night" bedtime product. — [Fast Company](https://www.fastcompany.com/91628593/brick-night-bedtime-screentime)
- Marketplace (Nov 2025) describes "the growing business of disconnecting" and cites ScreenZen and one sec as apps that force a pause before social media. — [Marketplace](https://www.marketplace.org/story/2025/11/12/the-growing-business-of-disconnecting)
- Fortune (Feb 2026) frames the trend as an "analog Gen Z" movement: Bloom, Brick, app blockers and dumb phones. — [Fortune](https://fortune.com/2026/02/13/analog-gen-z-phone-addiction-bloom-brick-app-blockers-dumb-phones-social-media/)

**Live Activities and Dynamic Island (ActivityKit, iOS 16.1)**
- iOS 18 added broadcast push notifications through APNs channels, which reach many users' Live Activities at once (for example sports scores). A channel's lifecycle is independent of the Live Activity. — [WWDC24 session 10069](https://developer.apple.com/wwdc24/10069); [Ably docs](https://ably.com/docs/push/live-activities)
- iOS 26 changes:
  - Scheduled Live Activities (start at a set time, as Apple's Sports app does) are now available to all third-party apps.
  - Live Activities appear automatically on the CarPlay Home Screen.
  - They appear in the macOS Tahoe menu bar via iPhone Mirroring.
  - iPadOS 26 Background Tasks can drive Live Activities.
  - Wallet boarding-pass Live Activities can be shared.
  - Sources: [9to5Mac](https://9to5mac.com/2025/12/04/ios-26-made-live-activities-even-better-on-iphone-heres-whats-new/); [MacRumors CarPlay](https://www.macrumors.com/2025/06/13/everything-new-for-carplay-on-ios-26/)

**Camera Control and Lock Screen capture (iOS 18, iPhone 16+)**
- Halide added focus and exposure control (up to ±6 EV) on the Camera Control button. With iOS 18 it also became selectable as the Lock Screen and Control Center camera through the Lock Screen capture extension. — [MacRumors](https://www.macrumors.com/2024/10/01/halide-camera-control-new-features/); [AppAdvice](https://appadvice.com/post/camera-app-halide-updated-with-more-iphone-16-camera-controls/780734)

### Inferences
- Hits came from apps that turn a system surface into a social or emotional loop: photos from friends on the Home Screen, friction against doomscrolling. Utility alone did not do it.
- App blockers are saturated: Opal, one sec, ScreenZen, Jomo, Brick and many clones. The open angles are pairing the API with hardware (as Brick did), niche audiences (students, ADHD, couples, parents of teens), or new triggers such as an NFC tag, a workout completed, AlarmKit wake-ups or location.
- Widgets are saturated for generic widgets (Widgetsmith-style). Social or ambient widgets, and widgets in new places (CarPlay, StandBy, Mac), are less crowded.
- Live Activities are near-default for logistics apps. Scheduled and broadcast Live Activities (iOS 26 / 18) are still underused by indies, for example community events, local sports leagues, creator drops and group timers.

### Gaps
- No verified download or revenue figures for one sec, ScreenZen or Jomo. Opal figures are third-party estimates.
- No source located for Widgetsmith's numbers, or for which interactive-widget (iOS 17) apps became hits.
- No hard data on how many apps adopt Lock Screen camera capture or Control Center controls.

## Which iOS 26 / 27-era features are newest and least exploited?

### Takeaway
The newest open surfaces fall into four groups:
- **Apple AI stack:** Foundation Models (iOS 26), now expanding in iOS 27 to multimodal, Private Cloud Compute and third-party models; Core AI (iOS 27); Siri intent and entity schemas plus View Annotations (iOS 27).
- **System integration points:** Visual Intelligence app integration, AlarmKit, scheduled Live Activities, CarPlay widgets and Live Activities.
- **Regulation-driven openings:** Declared Age Range, EU wearable interoperability, Japan's MSCA openings, NFC/HCE.
- **Early Foundation Models adopters:** mostly existing apps adding small conveniences (Day One, Crouton, Dark Noise, Signeasy). I found no standalone hit built on these features yet, which is the opportunity.

### Cited Findings
**Foundation Models framework (iOS 26, Sept 2025)**
- Gives apps on-device access to the Apple Intelligence model: offline, private, free inference, with guided generation and tool calling. Day One was the launch partner. — [Apple Newsroom Jun 2025](https://www.apple.com/newsroom/2025/06/apple-supercharges-its-tools-and-technologies-for-developers/)
- Early uses (TechCrunch, Oct 2025):
  - Day One: entry highlights and title suggestions
  - Capture: category suggestions
  - Crouton: recipe tags, timer names, steps
  - Signeasy: contract summaries
  - Dark Noise: describe a soundscape and generate it
  - SwingVision
  - TechCrunch notes the models are small, so features are "quality of life" rather than workflow changes.
  - Source: [TechCrunch](https://techcrunch.com/2025/10/03/how-developers-are-using-apples-local-ai-models-with-ios-26/)
- Apple's Sept 2025 roundup also cites SmartGym, Stoic and CellWalk. — [Apple Newsroom Sep 2025](https://www.apple.com/ca/newsroom/2025/09/apples-foundation-models-framework-unlocks-new-intelligent-app-experiences/)
- iOS 27 (WWDC June 8, 2026) additions:
  - Multimodal (image) prompts
  - On-device Vision tools (OCR, barcode)
  - Dynamic Profiles (swap models, tools and instructions mid-session)
  - A language-model protocol that accepts any model, including cloud Claude and Gemini
  - An Evaluations framework
  - An fm CLI and Python SDK
  - Apple Foundation Models on Private Cloud Compute at no cloud API cost, for Small Business Program members with under 2M first-time downloads
  - Sources: [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/); [Apple Newsroom Jun 2026](https://www.apple.com/uk/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)

**Core AI (iOS 27, new)**
- A Swift API to load, specialize and run custom on-device models, including full-scale LLMs, with zero server dependency or token cost. Optimized for unified memory and the Neural Engine. — [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/)

**App Intents and Siri (iOS 27)**
- Entity schemas feed app content into the Spotlight semantic index, so Siri can surface it with attribution to the app.
- Intent schemas let people act through natural language without predefined phrases.
- The View Annotations API maps on-screen views to entities ("onscreen awareness").
- A new AppIntentsTesting framework validates the integration.
- Source: [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/)

**Visual Intelligence integration (iOS 26)**
- Apps can plug their visual search into Visual Intelligence through App Intents; results deep-link into the app. Etsy was the launch example. — [Apple Newsroom Jun 2025](https://www.apple.com/newsroom/2025/06/apple-supercharges-its-tools-and-technologies-for-developers/); [Apple: What's new in iOS 26](https://developer.apple.com/ios/whats-new)

**AlarmKit (iOS 26)**
- Gives system-level alarm access that was previously reserved for the Clock app.
- Alarms are full-screen, can sound through Focus, and appear on the Lock Screen. They require a user permission prompt.
- Source: [MacRumors](https://www.macrumors.com/2025/06/11/ios-26-third-party-alarm-apps/); [WWDC25 session 230](https://developer.apple.com/videos/play/wwdc2025/230/)
- Example adopter: RealAlarm (Korea). — [App Store](https://apps.apple.com/app/id6748179827)
- Reliability bugs reported on Apple Developer Forums:
  - Alarms set on iOS 26.1 stop ringing after an upgrade to 26.2 beta 3 — [Forum thread](https://developer.apple.com/forums/thread/809398)
  - Dense fan-out schedules fire late or not at all on locked devices — [Forum thread](https://developer.apple.com/forums/thread/825427)
- A reviewer found no way for the app to detect when a user swipes an alarm away. — [MacRumors](https://www.macrumors.com/2025/06/11/ios-26-third-party-alarm-apps/)

**Declared Age Range API (iOS 26) and PermissionKit**
- Apps get an age range rather than a birthdate, and parents control sharing. — [Apple Newsroom Jun 2025](https://www.apple.com/newsroom/2025/06/apple-supercharges-its-tools-and-technologies-for-developers/)
- iOS 26.2 added APIs for the Texas parental-consent law (SB2420). — [MacRumors](https://www.macrumors.com/2025/11/04/ios-26-2-texas-age-verification-law/)
- On June 3, 2026, a court lifted the injunction on Texas SB2420. New Texas accounts are covered; developers request age data through Declared Age Range and use PermissionKit's Significant Change API for significant changes. — [Apple Developer News](https://developer.apple.com/news/?id=sg176nne)
- Utah (new accounts from May 6, 2026), Louisiana (from July 1, 2026), Brazil, Australia and Singapore also have requirements. New API signals indicate whether regulations apply to a user. — [Apple Developer News](https://developer.apple.com/news?id=f5zj08ey)
- Data shared under these laws may be used only for age verification. — [Loeb & Loeb](https://www.loeb.com/en/insights/publications/2025/12/app-store-age-verification-laws-trigger-new-federal-and-state-childrens-privacy-requirements)

**EU DMA interoperability (iOS 26.3 to 26.5)**
- EU users can pair third-party wearables with AirPods-style proximity pairing. Third-party smartwatches can receive and act on notifications, but forwarding goes to only one device at a time, which turns off Apple Watch notifications.
- Forwarded notifications and Live Activities may not be used for ads, profiling, model training or location monitoring.
- Sources: [MacRumors](https://macrumors.com/2026/05/11/ios-26-5-eu-third-party-wearable-changes); [MacRumors 26.3](https://www.macrumors.com/2025/12/22/ios-26-3-dma-airpods-pairing/)
- Wi-Fi Aware (peer-to-peer Wi-Fi) is available globally, unlike the EU-only items. — [Daring Fireball](https://daringfireball.net/2025/11/apple_eu_dma_iphone_accessories_wi-fi_sync)
- The EU's specification decision covers 9 connectivity features: notifications, peer-to-peer Wi-Fi, close-range file transfer, automatic Wi-Fi connection and others. — [EU DMA portal](https://digital-markets-act.ec.europa.eu/businesses-portal/interoperability/apple-specification-proceedings-interoperability-connected-devices-and-request-based-process_en)

**Japan MSCA (iOS 26.2, Dec 2025)**
- Alternative app marketplaces (Apple-authorized) and alternative payments or link-outs are allowed.
- Apps distributed outside the App Store pay a 5% commission on digital goods.
- Notarization review applies to all apps.
- iOS adds browser and search choice screens, plus default-app controls for navigation apps and app marketplaces.
- Source: [Apple Newsroom Dec 2025](https://www.apple.com/uk/newsroom/2025/12/apple-announces-changes-to-ios-in-japan)

**NFC / HCE / secure element**
- In the EEA (iOS 17.4+), apps can do HCE contactless payments plus car keys, closed-loop transit, badges, home and hotel keys, memberships and tickets. — [Apple Developer](https://developer.apple.com/support/hce-transactions-in-apps)
- Since iOS 18.1, NFC/SE access has extended outside the EU, with reported coverage of the US, UK, Canada, Australia, Japan, New Zealand and Brazil. It requires an agreement with Apple and fees. — [MacRumors](https://www.macrumors.com/2024/08/14/apple-opening-up-iphones-nfc-chip-to-developers/); [AppleInsider](https://appleinsider.com/articles/24/08/14/apple-grants-us-developers-the-same-nfc-features-it-was-forced-to-provide-in-europe)
- Curve and PayPal offer NFC payments on iOS in Europe. A February 2026 roadmap describes what comes next for NFC. — [MacRumors Feb 2026](https://macrumors.com/2026/02/04/new-roadmap-outlines-whats-next-for-nfc)
- EU banks can now deploy their own NFC issuer wallets. — [Entrust Mar 2026](https://www.entrust.com/ja/blog/2026/03/nfc-issuer-wallet-for-ios)

**Other iOS 26 / 27 items**
- Liquid Glass, and Icon Composer for layered icons with tint and clear modes. — [Apple Newsroom Jun 2025](https://www.apple.com/newsroom/2025/06/apple-supercharges-its-tools-and-technologies-for-developers/)
- Managed Background Assets, with 200GB of Apple hosting per developer membership. — [Apple Newsroom Jun 2025](https://www.apple.com/newsroom/2025/06/apple-supercharges-its-tools-and-technologies-for-developers/)
- iOS 27: a Liquid Glass transparency slider for users. — [Apple Newsroom Jun 2026](https://www.apple.com/uk/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)
- iOS 27: a Music Understanding framework (on-device audio analysis across six dimensions). — [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/)
- iOS 27: a NowPlaying framework covering the Lock Screen, Control Center, Dynamic Island and CarPlay. — [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/)
- iOS 27: Center Stage front-camera APIs. — [Apple: What's new in iOS 27](https://developer.apple.com/ios/whats-new/)

### Inferences
- **Least exploited and most promising for indies, in rough order:**
  1. Foundation Models used as the core of a consumer product rather than a side feature. The iOS 27 PCC free tier under 2M downloads removes inference cost for small developers.
  2. AlarmKit combined with Screen Time or social mechanics (wake-up accountability, sleep or doomscroll locks), despite current reliability bugs.
  3. iOS 27 Siri schemas and View Annotations, a fresh discovery channel through Siri and Spotlight.
  4. Visual Intelligence integration for shopping, identification or collecting apps.
  5. The Music Understanding framework (new in iOS 27, with no obvious consumer hit yet).
  6. CarPlay widgets and Live Activities for apps that have no CarPlay entitlement.
  7. Scheduled and broadcast Live Activities.
- Regulation-driven APIs (Declared Age Range, PermissionKit) are compliance-heavy. They are a B2C opportunity mainly for teen-safe social or family apps.
- DMA, NFC and MSCA openings are geographically limited and require business agreements, so they suit funded startups (wallets, keys, wearables) more than viral indie apps.

### Gaps
- No adoption counts found for AlarmKit, Visual Intelligence, Foundation Models or Lock Screen / Control Center controls. "Underused" is inferred from the lack of reported hits.
- iOS 27 shipped in Sept 2026 (assumed), but no post-launch adoption coverage was retrieved.
- Not verified this session (background knowledge, needs confirmation before use):
  - Control Center / Lock Screen ControlWidget (iOS 18) and the Action Button
  - Journaling Suggestions API (iOS 17.2)
  - LockedCameraCapture details
  - AccessorySetupKit (iOS 18)
  - The Translation framework (iOS 17.4/18) and the iOS 26 Live Translation / Call Translation API
  - HealthKit medications and State of Mind (iOS 18/26)
  - Contacts limited-access picker (iOS 18), and its impact on social growth loops
  - Genmoji and Image Playground APIs
  - iOS 26 call screening and CallKit
  - SMS filtering
  - Keyboard extensions
  - Safari web extensions
  - Focus filters
  - App Clips
  - SharePlay
  - iMessage apps and stickers
  - Passkeys
  - Writing Tools
  - BGContinuedProcessingTask (iOS 26)

## What technical and App Review limits constrain each feature?

### Takeaway
The main constraints:
- **Screen Time apps** need a manually granted Family Controls entitlement (per-extension, often slow) and suffer API reliability bugs.
- **Live Activities** are capped at 8 hours active, with throttled updates.
- **AlarmKit** needs user permission and has had bugs.
- **NFC/HCE** needs Apple agreements, fees and regional eligibility.
- **Age-range data** is legally restricted to age verification.
- **Foundation Models** are small on-device models, with PCC free only under a download cap.

### Cited Findings
- **Screen Time:**
  - The distribution entitlement must be requested, and indie developers report waits of 2+ weeks with no tracking. — [Forum 806301](https://developer.apple.com/forums/thread/806301); [Forum 809208](https://developer.apple.com/forums/thread/809208)
  - Each extension (Shield Configuration, DeviceActivityMonitor) needs separate approval. — [Forum 809208](https://developer.apple.com/forums/thread/809208)
  - Automated App Review can reject under guideline 2.5.1 when Screen Time APIs are used without the entitlement. — [Forum: Family Controls tag](https://developer.apple.com/forums/tags/family-controls)
  - Shielding an app (e.g. Instagram) also suppresses its notifications, DeviceActivity threshold events sometimes fail to fire, and tokens change unpredictably. — [Forum: Family Controls tag](https://developer.apple.com/forums/tags/family-controls)
  - Blocking does not work for external TestFlight testers in some cases. — [Forum 784981](https://developer.apple.com/forums/thread/784981)
- **Live Activities:**
  - Active for at most 8 hours unless ended earlier. After ending, they can stay on the Lock Screen up to 4 more hours (12 hours total). — [Apple Forum 797676](https://developer.apple.com/forums/thread/797676); [OneSignal](https://documentation.onesignal.com/docs/live-activities)
  - Apple publishes no official broadcast throttle figure. Community guidance is about 1 update per second per activity. Developers report a large gap between published and delivered broadcast notifications. — [Forum 827808](https://developer.apple.com/forums/thread/827808); [Forum 792916](https://developer.apple.com/forums/thread/792916)
- **AlarmKit:** requires explicit user authorization, and alarms can break across OS updates (bug reports above). — [MacRumors](https://www.macrumors.com/2025/06/11/ios-26-third-party-alarm-apps/)
- **Foundation Models:** the on-device model is small compared with frontier models. — [TechCrunch](https://techcrunch.com/2025/10/03/how-developers-are-using-apples-local-ai-models-with-ios-26/) Free PCC access applies only to Small Business Program members with under 2M first-time downloads. Apple Intelligence works only on supported devices and in supported regions. — [Apple Newsroom Jun 2026](https://www.apple.com/uk/newsroom/2026/06/apple-aids-app-development-with-new-intelligence-frameworks-and-advanced-tools/)
- **NFC/HCE:** gated by Apple security requirements (Secure Enclave, biometrics), with an Apple agreement and fees; full scope is EEA-first. — [Apple Developer](https://developer.apple.com/support/hce-transactions-in-apps); [TechRadar](https://techradar.com/phones/iphone/ios-181-will-open-up-apple-pay-on-your-iphone-but-that-could-be-a-mixed-blessing)
- **EU wearables:** notifications forward to one device at a time, with no ad, profiling or model-training use. — [MacRumors](https://macrumors.com/2026/05/11/ios-26-5-eu-third-party-wearable-changes)
- **Age range:** use is limited to age verification by state law, and age ratings must be accurate. — [Loeb & Loeb](https://www.loeb.com/en/insights/publications/2025/12/app-store-age-verification-laws-trigger-new-federal-and-state-childrens-privacy-requirements)
- **Japan:** distribution outside the App Store carries a 5% commission and requires Notarization. — [Apple Newsroom Dec 2025](https://www.apple.com/uk/newsroom/2025/12/apple-announces-changes-to-ios-in-japan)

### Inferences
- The Screen Time entitlement wait is a real moat. Teams already approved have an advantage over fast clones, so new entrants should apply early.
- The 8-hour Live Activity cap rules out "all-day" ambient Live Activities. Use widgets or Control Center controls for persistent presence, and Live Activities for bounded events.

### Gaps
- Widget refresh budgets: Apple's figure (roughly 40 to 70 timeline reloads per day for frequently viewed widgets) comes from background knowledge and was not re-verified this session.
- No verified figures on BGTaskScheduler limits, App Clip size limits (15MB, rising to 50MB / 100MB in iOS 17+), or keyboard-extension memory limits. All are background knowledge only.
