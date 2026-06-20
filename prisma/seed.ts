/**
 * Idempotent seed: clears all tables, then inserts ~14 complaints spread across
 * every status and severity — some SLA-breached, some closed with full CAPA +
 * audit history, some still in early triage. Produces enough variety that the
 * queue, stat cards, and detail tabs all look real.
 */

import { PrismaClient } from "@prisma/client";
import {
  slaDueDate,
  type Severity,
  type ComplaintStatus,
  type FishboneCategory,
  type CapaType,
  type CapaStatus,
} from "../src/lib/complaint";

const prisma = new PrismaClient();

const day = 24 * 60 * 60 * 1000;
const now = Date.now();
const daysAgo = (n: number) => new Date(now - n * day);
const daysFromNow = (n: number) => new Date(now + n * day);

interface SeedComplaint {
  ref: string;
  customer: string;
  product: string;
  description: string;
  severity: Severity;
  status: ComplaintStatus;
  createdDaysAgo: number;
  fishbone?: FishboneCategory;
  rootCause?: string;
  whys?: string[];
  actions?: { type: CapaType; description: string; owner: string; status: CapaStatus; dueInDays: number }[];
  responseLetter?: string;
  closedDaysAgo?: number;
}

const COMPLAINTS: SeedComplaint[] = [
  {
    ref: "QC-2026-0001",
    customer: "Northwind Traders",
    product: "TitanGrip Cordless Drill",
    description:
      "Battery overheated during normal use and the casing began to melt, producing a burning smell. Potential fire hazard.",
    severity: "Critical",
    status: "INVESTIGATING",
    createdDaysAgo: 5, // SLA 3d → breached
    fishbone: "Material",
    whys: [
      "Battery pack overheated under normal load",
      "Cell internal resistance was abnormally high",
      "A bad lot of lithium cells was used",
      "Incoming inspection did not test cell resistance",
      "QC sampling plan omitted electrical characterization",
    ],
  },
  {
    ref: "QC-2026-0002",
    customer: "Contoso Pharmacy",
    product: "ClearVue Blood Glucose Meter",
    description:
      "Device displayed readings 30% lower than a reference lab test, risking patient safety. Regulatory concern raised.",
    severity: "Critical",
    status: "CLOSED",
    createdDaysAgo: 20,
    closedDaysAgo: 18, // closed within 3d → met
    fishbone: "Measurement",
    rootCause:
      "Calibration coefficient drifted because the reference standard used in production was past its recertification date.",
    whys: [
      "Meter readings were biased low",
      "Calibration coefficient was incorrect",
      "Calibration was performed against an expired reference standard",
      "The standard's recert date was not tracked",
      "No automated expiry alert existed in the calibration system",
    ],
    actions: [
      { type: "corrective", description: "Recalibrate all affected units against a certified NIST-traceable standard and reship.", owner: "M. Tanaka", status: "done", dueInDays: -16 },
      { type: "corrective", description: "Issue customer advisory and recall lot LX-2291.", owner: "QA Lead", status: "done", dueInDays: -15 },
      { type: "preventive", description: "Add automated recertification-expiry alerts to the calibration MES.", owner: "Eng. Systems", status: "done", dueInDays: -10 },
      { type: "preventive", description: "Update SOP-114 to require standard-cert verification before each calibration run.", owner: "QA Lead", status: "done", dueInDays: -12 },
    ],
    responseLetter:
      "Dear Contoso Pharmacy,\n\nThank you for reporting the reading discrepancy on the ClearVue Blood Glucose Meter (reference QC-2026-0002)...\n\nSincerely,\nThe Quality Assurance Team",
  },
  {
    ref: "QC-2026-0003",
    customer: "Fabrikam Inc.",
    product: "AeroFlow HVAC Filter",
    description: "Filter frame arrived cracked along the seam; air bypasses the media when installed.",
    severity: "Major",
    status: "OPEN",
    createdDaysAgo: 1, // SLA 7d → on-time
  },
  {
    ref: "QC-2026-0004",
    customer: "Tailspin Toys",
    product: "RoboPup Interactive Plush",
    description: "Motor stopped working after two days; unit is unresponsive to all inputs.",
    severity: "Major",
    status: "TRIAGED",
    createdDaysAgo: 2,
  },
  {
    ref: "QC-2026-0005",
    customer: "Wide World Importers",
    product: "SteelCore Pressure Cooker",
    description:
      "Steam release valve jammed during cooking, causing a small burn to the user's hand when opening the lid.",
    severity: "Critical",
    status: "ACTION_PLAN",
    createdDaysAgo: 2, // SLA 3d → due-soon/on-time
    fishbone: "Method",
    rootCause: "Valve spring was assembled with insufficient pre-load due to an ambiguous work instruction.",
    whys: [
      "Steam valve failed to release pressure",
      "Valve spring did not actuate at the rated pressure",
      "Spring pre-load was below specification",
      "Operators interpreted the torque step inconsistently",
      "Work instruction WI-08 did not specify a torque value",
    ],
    actions: [
      { type: "corrective", description: "Rework in-stock units to verify spring pre-load with a calibrated gauge.", owner: "Prod. Supervisor", status: "in_progress", dueInDays: 3 },
      { type: "preventive", description: "Revise WI-08 to specify a torque spec and add a poka-yoke gauge at the station.", owner: "Mfg. Eng.", status: "open", dueInDays: 10 },
    ],
  },
  {
    ref: "QC-2026-0006",
    customer: "Adventure Works",
    product: "TrailBlaze Hiking Boots",
    description: "Sole delaminated from the upper after light use in wet conditions.",
    severity: "Major",
    status: "RESPONDED",
    createdDaysAgo: 6,
    fishbone: "Material",
    rootCause: "Adhesive cure time was shortened to meet throughput, weakening the sole bond.",
    whys: [
      "Sole separated from the upper",
      "Adhesive bond strength was below spec",
      "Adhesive was not fully cured before assembly",
      "Cure dwell time was reduced to hit a daily quota",
      "Throughput targets were prioritized over the cure SOP",
    ],
    actions: [
      { type: "corrective", description: "Replace affected pairs and audit current WIP bond strength.", owner: "QA Tech", status: "done", dueInDays: -1 },
      { type: "preventive", description: "Lock cure-time parameter in the line PLC so it cannot be overridden.", owner: "Process Eng.", status: "in_progress", dueInDays: 4 },
    ],
    responseLetter:
      "Dear Adventure Works,\n\nThank you for bringing the sole delamination on the TrailBlaze Hiking Boots to our attention (reference QC-2026-0006)...\n\nSincerely,\nThe Quality Assurance Team",
  },
  {
    ref: "QC-2026-0007",
    customer: "Lucerne Publishing",
    product: "EverInk Gel Pen (12-pack)",
    description: "Three pens in the pack were dried out and would not write out of the box.",
    severity: "Minor",
    status: "OPEN",
    createdDaysAgo: 3, // SLA 14d
  },
  {
    ref: "QC-2026-0008",
    customer: "Proseware Systems",
    product: "DataVault NAS Enclosure",
    description: "Drive bay 4 not detected; LED stays off even with a known-good drive installed.",
    severity: "Major",
    status: "INVESTIGATING",
    createdDaysAgo: 9, // SLA 7d → breached
    fishbone: "Machine",
    whys: [
      "Drive bay 4 does not power on",
      "SATA backplane connector has no continuity",
      "A solder joint on the backplane is cracked",
      "The reflow profile ran cold on the night shift",
      "The reflow oven was not re-profiled after maintenance",
    ],
  },
  {
    ref: "QC-2026-0009",
    customer: "Margie's Travel",
    product: "JetSet Carry-On Spinner",
    description: "Telescoping handle sticks and will not retract fully.",
    severity: "Minor",
    status: "TRIAGED",
    createdDaysAgo: 4,
  },
  {
    ref: "QC-2026-0010",
    customer: "Graphic Design Institute",
    product: "ChromaCal Monitor Calibrator",
    description: "Color profile output is inconsistent between runs on the same display.",
    severity: "Major",
    status: "ACTION_PLAN",
    createdDaysAgo: 5,
    fishbone: "Measurement",
    rootCause: "Ambient light sensor was not shielded, letting room light bias the readings.",
    whys: [
      "Calibration results varied run to run",
      "The sensor picked up stray ambient light",
      "The sensor housing lacked a light shroud",
      "The shroud was value-engineered out to cut cost",
      "Tolerance analysis did not flag the ambient-light risk",
    ],
    actions: [
      { type: "corrective", description: "Ship retrofit shrouds to affected customers.", owner: "Field Quality", status: "open", dueInDays: 6 },
      { type: "preventive", description: "Reinstate the shroud in the BOM and add an ambient-light rejection test.", owner: "Design Eng.", status: "open", dueInDays: 14 },
    ],
  },
  {
    ref: "QC-2026-0011",
    customer: "Coho Vineyard",
    product: "CellarKeeper Wine Fridge",
    description: "Interior temperature runs 4°C warmer than the setpoint.",
    severity: "Major",
    status: "CLOSED",
    createdDaysAgo: 30,
    closedDaysAgo: 21, // created-30, due-23, closed-21 → late → breached historically
    fishbone: "Machine",
    rootCause: "Thermistor placement near the compressor warmed the sensed temperature.",
    whys: [
      "Cabinet ran warmer than setpoint",
      "The control thermistor read low",
      "The thermistor sat in a warm pocket near the compressor duct",
      "The mounting bracket was relocated in a cost-down revision",
      "Thermal validation was skipped for the revised bracket",
    ],
    actions: [
      { type: "corrective", description: "Field-relocate thermistor on affected serial range.", owner: "Service Mgr.", status: "done", dueInDays: -22 },
      { type: "preventive", description: "Require thermal re-validation for any sensor-location change.", owner: "QA Lead", status: "done", dueInDays: -19 },
    ],
    responseLetter:
      "Dear Coho Vineyard,\n\nThank you for reporting the temperature deviation on your CellarKeeper Wine Fridge (reference QC-2026-0011)...\n\nSincerely,\nThe Quality Assurance Team",
  },
  {
    ref: "QC-2026-0012",
    customer: "Blue Yonder Airlines",
    product: "SkyComfort Seat Cushion",
    description: "Cushion foam compressed permanently after a single flight rotation.",
    severity: "Minor",
    status: "INVESTIGATING",
    createdDaysAgo: 6,
    fishbone: "Material",
    whys: [
      "Foam lost loft quickly",
      "Foam density was below spec",
      "Supplier substituted a lower-density grade",
      "The substitution was not flagged on the CoC",
      "Incoming inspection did not verify foam density",
    ],
  },
  {
    ref: "QC-2026-0013",
    customer: "Alpine Ski House",
    product: "PowderPro Snow Goggles",
    description: "Anti-fog coating peeled off the inner lens within the first week.",
    severity: "Minor",
    status: "REOPENED",
    createdDaysAgo: 25,
    fishbone: "Method",
    rootCause:
      "Initial fix addressed only one coating line; a second line was missed, so failures recurred.",
    whys: [
      "Anti-fog coating delaminated",
      "Coating adhesion was poor",
      "Surface prep plasma treatment was too short",
      "The recipe timer was set incorrectly on Line B",
      "Line B was not included in the first corrective action",
    ],
    actions: [
      { type: "corrective", description: "Apply the corrected plasma recipe to Line B and re-qualify.", owner: "Coating Eng.", status: "in_progress", dueInDays: 5 },
      { type: "preventive", description: "Standardize recipes across all coating lines via a locked master recipe.", owner: "Process Eng.", status: "open", dueInDays: 12 },
    ],
  },
  {
    ref: "QC-2026-0014",
    customer: "School of Fine Art",
    product: "ArtisanMix Acrylic Paint Set",
    description: "Two tubes leaked in transit, staining the packaging and adjacent tubes.",
    severity: "Minor",
    status: "RESPONDED",
    createdDaysAgo: 10,
    fishbone: "Method",
    rootCause: "Crimp seal pressure drifted low on the filling line.",
    whys: [
      "Tubes leaked at the crimp",
      "Crimp seal was incomplete",
      "Crimp press pressure was below spec",
      "The press regulator drifted over the shift",
      "No in-line seal-integrity check existed",
    ],
    actions: [
      { type: "corrective", description: "Re-crimp and leak-test the held lot before release.", owner: "Line Lead", status: "done", dueInDays: -2 },
      { type: "preventive", description: "Add an automated vacuum-decay leak test after crimping.", owner: "Mfg. Eng.", status: "open", dueInDays: 9 },
    ],
    responseLetter:
      "Dear School of Fine Art,\n\nThank you for letting us know about the leaking tubes in your ArtisanMix Acrylic Paint Set (reference QC-2026-0014)...\n\nSincerely,\nThe Quality Assurance Team",
  },
];

