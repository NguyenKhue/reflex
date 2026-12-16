# ClamTone (dev.lowtide.clamtone) — design v7
Tinnitus-relief app (Kotlin Multiplatform). No account needed. A first-run onboarding (three steps, an optional tone
measurement, the default sound, then a four-step guide over the real app) leads to four bottom tabs: Listen, Sleep,
Journal, You. The copy follows the device language, or the one picked under You › Language (nine languages).
Debug builds show Google's test ads only: a native ad on Listen (its SDK validator overlay is closed with Dismiss) and
interstitials after some navigation (closed with "Close"). Never tap the ad itself.
Never buy anything on the Premium screen: without a store key the prices read "—" and Continue is disabled.
