# Build sheet form vs Figma "QP Client File": gap analysis

Figma: https://www.figma.com/design/P5sa637w7Cxytf4rgBWXa9/QP-Client-File, page "Build Sheet Flows" (19 frames, read 2026-11-09).
Code compared: `frontend/src/lib/flows/buildSheet.ts`, `frontend/src/lib/flows/modules/*`, `frontend/src/components/flows/*`, `frontend/src/components/forms/FormStep.tsx` (branch `27-formula-parser`).
The module seeds were transcribed from the FigJam board ("QP build sheet Flows"). This Figma design file is a later, more detailed layout, and it differs in several places.

Severity: **S** = structural/layout, **F** = field missing or extra, **L** = label/option wording.

## 1. Page structure (biggest gap)

Status 2026-11-09: 1.1 and 1.2 done (one page per build / wafer prep with step sub-headings in one card, two-column grid; `lib/flows/pages.ts`, `lib/flows/pageSteps.ts`, `components/flows/FlowPageView.tsx`). 1.3 partly done: the outline lists one entry per page under Start / Services / Finish; the Sales Rep card is not built (there is no sales rep data to link to). Start, Services and Furnished are still three pages until section 2 merges them.

| # | Figma | App today | Sev |
|---|-------|-----------|-----|
| 1.1 | One page per **service**: Project Information, Backgrind and Dicing, Standard Assembly, Overmold Assembly, BGA/Flip Chip/COB, Shipping, Review and submit. Each page has one card with sub-headings (e.g. Die information, Package, Photos and approval, Wire bonding, Sealing, Lead trim, Marking) and all fields on one scrolling page. | A wizard. Each module is its own sidebar section (Standard = 5 sections: Die info, Package, Wire bond, Sealing, Marking), and each module **step** is its own screen with Next/Back (`FlowSection` shows one `FormStep` card at a time). | S |
| 1.2 | **Two-column** field grid. Pairs: Die length \| Die width, Pin count \| Lead pitch, and so on. | Single column (`FormStep` `CardContent` is `flex flex-col`). | S |
| 1.3 | Sidebar: card "Start" → *Project Information*, "Services" → one entry per service; a separate **"Sales Rep / Contact Your Sales Rep"** card below it. | Outline lists every module section, grouped by build name, plus Services, Furnished materials, Wafer prep and Ending. No Sales Rep card. | S |
| 1.4 | Page title is the service name only ("Standard Assembly"). | Eyebrow "Build sheet", the form name, the ITAR banner, then a "Build: Section" h2. | S |
| 1.5 | **Review and submit** page (8.1/8.2): summary (project name, delivery, services, ITAR), Required fields, Conflicts between answers, Documents still missing ("Can follow later"), "This will be submitted as… budgetary quote", and an error list that blocks submit. | No review page; the last module step submits (`sharedEnding.ts` notes it is sub-project 4). | S |
| 1.6 | One build per service (build name + die arrival per checked service). | Multiple builds per type plus an "Add another build" screen. Figma does not show multiple builds. | S (confirm) |

## 2. Project Information (Figma 2.1/2.2) vs `shared-start` + Services + `furnished-materials`

In Figma this is **one page** containing Contact, Submission, Billing, Compliance, Delivery, Services and Materials. The app splits it into Start (3 steps), Services, and Furnished materials.

| # | Figma | App | Sev |
|---|-------|-----|-----|
| 2.1 | Contact: Company, Contact Name, Email, Phone shown (prefilled) + **"+ Add a Secondary Contact"** button | Own details hidden ("come from your account"); a yes/no radio "Add a secondary contact?" plus a group | S/F |
| 2.2 | Submission: **Project Name** + **QP Quote Number** ("Enter QP quote number if you have it.") | No order-level project name (asked in wafer prep and each package instead); **no quote number** | F |
| 2.3 | Billing: Purchase order / **Credit card** / **Wire transfer** (3 options) | 2 options ("Credit card or wire transfer" combined) | L |
| 2.4 | Compliance: "Is this order DPAS rated?" **Yes/No** + "Full DPAS rating (optional)" ("e.g. DO-A1. QP can add it later") | DPAS radio DO / DX / No | F |
| 2.5 | ITAR: "Is this item controlled under ITAR?" + "Uploads are off for ITAR jobs." + a 2.2 "ITAR acknowledgment" modal | yes/no + help text. **ITAR handling is out of scope for this repo, so I am flagging this only, not proposing a build.** | — |
| 2.6 | Delivery options: "Standard, per your quote" / "Expedite, 1–2 days, extra charge" / "Premium, 8 hours, extra charge" | Standard / Expedite / Premium | L |
| 2.7 | Partial: "If the full order can't finish on time, can we ship what's ready?" + "Partial Shipments are not guaranteed" + **"Shipment schedule (optional)"** when yes | "OK to ship partial orders?"; no schedule field | F/L |
| 2.8 | Services on the **same page**: "What are you ordering?" checkboxes, then per assembly service "<service>: build name" + "How will the die arrive?" | Separate Services screen | S |
| 2.9 | Die arrival: Waffle pack / Gel-Pak / **Diced wafer on tape** / **Wafer that needs processing** | Waffle pack / Gel-Pak / Tape / From wafer prep | L |
| 2.10 | Materials: rows of **Item type** (select, e.g. Lids) + **Description** + Quantity | Item + Quantity (no item type) | F |

