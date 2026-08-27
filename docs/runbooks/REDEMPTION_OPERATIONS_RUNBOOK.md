# Redemption Operations Runbook

**Version:** 1.0  
**Date:** 4 July 2026  
**Owner:** Operations  
**On-chain:** `RedemptionManagerV1` + `ClientShareLedgerV1`  

---

## Daily operations

| Time (UK) | Action | Owner |
|-----------|--------|-------|
| 08:00 | Publish NAV — `ClientShareLedgerV1.updateNavPerShare` | Finance / navPublisher |
| 08:30 | Confirm USDC/cash buffer ≥ 25% of expected daily redemptions | Treasury |
| Continuous | Monitor redemption queue — `nextRequestId()` vs fulfilled | Ops |
| 17:00 | Clear all standard-leg requests before SLA deadline | Settlement operator |
| 17:30 | Reconcile on-chain burns vs safeguarding account movements | Finance |

---

## Client withdrawal flow (ops checklist)

1. **App request received** — KYC status confirmed  
2. **On-chain** — client calls `requestRedemption(shares)` via app relayer or direct wallet  
3. **Instant leg** — auto-paid from buffer; log FPS if converted to GBP  
4. **Standard leg** — settlement operator:
   - Sell pro-rata assets via authorised broker  
   - Transfer USDC/GBP to `RedemptionManagerV1`  
   - Call `fulfillStandardRedemption(requestId, amount)`  
5. **Confirm** — client units burned; bank confirmation sent  

---

## SLA targets

| Leg | Target | Escalation |
|-----|--------|------------|
| Instant (≤25%) | 15 minutes | Ops lead if buffer empty |
| Standard | Same business day (max 24h) | Counsel if SLA breach |

---

## Emergency pause

When `EmergencyController` is not NORMAL:

- **Do not** accept new client deposits or new redemption requests  
- **Do** fulfil all pending standard-leg requests  
- **Do** maintain safeguarding partner balances  
- **Notify** FCA if required per incident policy (counsel)  

---

## Buffer replenishment

After large instant outflows:

1. Transfer from 25% cash sleeve (off-chain treasury)  
2. Mint/transfer USDC to `RedemptionManagerV1` address  
3. Log transaction hash and amount  

---

*Architecture: `docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md`*
