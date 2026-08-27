# Investor documentation

**Canonical location for sharing:**  
`/Users/ALI/Downloads/Goldbit-Documents/08-Investor-Data-Room/`

Do not send investors scattered files from the repo root (`AUDIT_*.md`, `STEP*.md`). Use the numbered folders in **Goldbit-Documents**.

| Need | Folder |
|------|--------|
| Data room / DD | `Goldbit-Documents/08-Investor-Data-Room/` |
| Platform status PDF | `Goldbit-Documents/06-Platform-Engineering/` |
| FCA pack | `Goldbit-Documents/04-FCA-PASS-Pack/` |
| Internal STEP history | `Goldbit-Documents/09-Engineering-Archive/` |

Copies in this repo are for development reference. Sync to Goldbit-Documents when updated:

```bash
npm run sync:goldbit-documents
cd ../Goldbit-Documents && python3 export-all-pdfs.py
```

**July 2026 additions:** 10/10 Blueprint, FCA 9/10 checklist, Part-07 cash-out letter, blueprint Sepolia validation.