## 3. Backgrind and Dicing (Figma 3.1–3.3) vs `wafer-prep`

Figma sub-headings: Wafer Basics, Wafer IDs, What is on the wafer, Backgrind, Dicing (pick and place sits inside Dicing).

| # | Figma | App | Sev |
|---|-------|-----|-----|
| 3.1 | No project name here | `wafer.project_name` | F (extra) |
| 3.2 | Wafer material is a **select** | Free text | F |
| 3.3 | "What form is the material in?" Whole wafers / Half wafers / Quarter wafer / Reticles / Die | "Quantity is counted in" Whole wafers / Halves / Quarters / … | L |
| 3.4 | "Same lot number for all wafers?" is a yes/no question beside "Do you know the wafer IDs yet?" | Row toggle on the group | S (minor) |
| 3.5 | "What is on the wafer": test patterns, ink dots, bumped, multi-project (+ upload). **No bump material/height.** | Also has bump material + bump height, passivated, probed, die features | F |
| 3.6 | Passivated?, Probed? and Air bridges / MEMS sit in **Dicing** (after "What are we dicing?") | In Wafer features | S |
| 3.7 | Backgrind: "Starting thickness"; "Backside material" (text) and **"Backside material thickness"** (unit) as separate fields | "Initial thickness"; one text field "Describe the backside material and its thickness" | F/L |
| 3.8 | "What are we dicing?" … **Die (sub-dicing)** | "Die" | L |
| 3.9 | **"Maximum chipping"**: read-only "10 µm (silicon, clean streets)" | Missing | F |
| 3.10 | One "Final die size" field ("Calculated: X-index minus street width") | Two calculated fields (X and Y) | S (minor) |
| 3.11 | "Return diced wafers on a frame and ring?" with help "Yes is an extra cost. If no, the wafer remnant ships in a jelly jar or ESD bag." | Extra radio "Wafer remnant ships in" (jelly jar / ESD bag) | F (extra?) |
| 3.12 | Hard path shows only "Maintain die traceability" yes/no | Also traceability type checks + notes | F (extra? check 3.3) |
| 3.13 | Acknowledgement: "Our standard process uses UV release tape, DI water, and Diamaflow surfactant. Contact QP if any of these won't work…" + checkbox **"These processes are compatible with my wafers."** | Checkbox "I acknowledge QP standard processes: UV tape, DI water and surfactant" | L |

## 4. Standard Assembly (Figma 4.1–4.3)

Order: Die information → Package → Photos and approval → Wire bonding → Sealing → Lead trim → Marking. The app has the same order, but split into sections and steps.

