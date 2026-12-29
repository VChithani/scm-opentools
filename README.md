# SCM OpenTools v1.2

Free, open-source supply chain calculators designed for manufacturing, purchasing, receiving, operations, inventory and shipping professionals.

**Public website:** https://vchithani.github.io/scm-opentools/

## Run locally

Open index.html directly in a current browser; no installation or internet connection is required. Alternatively, from the repository folder run:

    python -m http.server 8000

Then visit http://localhost:8000.

## Included tools

- Two-bin Kanban: replenishment and safety allowance, pack rounding.
- Safety stock and reorder point: variability in lead time and demand.
- Supplier scorecard: weighted quality, delivery, cost and responsiveness, plus PPM.
- RFQ comparison: MOQ, unit price, freight, fees, supplier approval and lead-time constraints.
- Lean batch size optimizer: finite candidates, fixed cost, cycle stock and processing cost.
- Dock-to-stock time: sequential stage durations and bottleneck review.
- Machine capacity planner: estimated throughput with availability and yield.
- On-time delivery analyzer: OTD against all orders due; open past due explicit.

- Economic order quantity (EOQ): annual ordering and holding costs.
- Inventory turnover: annual turns and days inventory outstanding.
- ABC inventory classification: pasted item and annual value data.
- End-to-end lead time: sequential planning and transit stages.
- CBM calculator: rectangular cargo volume.
- Dimensional weight: parcel or air shipment dimensional and chargeable weight.
- Container carton capacity: uniform grid estimates with rotation.
- Pallet carton capacity: uniform upright carton grid estimates.
- Freight density: estimated weight per cubic foot.
- Freight emissions: distance, shipment mass and user-supplied emission factor.
- Fuel surcharge: user-supplied contract rate and eligible charges.
- Landed cost: goods, shipping, user-supplied duty rate and other charges.
- TL vs. LTL comparison: comparable quoted shipment costs.

The reference directory links to nine official or industry-standard sources for carrier identifiers, codes, container specifications, hazardous-materials guidance, tariff classification and trade terms. It does not reproduce proprietary databases or infer current freight classes, duties or rates. Loading estimates are simplified rectangular grids, not load securing or detailed packing optimization.

Each tool includes fictional prefilled example data, input validation, assumption/limitation notes, and Excel-compatible CSV export. All calculations run in the browser. No external APIs, accounts, analytics, inventory connections or paid services are required.

## Test

Install Node.js 22+ (no npm dependencies required).

    node --test tests/calculations.test.js

Optional browser smoke test (requires a locally installed Chrome, Edge or Chromium and Node.js 22+):

    node tests/browser-smoke.cjs

If necessary set CHROME_PATH to the executable path. On Windows, PowerShell example:

    $env:CHROME_PATH = 'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe'
    node tests/browser-smoke.cjs

The smoke test verifies filter/search behavior, example results for all 21 calculators, nine reference links, input edit/recalculate, error handling, reset, and responsive widths. Browser export creation is implemented but file-download end-to-end verification is not part of this smoke test; CSV serialization and injection protections are unit-tested.

## Deploy on GitHub Pages (free static hosting)

1. Create a new public GitHub repository, e.g. scm-opentools.
2. Upload the contents of this directory (including the .github folder) to the main branch. Do not upload an enclosing ZIP or parent folder.
3. Edit project-config.js to verify the LinkedIn profile and add the repository URL, e.g. https://github.com/YOUR-USERNAME/scm-opentools.
4. In the repository, go to Settings > Pages. Select Deploy from a branch, main, / (root) as the source.
5. Push to main, or run the workflow manually in Actions. GitHub Pages publishes the main branch; the separate workflow runs formula tests. Review passing tests before publishing future changes.
6. Open the URL shown in the deployment result. Example format: https://YOUR-USERNAME.github.io/scm-opentools/
7. Pin the repository on your GitHub profile and add the actual live URL to LinkedIn once verified.

GitHub Pages is intended here for a free, noncommercial open-source project; provider terms, usage limits, and account permissions still apply. A custom domain is optional but not included in the zero-cost approach.

Alternative: Deploy index.html, styles.css, project-config.js, calculations.js, app.js and LICENSE to a static hosting provider, such as Cloudflare Pages, using these files as the publish directory.

## Source layout

- index.html - semantic application structure
- styles.css - responsive design
- project-config.js - editable portfolio and source links
- calculations.js - pure calculation functions and safe CSV serialization
- app.js - tool definitions, routing, forms, method explanations and export
- tests/ - automated unit and browser smoke tests
- .github/workflows/pages.yml - automated calculation tests
- LICENSE - MIT license

## Privacy and scope

No personal or company data is included except the configurable public portfolio link. Hosting providers may retain service-access logs. The app does not transmit calculation inputs. Each tool has intentionally limited assumptions. This is decision-support software rather than an ERP, purchasing commitment system, approval authority or validated production scheduling engine.

## Contribute

Open an issue describing a generic scenario, inputs, expected outputs and calculation basis. Never submit actual customer drawings, supplier pricing, personal data, confidential ERP exports or credentials. Submit tests with proposed logic changes. Keep cost and units explicit, use accessible labels, and document limitations.

Licensed under MIT.


