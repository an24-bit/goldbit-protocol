# Goldbit — Weekly Health Check

**Run this every Monday.** One command tells you, in plain English, whether Goldbit is
solid — and if not, exactly where the problem is.

---

## The one command

```bash
cd /Users/ALI/Downloads/goldbit-platform
npm run health-check
```

That's it. Wait ~5 minutes. Read the result at the bottom.

---

## What it checks

| # | Check | What it proves |
|---|-------|----------------|
| 1 | Contracts compile | The code still builds without errors |
| 2 | Full test suite (312 tests) | Every rule, safety, recovery, fee and token behaviour is correct |
| 3 | Blueprint local demo | The fee + pool stub demo runs end to end |
| 4 | Refresh metal oracle prices | Gold, silver and platinum caches stay fresh (needed ~every hour on testnet) |
| 5 | Live protocol on Sepolia | The deployed contracts are healthy on the test network |
| 6 | Keeper monitoring (dry-run) | The 24/7 watcher reads all 5 sleeves correctly — **without sending any transaction** |

Checks 4–6 run only if your Sepolia connection is set up. If not, it does the local checks and says so — that's fine.

Step 4 **refreshes metal prices on Sepolia** (small gas cost). Step 6 (keeper) is always dry-run — it never moves sleeve state during the health check.

---

## Reading the result

At the bottom you'll see one of two things.

### Everything good
```
SOLID ✓ — Goldbit passed every check this week.
Nothing to fix. Safe to show investors and respond to the FCA.
```

### Something needs attention
```
NOT SOLID ✗ — something needs attention.

Where the problem is:
  • Full test suite (312 tests)
      What it was checking: all rules... behave correctly
      Likely cause: a rule changed behaviour. Open the log and search for 'failing'.
```

It names the failed check, what it was testing, and the likely cause. The full log path
is printed so you (or I) can see the exact error.

---

## Normal things that are NOT failures

- **Weekend metals "price unavailable"** — gold, silver and platinum markets close outside
  trading hours. The keeper skips them safely. This is expected, not a problem.
- **BTC / ETH in RECOVERY_MONITOR** — leftover from earlier testing (their high-water mark
  was set artificially high). It's a known cosmetic state, not a fault.

---

## Where logs are saved

Every run is saved with a date stamp:

```
reports/health-checks/health-check-YYYY-MM-DD_HHMMSS.log
```

If a check fails and you want me to look, just tell me the date — I'll read that log.

---

## When to worry vs not

| Result | What to do |
|--------|------------|
| SOLID ✓ | Nothing. You're good for the week. |
| FAIL on compile or tests | Tell me — this is a real code issue, I'll fix it. |
| FAIL on Sepolia only | Usually RPC down or deployer low on test ETH. Re-run later; if it persists, tell me. |
| SKIP Sepolia | Only local checks ran (no connection configured). Fine for a quick check. |

---

*This is your no-stress Monday ritual. One command, one clear answer.*
