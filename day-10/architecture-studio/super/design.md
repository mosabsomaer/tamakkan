# An Accounting Program: <row number> · <team usernames>

## 1. Questions

| We asked | The client answered | What it changed |
|---|---|---|
| In the shops, is the internet there and steady? How often does it drop while you are working? | Pending | Decides whether a web app is enough, or whether he needs his own connection (the 4G router below) or offline support. |
| If your laptop or a shop computer broke or was lost tomorrow, what would you be most afraid to lose, and how long could you stop working? | Pending | Decides how often we back up, where backups live, and how fast we must restore. |
| Do the shop owners need to see their own numbers themselves, or only you? | Pending | If yes: separate logins per shop and read-only access. If no: one account only, as drawn below. |

**Assumptions until answered:**

- One accountant is the only user.
- Each shop has its own customers and suppliers. Ali who owes the grocery is the grocery's customer.
- The internet in shops is not reliable, so he carries his own 4G connection.
- Old Excel files are not moved in.

**Decided by us, not asked:** an entry is never edited or deleted. A mistake is fixed by a reversing entry, so every change stays in the history and a balance can never silently go wrong, as Excel formulas did.

## 2. Diagram

```mermaid
flowchart TD
    A["Accountant"]
    B["Browser on any shop computer<br/>Windows / macOS / Ubuntu<br/>or home laptop"]
    R["Portable 4G router<br/>Almadar data bundle"]
    S["Shop Wi-Fi<br/>if it works"]

    subgraph VPS["Contabo Cloud VPS"]
        L["Login + 2FA<br/>auto-logout"]
        E["Web Application + API"]
        F[("PostgreSQL Database<br/>all 25 shops")]
        G["Daily Backup Job"]
        L --> E
        E -->|"local connection"| F
        G -->|"reads database"| F
    end

    H["Cloudflare R2<br/>Off-site Backup Storage"]

    A -->|"types entries from receipts"| B
    B -->|"Wi-Fi"| R
    B -.->|"fallback"| S
    R -->|"HTTPS"| L
    S -.->|"HTTPS"| L
    G -->|"encrypted backup, daily"| H
    H -.->|"restore, tested monthly"| F
```

The domain name (DNS) only tells the browser the server's address. It is a lookup, not a stop on the way.

**How it works:**

- The browser is the only software needed on shop computers. Nothing is installed, so it works the same on Windows, macOS and Ubuntu.
- **One source of truth.** All 25 shops live in one database. There are no copies to get out of step.
- **Balances are calculated, never stored.** Customer balance = Sales − Payments in. Supplier balance = Purchases − Payments out.
- **Corrections are reversing entries.** Nothing is deleted.
- **Month-end report for all 25 shops in one click.** Receivables and payables per shop and in total. This replaces his two days of adding by hand.
- **Statement per customer or supplier as a PDF,** e.g. "Ali owes 70 LYD", to hand to the shop owner.
- Any shop, any month, for the last 5 years.

**Security on computers that are not his:**

- Login with two-factor authentication.
- Automatic logout after a few minutes idle.
- The password is never saved in the browser.
- No books are stored on shop computers. Everything stays on the server.

**Size:** 25 shops × up to 300 entries × 12 months × 5 years ≈ 450,000 entries, a few tens of MB. Adding more shops is just adding rows. No change to the architecture is needed.

## 3. Parts and Cost

| Part | Runs on, and why | Build (LYD) | Per month (LYD) | Price source |
|---|---|---:|---:|---|
| Existing computers | Any modern browser on the shop computers and home laptop. No installation. | 0 | 0 | Already owned |
| Portable 4G router (MiFi) | His own internet in every shop, so a dead shop connection never stops his work. | _TBD_ | 0 | _Fill in: local shop price_ |
| Almadar "نت 10" bundle | 10 GB / 30 days. A web app that sends small forms uses well under that. | 0 | 30 | [Almadar Netpackages](https://www.almadar.ly/ar/Pages/Tawasul/Services/Netpackages.aspx) |
| Domain (.com) | Public address for the application. About 77 LYD a year, shown as a monthly average. | 0 | 6.4 | [Porkbun](https://porkbun.com/products/domains/com) |
| Contabo Cloud VPS 4 | Runs the web app and PostgreSQL. It is Contabo's smallest Cloud VPS plan (4 vCPU, 8 GB RAM, 100 GB SSD). €5.76/month including VAT. | 0 | 40.7 | [Contabo](https://contabo.com/en/pricing/) |
| Cloudflare R2 | Encrypted off-site backups. Daily backups of a few tens of MB stay inside the 10 GB free tier. | 0 | 0* | [Cloudflare R2](https://developers.cloudflare.com/r2/pricing/) |
| HTTPS certificate | Encrypts traffic between browser and server. | 0 | 0 | [Let's Encrypt](https://letsencrypt.org/docs/faq/) |
| **Total** | | **router only** | **77.1** | |

\* *R2 is free within 10 GB storage and its included operations each month.*

**Currency:** Central Bank of Libya rates on 8 December 2026: €1 = 7.0653 LYD, $1 = 6.4983 LYD. [CBL rates](https://cbl.gov.ly/currency-exchange-rates/).

**Against the client's range:** Inside. The monthly cost is about 77 LYD, under 100. Setup is only the router, far under 500 to 1,500. Development is quoted separately, as the brief says.

**Risks we are naming:**

- **Paying abroad.** Contabo, Porkbun and Cloudflare need an international card. If the client has none, he needs someone to pay for him, or a Libyan hosting provider at a different price.
- **Exchange rate.** The CBL official rate is not always what a Libyan card holder actually pays for euros or dollars. The real monthly cost may be higher.
- **Contract term.** Contabo's page shows prices for a 24-month term. A shorter term may cost more per month.

## 4. What Our Agent Got Wrong

The agent told us our VPS (Contabo Cloud VPS 4, 8 GB RAM) was oversized for a few tens of MB of data, and that we should pick a smaller plan. We checked Contabo's pricing page: Cloud VPS 4 is already the smallest and cheapest Cloud VPS plan offered. We kept it.

## 5. The Other Quote

Pending review of another team's actual proposal.

## Twist

Pending the trainer's twist. We will update the architecture once it is given.
