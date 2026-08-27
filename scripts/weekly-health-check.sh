#!/usr/bin/env bash
#
# Goldbit Weekly Health Check
# ---------------------------
# Run this every Monday. It checks the whole system and prints, in plain English,
# whether Goldbit is solid — and if not, EXACTLY where the problem is.
#
# Usage:
#   npm run health-check          (from the goldbit-platform folder)
#   bash scripts/weekly-health-check.sh
#
# It never changes anything on-chain. The keeper step is dry-run only.

cd "$(dirname "$0")/.." || exit 1

LOG_DIR="reports/health-checks"
mkdir -p "$LOG_DIR"
STAMP="$(date +%Y-%m-%d_%H%M%S)"
LOG_FILE="$LOG_DIR/health-check-$STAMP.log"

# Colours (fall back to plain text if the terminal doesn't support them).
if [ -t 1 ]; then
  GREEN=$'\033[0;32m'; RED=$'\033[0;31m'; YELLOW=$'\033[0;33m'; BOLD=$'\033[1m'; RESET=$'\033[0m'
else
  GREEN=""; RED=""; YELLOW=""; BOLD=""; RESET=""
fi

# Results collected as "STATUS|Name|Plain-English note"
RESULTS=()
OVERALL_OK=1

record() { RESULTS+=("$1|$2|$3"); [ "$1" = "FAIL" ] && OVERALL_OK=0; return 0; }

# run_check <name> <plain-english-what-it-proves> <command...>
run_check() {
  local name="$1"; local proves="$2"; shift 2
  echo "" | tee -a "$LOG_FILE"
  echo "${BOLD}── Checking: $name${RESET}" | tee -a "$LOG_FILE"
  echo "   ($proves)" | tee -a "$LOG_FILE"
  if "$@" >>"$LOG_FILE" 2>&1; then
    echo "   ${GREEN}PASS${RESET}" | tee -a "$LOG_FILE"
    record "PASS" "$name" "$proves"
  else
    echo "   ${RED}FAIL${RESET} — see $LOG_FILE" | tee -a "$LOG_FILE"
    record "FAIL" "$name" "$proves"
  fi
}

echo "${BOLD}=================================================${RESET}"
echo "${BOLD}   GOLDBIT WEEKLY HEALTH CHECK — $STAMP${RESET}"
echo "${BOLD}=================================================${RESET}"
echo "Full log: $LOG_FILE"

# ---------------------------------------------------------------------------
# LOCAL CHECKS (always run — no network or keys needed)
# ---------------------------------------------------------------------------
run_check "Contracts compile" \
  "the smart contracts still build without errors" \
  npm run compile

run_check "Full test suite (312 tests)" \
  "all rules, safety, recovery, fees and token logic behave correctly" \
  npm test

run_check "Blueprint local demo" \
  "the fee + pool stub demo runs end to end locally" \
  npm run validate:blueprint-demo

# ---------------------------------------------------------------------------
# SEPOLIA CHECKS (only if RPC + key are configured)
# ---------------------------------------------------------------------------
SEPOLIA_READY=1
if [ -z "${SEPOLIA_RPC_URL:-}" ]; then SEPOLIA_READY=0; fi
# .env is loaded by the node scripts themselves; probe with a tiny node check.
if [ "$SEPOLIA_READY" = "0" ] && [ -f .env ] && grep -q "SEPOLIA_RPC_URL=" .env; then
  SEPOLIA_READY=1
fi

if [ "$SEPOLIA_READY" = "1" ]; then
  run_check "Refresh metal oracle prices" \
    "gold, silver and platinum price caches are fresh on Sepolia (needed every ~hour)" \
    npm run refresh:metals-sepolia

  run_check "Live protocol on Sepolia" \
    "the deployed contracts are healthy on the test network" \
    npm run validate:protocol-sepolia-v2

  run_check "Keeper monitoring (dry-run)" \
    "the 24/7 watcher reads all 5 sleeves and would act correctly — WITHOUT sending any transaction" \
    npm run keeper:dry-run
else
  record "SKIP" "Sepolia live checks" "no SEPOLIA_RPC_URL configured — local checks only"
fi

# ---------------------------------------------------------------------------
# PLAIN-ENGLISH SUMMARY
# ---------------------------------------------------------------------------
echo ""
echo "${BOLD}=================================================${RESET}"
echo "${BOLD}   RESULT${RESET}"
echo "${BOLD}=================================================${RESET}"

FAILED=()
for row in "${RESULTS[@]}"; do
  IFS="|" read -r status name note <<< "$row"
  case "$status" in
    PASS) echo "  ${GREEN}✓ PASS${RESET}  $name" ;;
    FAIL) echo "  ${RED}✗ FAIL${RESET}  $name"; FAILED+=("$name|$note") ;;
    SKIP) echo "  ${YELLOW}– SKIP${RESET}  $name — $note" ;;
  esac
done

echo ""
if [ "$OVERALL_OK" = "1" ]; then
  echo "${GREEN}${BOLD}SOLID ✓ — Goldbit passed every check this week.${RESET}"
  echo "Nothing to fix. Safe to show investors and respond to the FCA."
  echo ""
  echo "Log saved: $LOG_FILE"
  exit 0
fi

echo "${RED}${BOLD}NOT SOLID ✗ — something needs attention.${RESET}"
echo ""
echo "${BOLD}Where the problem is:${RESET}"
for f in "${FAILED[@]}"; do
  IFS="|" read -r name note <<< "$f"
  echo "  ${RED}•${RESET} ${BOLD}$name${RESET}"
  echo "      What it was checking: $note"
  case "$name" in
    "Contracts compile")
      echo "      Likely cause: a code/syntax error in a .sol file." ;;
    "Full test suite (312 tests)")
      echo "      Likely cause: a rule changed behaviour. Open the log and search for 'failing'." ;;
    "Blueprint local demo")
      echo "      Likely cause: fee/pool stub logic changed. Check contracts/stub and contracts/fees." ;;
    "Refresh metal oracle prices")
      echo "      Likely cause: Hermes API unreachable, deployer out of ETH, or metals market closed." ;;
    "Live protocol on Sepolia")
      echo "      Likely cause: Sepolia RPC down, deployer out of ETH, or an oracle feed stale." ;;
    "Keeper monitoring (dry-run)")
      echo "      Likely cause: an oracle price unavailable (metals close on weekends) or RPC issue." ;;
  esac
done
echo ""
echo "Open the full log for the exact error:"
echo "  $LOG_FILE"
echo ""
echo "${YELLOW}Tip: metal prices (gold/silver/platinum) pause outside market hours,${RESET}"
echo "${YELLOW}so a weekend keeper 'price unavailable' is normal, not a real failure.${RESET}"
exit 1
