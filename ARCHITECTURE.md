# Kabatha Digital Ecosystem — Integration Architecture

**Status:** Architecture baseline; deployment and runtime checks still required per application.
**Last reviewed:** 2026-11-29

## 1. Goal

Connect Imara Milk Delivery Hub, KinTrack, the NYOTA Participant Portal, KCDI, and the Resume portfolio as a coherent ecosystem without merging their repositories or databases.

The Resume site is the public catalogue and navigation hub. Each application remains independently deployable and owns its own domain data.

## 2. Repository and stack inventory

| Product | Repository | Current stack evidenced in repository/context | Responsibility |
|---|---|---|---|
| Imara Milk Delivery Hub | [ImaraMilk-DeliveryHub](https://github.com/NyotaProjectLaikipia2026cohort8/ImaraMilk-DeliveryHub) | HTML/CSS/JavaScript PWA, GitHub Pages, Google Apps Script, Google Sheets | Customers, delivery orders, status history, staff, messages, customer locations |
| KinTrack | [KinTrack-App](https://github.com/classassistliam/KinTrack-App) | Firebase project, Firestore, Firebase Functions; browser PWA with Android background tracking as a later capability | Consent-based temporary location sharing and safety sessions |
| Resume / portfolio | [PHOTO-FOLIO](https://github.com/NyotaProjectLaikipia2026cohort8/PHOTO-FOLIO) | Static HTML/CSS/JavaScript on GitHub Pages; separate Google Apps Script contact endpoint | Public profile, project catalogue, documentation and contact |
| NYOTA Participant Portal | [Jedida-Nzuki](https://github.com/NyotaProjectLaikipia2026cohort8/Jedida-Nzuki) | Web frontend, Cloudflare Worker gateway, Google Apps Script API, Google Sheets | Participant registration, authentication lookup, participant/admin messaging, audit trail |
| KCDI | [Kenya-climate-disease-intelligence](https://github.com/NyotaProjectLaikipia2026cohort8/Kenya-climate-disease-intelligence) | Python data application; intended Streamlit workflow | Kenya climate/disease analysis, visualisation, alerts and reports |

**Inventory caveats:** The KinTrack repository is not currently visible through the connected GitHub account, so its current source tree and deployment configuration have not been independently audited in this session. The KCDI README describes a functional prototype with synthetic data, not a production public-health surveillance service. KCDI's exact deployment target and dependency manifest must be confirmed from its repository.

## 3. Target architecture

```mermaid
flowchart TB
  U[Visitors / authorised users] --> HUB[Resume: public ecosystem directory]
  HUB --> I[Imara PWA]
  HUB --> K[KinTrack PWA]
  HUB --> N[NYOTA Portal]
  HUB --> D[KCDI Analytics]

  I --> IG[Imara API adapter]
  IG --> GAS1[Existing Imara Apps Script]
  GAS1 --> S1[(Imara Google Sheets)]

  K --> KF[Firebase Functions / Auth]
  KF --> FS[(KinTrack Firestore)]

  N --> CW[NYOTA Cloudflare Worker]
  CW --> GAS2[NYOTA Apps Script]
  GAS2 --> S2[(NYOTA Google Sheets)]

  D --> PY[Streamlit / Python service]
  PY --> DS[(Versioned, validated datasets)]

  I -. minimal authorised events .-> EG[Cloudflare integration gateway]
  K -. minimal authorised events .-> EG
  N -. minimal authorised events .-> EG
  D -. aggregate, non-identifying outputs .-> EG
  EG --> OBS[Health checks, audit and operational monitoring]
```

### Core rule

Do not create one shared database. Use a small integration gateway and explicit, versioned APIs/events. Each service remains the system of record for its own data.

## 4. Integration responsibilities

### Resume — public directory

- Link to each independently hosted application with a clear description and status.
- Publish a small public service catalogue containing only product name, public URL, status, and last successful health-check time.
- Never embed API keys, gateway secrets, Firebase service credentials, or private records.
- Do not make the portfolio a proxy for application data.

### Imara — delivery operations

- Preserve the existing Google Sheets schema and Apps Script functions.
- Keep the existing JSONP/browser compatibility until a server-side adapter is introduced.
- Add server-side authentication and role checks before exposing order/customer write operations publicly.
- Restrict Maps API keys by referrer and API.
- Export only consented, minimal delivery events (for example order status changed) through a server-side adapter. Do not publish customer phone numbers or precise home locations to the ecosystem.

### KinTrack — consent and location

- Keep Firebase/Firestore as the source of truth for sharing sessions, members, consent and audit records.
- All location sharing must be opt-in, purpose-bound, time-limited and revocable.
- Do not send raw coordinates to Resume, NYOTA, Imara or KCDI.
- If a future delivery workflow needs a location hand-off, issue a short-lived, purpose-limited share token and expose only the minimum location view to the authorised recipient.
- The Firebase project and Cloud Functions must enforce access server-side; hiding a button in the UI is not authorisation.

### NYOTA — participant services

- Keep the Cloudflare Worker as the only public gateway to the Apps Script API.
- Keep the gateway secret in Worker secrets and Apps Script Script Properties; never ship it to frontend JavaScript.
- Maintain registration, role, message and audit data in the NYOTA-owned Sheets.
- Do not synchronise participant phone numbers, PIN hashes/salts, message bodies or admin conversations into other products.
- Use opaque IDs and minimal event metadata for any approved integration.

### KCDI — analytical service

- Keep KCDI isolated from operational user databases.
- Treat current synthetic data as demo-only and label it prominently.
- Use documented, verified datasets and KNBS denominators before presenting real county disease rates or alerts.
- Publish only aggregate, de-identified outputs through a read-only API or scheduled export.
- Keep model validation, data provenance, uncertainty and update timestamps visible. Do not use the prototype for clinical or public-health decisions.

## 5. Common integration contract

All server-to-server integrations should use HTTPS and a versioned JSON envelope:

```json
{
  "schema_version": "1.0",
  "event_id": "uuid",
  "event_type": "delivery.order_status_changed",
  "occurred_at": "2026-11-29T12:00:00Z",
  "producer": "imara",
  "subject_ref": "opaque-reference",
  "data": {
    "status": "dispatched"
  }
}
```

Contract requirements:

1. No secrets in event payloads.
2. No direct personal data unless strictly required and explicitly authorised.
3. Idempotency by `event_id`; retries must not duplicate writes.
4. Validate producer, schema version, size and allowed event types.
5. Sign server-to-server requests or use short-lived service credentials.
6. Apply rate limits, structured logs and audit trails.
7. Keep events minimal; do not treat a public URL or obscure endpoint as access control.

Suggested initial event allow-list:
- Imara: `delivery.order_status_changed` (opaque order reference only).
- KinTrack: `sharing.session_started` / `sharing.session_ended` (no coordinates).
- NYOTA: `participant.registration_completed` (opaque participant reference only).
- KCDI: `analytics.dataset_updated` (dataset version and aggregate metadata only).

These are proposed contracts, not claims that the events are implemented.

## 6. Identity and authorisation

Do not force one login across all five apps in the first integration release. Their user populations and risk profiles differ.

- Public portfolio: no login.
- Imara: staff/customer roles with server-side authorisation.
- KinTrack: Firebase-authenticated or device-bound session membership with explicit consent and revocation.
- NYOTA: participant/admin roles; gateway validates each operation and records audit events.
- KCDI: public read-only aggregate view; restrict administrative dataset/model operations.

A shared identity provider can be considered later, but only after roles, account recovery, data ownership and consent requirements are agreed.

## 7. Deployment and availability plan

Each repository needs its own build/deploy pipeline and independent health check.

| Product | Expected deployment | Health check required |
|---|---|---|
| Imara | GitHub Pages frontend + deployed Apps Script Web App | HTTPS homepage, manifest/service worker, API health response |
| KinTrack | GitHub Pages/PWA frontend + Firebase Functions/Firestore | HTTPS homepage, Firebase function health, Firestore rules tests |
| Resume | GitHub Pages | HTTPS homepage, all internal routes/assets, project outbound links |
| NYOTA | GitHub Pages frontend + Cloudflare Worker + Apps Script | HTTPS homepage, Worker health endpoint, authenticated API smoke test |
| KCDI | Streamlit hosting or an explicitly selected Python host | HTTPS app page, dependency/build check, synthetic-data label and model smoke test |

A repository being present on GitHub does not prove that its website, API, database or scheduled jobs are live. A green deployment also does not prove the application is secure or functionally healthy.

## 8. Rollout sequence

1. **Baseline:** confirm the canonical repository, production URL, hosting target, owner and backend for each product.
2. **Live checks:** test homepage, key assets, API health and deployment workflow separately; record timestamps and failures.
3. **Public hub:** make Resume the single public directory and link only to verified production URLs.
4. **Security gates:** add Imara authentication/roles; verify NYOTA Worker secret handling; test KinTrack Firestore rules and consent revocation; keep KCDI demo data labelled.
5. **Gateway:** deploy a Cloudflare Worker integration gateway with per-service credentials, allow-listed event types, schema validation, rate limits and audit logs.
6. **First safe integrations:** start with non-sensitive events and aggregate metadata only.
7. **Monitoring:** add scheduled uptime checks and a status page showing frontend/API status independently.

## 9. Release acceptance criteria

A product is marked **LIVE** only when:
- Its canonical production URL returns a successful HTTPS response.
- Its critical static assets load without 404s.
- Its backend health check succeeds where a backend exists.
- Its deployment pipeline has a successful latest production run.
- A minimal functional smoke test passes.
- Security checks do not expose credentials or private records.

Until these checks are run, use **UNVERIFIED**, not LIVE.