| # | Figma | App | Sev |
|---|-------|-----|-----|
| 4.1 | Die info when the die come from wafer prep: values shown **read-only, labelled "From Backgrind and Dicing"** (frame 5.2) | Fields hidden (`showIf: dieFrom=client`) | S |
| 4.2 | Die info includes "Maintain die traceability?" + "Most jobs don't need traceability." | Traceability + type + notes | L/F |
| 4.3 | Package, provider = QP: **"Package and size" select ("Choose from QP's OmPP list")** | Left out (lookup data) | F |
| 4.4 | "Die attach pad (L × W)" is **one two-dimension field**; "Body size (L × W)" too | Separate pad length and pad width; body size is one length | F |
| 4.5 | Decap option "Yes (OCPP)"; package type "Other (short text)" inline | "Yes"; a separate "Describe the package type" | L |
| 4.6 | "Wire count per package", **"Devices to build"** | "Wire count", "Quantity" | L |
| 4.7 | No project name in Package | `package.project_name` | F (extra) |
| 4.8 | Order: provider, pad, height, decap, type, **balling**, pin count, pitch, die/pkg, wire count, devices, body size, description, **"Die thickness check"** (read-only) | Balling last; no thickness check | S/F |
| 4.9 | Photos: help "Extra charge." / "Extra charge. You'll have 2 hours to respond after QP emails the photo." | No help text | L |
| 4.10 | Wire bonding: die attach options read "Conductive epoxy, QMI 529HT", "Non-conductive epoxy, 84-3", "Sintered silver, Atrox 800HTS (extra cost)", "Sintered silver, Atrox 800HT2V (needs metallized backside)" | Bare product names | L |
| 4.11 | "Wire material"; "Wire size" is a **select**; "Special requests" is single-line, optional | "Wire type"; unit input; textarea | L/F |
| 4.12 | "Select die from" (+ wafer map upload) appears only when die come from wafer prep (5.2), not in 4.2/6.2 | Always asked | F |
| 4.13 | Sealing: "Configuration N" blocks. **"How should the cavity be closed?" Fill with encapsulant / Put a lid on it / Leave it open**, "Devices with this configuration", then **radio** Encapsulation (Glob top, Remolded flattened, Dam and fill, Gang lidding, Other) or Lid material (Ceramic, Plastic, Glass, Combo, **I'm sending my own lids**) + "How should the lid be sealed?" (Epoxy full seal, on 2 corners, on 4 corners, Solder seal (combo lids only), Taped on). "+ Add another sealing configuration"; running **"Configurations total: 50 of 50 devices"** | Quantity first; Encapsulate/Lid (2 options, "Open" inside the encapsulation list); selects; lid has "Other"; no running total | S/F/L |
| 4.14 | Lead trim: "Yes, I'll give the length" | "Yes, custom length" | L |
| 4.15 | Marking: "Laser mark artwork" upload; **"Pin 1 corner"** as a corner picker ("tap a corner on the package") | Artwork upload + optional marking text; pin 1 as a textarea | F |

## 5. Overmold Assembly (Figma 5.1–5.3)

The same gaps as Standard (4.1, 4.4, 4.6–4.12, 4.15) apply. Specific to overmold:

| # | Figma | App | Sev |
|---|-------|-----|-----|
| 5.1 | Package type QFN/DFN/SOIC/Other + "Describe the package" ("e.g. 32L custom QFN") | Matches, but uses a separate "Describe the package type" | L |
| 5.2 | **"Fit check"**: read-only "Your die fits this body thickness" | Missing | F |
| 5.3 | Lead finish "QP standard (Ni/Au)" | "QP standard Ni/Au" | L |

## 6. BGA, Flip Chip, COB (Figma 6.1–6.2)

| # | Figma | App | Sev |
|---|-------|-----|-----|
| 6.1 | Metallization, Bumped die?, Bump metallurgy, diameter, height sit **inside Die information** | Separate "Die metallization and bumps" step in `bga-package` | S |
| 6.2 | Package type Other → "Describe the package" + "Package drawing (optional)"; "Bump or wire count per package"; "Devices to build"; "Package size (L × W)" | Close; wording and the L×W field differ | L |
| 6.3 | Photos: **"Photo before bonding?" and "Photo before sealing?"** (separate) | One "Photos during assembly?" | F |
| 6.4 | "How will the die connect? Pick any" is **its own card** after Photos; option "SMT (bill of materials required)" | Last field of Package, "Assembly type" | S/L |
| 6.5 | **Order: Wire bonding → Sealing → Flip chip → SMT → Marking** | `buildSheet.ts` layout: wireBond → flipChip → smt → sealing → marking | S |
| 6.6 | Sealing: fixed fields per method ("Glob top: devices", "Frame and fill: devices", "Overmolded (mold cap): devices"), Mold cap thickness, Frame OD (L × W), "Seal quantities must add up to the devices to build" | Repeating rows with a method select | S |
| 6.7 | Flip chip: **"Method check"** read-only ("Eutectic matches your lead-free bumps"); "If yes, enter the maximum temperature." | No method check | F |
| 6.8 | SMT: "Who provides the BOM materials?"; BOM "PDF or Excel" | "Components provided by" | L |

## 7. Shipping (Figma 7.1–7.2) vs `shared-ending`

| # | Figma | App | Sev |
|---|-------|-----|-----|
| 7.1 | Cards: Special instructions / Rejects and leftovers / Shipping | Instructions step + Shipping step | S |
| 7.2 | "What should we do with reject parts?" Return to customer / Bag and tag / Destroy | "Reject parts disposition" Return / … | L |
| 7.3 | **"What should we do with leftover material?"** Return it / Hold at QP for a set time → "How long should we hold it?" | Missing | F |
| 7.4 | Primary **Attn** + Address always shown; extra addresses are "Address 2: Attn / Address 2 / Quantity to this address / Carrier and account number" + a "Quantities must add up" total | Single "Ship-to address" only when not multiple; split rows use a carrier select + a separate account number | F/S |
| 7.5 | Excess materials: **Attn** + address | Address only | F |
| 7.6 | Shipping label: "PDF, up to 10 MB. Optional. If you skip it, QP will reach out." | Same idea | ok |

## Suggested order of work

1. **Layout shell (1.1–1.4, 1.2 grid):** render a whole build type (or service) as one page, with module steps as sub-headings inside one card, a two-column field grid, a service-level sidebar and a Sales Rep card. This is a renderer change (`FlowSection`/`FormStep`/`OutlineList`); module seeds mostly stay.
2. **Project Information merge (section 2):** fold Start, Services and Furnished into one page; add Project name + QP quote number at order level and drop the per-module project names.
3. **Field and order fixes in the seeds (sections 3–7):** most are seed edits plus the `bgaFcCob` layout order (6.5).
4. **Read-only computed and check fields** (3.9, 4.8, 5.2, 6.7) and **prefilled die info** (4.1): need a display-only field type.
5. **Review and submit page (1.5):** already planned as sub-project 4.

Not proposed: ITAR acknowledgment or upload lockout (2.5). ITAR is out of scope for this repo.
