# UYAP Bilirkişi Document Organizer (Chrome Extension — Manifest V3)

Prepared by "The Architect" using an LLM (Gemini).

## How to Load Locally for Testing
1. Extract this `.zip` archive to a folder.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** (top-right toggle).
4. Click **Load unpacked** and select the extracted folder.
5. Sign in to UYAP Bilirkişi Portal with your e-signature, open **Dosya Görüntüleme → Evrak**, and click the extension icon.
6. Accept the one-time Terms of Use, enter a local folder label (e.g., `Case_A_2026`), and click **Start Organizing & Download**.

## Auto-Categorization Folders
Downloaded files are saved under `Downloads/Bilirkisilik/<CaseLabel>/`:
- `01_medical`
- `02_ohs_sgk`
- `03_court_filings`
- `04_financial_fees`
- `05_identity_registry`
- `06_representation_poa`
- `09_unsorted`

## Filename Collision Protection
Files are saved as `YYYY-MM-DD_<Normalized_Name>_01.<ext>` (incrementing `_02`, `_03`, etc.) so duplicate clerk entries on the same date never overwrite each other.
