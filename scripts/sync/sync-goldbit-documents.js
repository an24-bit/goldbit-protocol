/**
 * Sync canonical docs from goldbit-platform → Goldbit-Documents investor pack.
 * Run: npm run sync:goldbit-documents
 */
const fs = require("fs");
const path = require("path");

const REPO = path.join(__dirname, "../..");
const DOCS = process.env.GOLDBIT_DOCUMENTS_DIR || path.join(REPO, "..", "Goldbit-Documents");

const COPIES = [
  {
    src: "docs/regulatory/GOLDBIT_ARCHITECTURAL_SUMMARY_1PAGE.md",
    dest: "04-FCA-PASS-Pack/01-Goldbit-Architectural-Summary-1Page.md",
  },
  {
    src: "docs/regulatory/UK_FSMA_IMPLEMENTATION_PLAN.md",
    dest: "04-FCA-PASS-Pack/02-UK-FSMA-Implementation-Plan.md",
  },
  {
    src: "UK_REGULATORY_READINESS_PACKAGE.md",
    dest: "04-FCA-PASS-Pack/03-UK-Regulatory-Readiness-Package.md",
  },
  {
    src: "docs/regulatory/FCA_PASS_APPLICATION_PACK.md",
    dest: "04-FCA-PASS-Pack/04-FCA-PASS-Application-Pack.md",
  },
  {
    src: "docs/regulatory/UK_CRYPTO_REGIME_ACTION_PLAN.md",
    dest: "04-FCA-PASS-Pack/06-UK-Crypto-Regime-Action-Plan.md",
  },
  {
    src: "docs/regulatory/Goldbit_10_10_Blueprint.md",
    dest: "04-FCA-PASS-Pack/08-Goldbit-10-10-Blueprint.md",
  },
  {
    src: "docs/regulatory/Goldbit_10_10_Blueprint.md",
    dest: "08-Investor-Data-Room/03-Technical-Due-Diligence/Goldbit-10-10-Blueprint.md",
  },
  {
    src: "docs/regulatory/FCA_LAUNCH_READINESS_9_OF_10.md",
    dest: "04-FCA-PASS-Pack/09-FCA-Launch-Readiness-9-of-10.md",
  },
  {
    src: "docs/regulatory/FCA_LAUNCH_READINESS_9_OF_10.md",
    dest: "08-Investor-Data-Room/03-Technical-Due-Diligence/FCA-Launch-Readiness-9-of-10.md",
  },
  {
    src: "docs/investor/Platform-Engineering-Status.md",
    dest: "06-Platform-Engineering/Platform-Engineering-Status.md",
  },
  {
    src: "docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md",
    dest: "05-Operational-Letters/Part-07-Cash-Out-Exit-and-Liquidity.md",
  },
  {
    src: "docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md",
    dest: "08-Investor-Data-Room/03-Technical-Due-Diligence/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md",
  },
  {
    src: "deployments/sepolia-v2/blueprint-addresses.json",
    dest: "08-Investor-Data-Room/02-Live-Validation/blueprint-addresses.json",
  },
  {
    src: "deployments/sepolia-v2/blueprint-deployment-report.md",
    dest: "08-Investor-Data-Room/02-Live-Validation/blueprint-deployment-report.md",
  },
  {
    src: "STEP60_BLUEPRINT_VERIFICATION_REPORT.md",
    dest: "08-Investor-Data-Room/02-Live-Validation/STEP60_BLUEPRINT_VERIFICATION_REPORT.md",
    optional: true,
  },
  {
    src: "docs/investor/Networking-One-Pager.md",
    dest: "07-Networking-Events/Networking-One-Pager.md",
  },
  {
    src: "docs/regulatory/CLIENT_RULES_FREEZE_AND_CHANGE_CONTROL.md",
    dest: "04-FCA-PASS-Pack/12-Client-Rules-Freeze-and-Change-Control.md",
  },
  {
    src: "docs/regulatory/FCA_PASS_SUPPLEMENTAL_RESPONSE.md",
    dest: "04-FCA-PASS-Pack/11-PASS-Supplemental-Response.md",
  },
  {
    src: "docs/regulatory/FCA_PASS_CONNECT_REPLY.md",
    dest: "04-FCA-PASS-Pack/11-PASS-Connect-Reply-Email.md",
  },
  {
    src: "docs/regulatory/FCA_RESPONSE_LOG.md",
    dest: "04-FCA-PASS-Pack/05-FCA-Response-Log.md",
  },
  {
    src: "docs/investor/What-Needs-Doing-Next.md",
    dest: "01-Personal-Guide/What-Needs-Doing-Next.md",
  },
  {
    src: "docs/investor/What-Needs-Doing-Next.md",
    dest: "04-FCA-PASS-Pack/10-What-Needs-Doing-Next.md",
  },
  // FCA Cash-Out & Exit pack (print for PASS / gateway meetings)
  {
    src: "docs/regulatory/FCA_CASH_OUT_EXIT_BRIEFING.md",
    dest: "04-FCA-PASS-Pack/Cash-Out-and-Exit/01-FCA-Cash-Out-Exit-Briefing.md",
  },
  {
    src: "docs/regulatory/THREE_DOORS_EXIT_AT_A_GLANCE.md",
    dest: "04-FCA-PASS-Pack/Cash-Out-and-Exit/02-Three-Doors-Exit-at-a-Glance.md",
  },
  {
    src: "docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md",
    dest: "04-FCA-PASS-Pack/Cash-Out-and-Exit/03-Liquidity-and-Redemption-Architecture.md",
  },
  {
    src: "docs/regulatory/letters/Part-07-Cash-Out-Exit-and-Liquidity.md",
    dest: "04-FCA-PASS-Pack/Cash-Out-and-Exit/04-Operational-Letter-Part-07.md",
  },
  {
    src: "docs/runbooks/REDEMPTION_OPERATIONS_RUNBOOK.md",
    dest: "04-FCA-PASS-Pack/Cash-Out-and-Exit/05-Redemption-Operations-Runbook.md",
  },
  {
    src: "docs/regulatory/Goldbit_10_10_Blueprint.md",
    dest: "04-FCA-PASS-Pack/Cash-Out-and-Exit/06-Goldbit-10-10-Blueprint.md",
  },
  {
    src: "docs/regulatory/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md",
    dest: "05-Operational-Letters/supporting/LIQUIDITY_AND_REDEMPTION_ARCHITECTURE.md",
  },
  {
    src: "docs/runbooks/REDEMPTION_OPERATIONS_RUNBOOK.md",
    dest: "05-Operational-Letters/supporting/REDEMPTION_OPERATIONS_RUNBOOK.md",
  },
];

function copyOne({ src, dest, optional }) {
  const from = path.join(REPO, src);
  const to = path.join(DOCS, dest);
  if (!fs.existsSync(from)) {
    if (optional) {
      console.log(`SKIP (optional missing): ${src}`);
      return;
    }
    throw new Error(`Source missing: ${from}`);
  }
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
  console.log(`OK  ${dest}`);
}

function main() {
  if (!fs.existsSync(DOCS)) {
    throw new Error(`Goldbit-Documents not found at ${DOCS}. Set GOLDBIT_DOCUMENTS_DIR.`);
  }
  console.log(`Syncing to ${DOCS}`);
  for (const item of COPIES) {
    copyOne(item);
  }
  console.log("Done.");
  console.log("  Cash-out PDFs: cd Goldbit-Documents/04-FCA-PASS-Pack/Cash-Out-and-Exit && python3 export-cash-out-pack-pdf.py");
  console.log("  Full pack:     cd Goldbit-Documents && python3 export-all-pdfs.py");
}

main();