/** Builds a plausible append-only audit trail matching a complaint's progress. */
function buildAudit(c: SeedComplaint, createdAt: Date) {
  const order: ComplaintStatus[] = [
    "OPEN",
    "TRIAGED",
    "INVESTIGATING",
    "ACTION_PLAN",
    "RESPONDED",
    "CLOSED",
  ];
  const entries: { at: Date; actor: string; action: string; detail: string }[] = [];
  entries.push({
    at: createdAt,
    actor: "Intake Bot",
    action: "CREATED",
    detail: `Complaint logged for ${c.product} from ${c.customer}.`,
  });

  const isReopened = c.status === "REOPENED";
  const targetIdx = isReopened ? order.indexOf("CLOSED") : order.indexOf(c.status);
  let t = createdAt.getTime();
  for (let i = 1; i <= targetIdx; i++) {
    t += Math.max(1, Math.round((day / 2) * (1 + Math.random())));
    const at = new Date(t);
    if (order[i] === "TRIAGED") {
      entries.push({ at, actor: "A. Rivera", action: "TRIAGED", detail: `Severity set to ${c.severity}; SLA clock started.` });
    } else if (order[i] === "INVESTIGATING") {
      entries.push({ at, actor: "QA Investigator", action: "STATUS_CHANGE", detail: "Opened root-cause investigation (5-Whys)." });
    } else if (order[i] === "ACTION_PLAN") {
      entries.push({ at, actor: "QA Investigator", action: "STATUS_CHANGE", detail: "Root cause confirmed; CAPA plan drafted." });
    } else if (order[i] === "RESPONDED") {
      entries.push({ at, actor: "QA Lead", action: "RESPONDED", detail: "Customer response letter sent." });
    } else if (order[i] === "CLOSED") {
      entries.push({ at, actor: "QA Lead", action: "CLOSED", detail: "All CAPA actions verified effective. Complaint closed." });
    }
  }

  if (isReopened) {
    t += day;
    entries.push({ at: new Date(t), actor: "QA Lead", action: "REOPENED", detail: "Recurrence reported by customer; reopening for further investigation." });
  }
  return entries;
}

