#!/usr/bin/env bash
# Master A–Z readiness validation — runs local + Sepolia checks.
set -euo pipefail
cd "$(dirname "$0")/../.."

echo "=== Goldbit A–Z Readiness Validation ==="
echo ""

echo "--- [1/6] Compile ---"
npm run compile

echo ""
echo "--- [2/6] Full test suite ---"
npm test

echo ""
echo "--- [3/6] Blueprint local demo ---"
npm run validate:blueprint-demo

if [[ -z "${SEPOLIA_RPC_URL:-}" || -z "${PRIVATE_KEY:-}" ]]; then
  echo ""
  echo "SKIP Sepolia checks (SEPOLIA_RPC_URL / PRIVATE_KEY not set)"
  echo "RESULT: PASS (local only)"
  exit 0
fi

echo ""
echo "--- [4/6] Protocol Sepolia ---"
npm run validate:protocol-sepolia-v2

echo ""
echo "--- [5/6] Blueprint Sepolia ---"
npm run validate:blueprint-sepolia

echo ""
echo "--- [6/6] Blueprint live demo probe ---"
BLUEPRINT_LIVE_DEMO=1 npm run validate:blueprint-sepolia

echo ""
echo "=== RESULT: PASS — Steps 1–9 engineering validation complete ==="
echo "Step 10: FCA authorisation (regulator gate only)"
