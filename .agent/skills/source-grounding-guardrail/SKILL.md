---
name: source-grounding-guardrail
description: Enforces strict factual grounding in docs/source-extraction.md (derived from Itinerary.docx and July 2027 Asia Backpacking Audit.docx), zero hallucinations, verificationStatus tagging, and preservation of all operational caveats.
---

# Source Grounding Guardrail

## Mandatory Rules
1. **Single Source of Truth**: Every pre-seeded date, night count, flight code, train number, ferry schedule, price, ECB FX rate, hostel name, visa limit, closure day, risk, Plan B, and URL MUST come strictly from [docs/source-extraction.md](../../docs/source-extraction.md).
2. **Zero Hallucinations**: Never invent flight departure times, prices, confirmation rules, hostel names, backup routes, or URLs not present in the extraction doc. If the user explicitly creates a new record via the UI or API (`isUserCreated: true`), mark it clearly as user-entered rather than doc-verified.
3. **Explicit Certainty Tagging**: Every seeded record that carries a `verificationStatus` field MUST use one of:
   - `VERIFIED_IN_DOC`: Directly confirmed in the late-2026 audit/itinerary docs.
   - `NEEDS_LIVE_CHECK`: Conflicting sources, 2027 tariff not yet published, or seasonal LCC schedule subject to 2–3 month adjustments (e.g., C1 IDR 1.0M vs 1.5M, Wanua 2027 tariff, Malaysian ATM RM 12 vs RM 0, Hat Yai advisory, regional LCC summer 2027 times).
   - `CONDITIONAL_WEATHER_HAZARD`: Open/operational status depends on rain, river levels, volcanic level, sulfur gas, or wildfire closures (e.g., Pai tubing, Bromo Level II 1 km crater, Ijen blue fire, Rinjani Senaru/Torean trail status).
   - `ESTIMATE_IN_DOC`: Explicitly marked `est.` or modeled range in the audit budget/itinerary.
4. **Source Provenance**: Always populate `sourceDoc` (`"Itinerary.docx"`, `"Audit.docx"`, or `"Both"`) on seeded records.
5. **Never Discard Operational Notes**: Critical ground warnings (e.g., Jerantut 16:00 ATM stop / Kuala Tahan zero ATMs, Puri Garden cash-only, My Mate's Place passport deposit, Hikers Sleep Port alcohol-free, Thai Visa 250 THB vs Mastercard 350 THB, Bukit Peninsula Grab/Gojek union bans, Full Moon closed-toe sneakers, Bali Levy applies on Java→Bali entry) MUST be stored in structured `warnings`/`notes` fields and surfaced at the point of action in the UI and exported `.ics` events.
6. **Official Government Domains**: Always set `isOfficialGov: true` for `.go.th`, `.gov.my`, `.gov.sg`, `.go.id`, `nederlandwereldwijd.nl`, `lovebali.baliprov.go.id`, `rijksoverheid.nl`, `ecb.europa.eu`, `gov.uk`, `mom.gov.sg`, `setkab.go.id`, `penanghill.gov.my`, and `duesseldorf.de`, and include anti-scam warnings against paid lookalike sites.