async function main() {
  console.log("Clearing existing data...");
  await prisma.auditEntry.deleteMany();
  await prisma.capaAction.deleteMany();
  await prisma.why.deleteMany();
  await prisma.complaint.deleteMany();

  console.log(`Seeding ${COMPLAINTS.length} complaints...`);
  for (const c of COMPLAINTS) {
    const createdAt = daysAgo(c.createdDaysAgo);
    const slaDueAt = slaDueDate(c.severity, createdAt);
    const closedAt = c.closedDaysAgo != null ? daysAgo(c.closedDaysAgo) : null;

    const complaint = await prisma.complaint.create({
      data: {
        ref: c.ref,
        customer: c.customer,
        product: c.product,
        description: c.description,
        severity: c.severity,
        status: c.status,
        fishbone: c.fishbone ?? null,
        rootCause: c.rootCause ?? null,
        responseLetter: c.responseLetter ?? null,
        createdAt,
        slaDueAt,
        closedAt,
        whys: c.whys
          ? { create: c.whys.map((text, i) => ({ order: i + 1, text })) }
          : undefined,
        actions: c.actions
          ? {
              create: c.actions.map((a) => ({
                type: a.type,
                description: a.description,
                owner: a.owner,
                status: a.status,
                dueDate: daysFromNow(a.dueInDays),
                createdAt,
              })),
            }
          : undefined,
      },
    });

    const audit = buildAudit(c, createdAt);
    await prisma.auditEntry.createMany({
      data: audit.map((e) => ({ complaintId: complaint.id, ...e })),
    });
  }

  const total = await prisma.complaint.count();
  console.log(`Done. ${total} complaints seeded.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
