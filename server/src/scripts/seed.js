import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { connectDatabase, disconnectDatabase } from "../config/db.js";
import { AuditEvent } from "../models/audit-event.model.js";
import { ChangeRequest } from "../models/change-request.model.js";
import { Project } from "../models/project.model.js";
import { User } from "../models/user.model.js";
import { hashShareToken } from "../utils/security.js";

const DEMO_EMAIL = "demo@scopeguard.local";
const DEMO_PASSWORD = "ScopeDemo!2026";

function deterministicPortalToken(label) {
  return crypto.createHash("sha256").update(label).digest("base64url");
}

async function seed() {
  await connectDatabase();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  let user = await User.findOne({ email: DEMO_EMAIL });
  if (!user) {
    user = await User.create({
      name: "Ananya Sharma",
      email: DEMO_EMAIL,
      passwordHash
    });
  } else {
    user.name = "Ananya Sharma";
    user.passwordHash = passwordHash;
    await user.save();

    const oldProjects = await Project.find({ owner: user._id }).select("_id").lean();
    const oldIds = oldProjects.map((project) => project._id);
    await Promise.all([
      ChangeRequest.deleteMany({ project: { $in: oldIds } }),
      AuditEvent.deleteMany({ project: { $in: oldIds } }),
      Project.deleteMany({ owner: user._id })
    ]);
  }

  const northstarToken = deterministicPortalToken("scopeguard-northstar-demo");
  const atlasToken = deterministicPortalToken("scopeguard-atlas-demo");

  const northstar = await Project.create({
    owner: user._id,
    title: "Northstar Website Redesign",
    clientName: "Northstar Bakery",
    scopeSummary:
      "Design and build seven marketing pages for the new website, including responsive layouts, copy placement, a contact form and launch support. Online ordering and custom e-commerce checkout are outside this phase.",
    originalMinutes: 2400,
    originalFeePaise: 4000000,
    status: "active",
    shareEnabled: true,
    shareTokenHash: hashShareToken(northstarToken),
    shareCreatedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
  });

  const atlas = await Project.create({
    owner: user._id,
    title: "Atlas Field App — Sprint 1",
    clientName: "Atlas Logistics",
    scopeSummary:
      "Deliver the first mobile-friendly field reporting sprint: secure sign-in, daily inspection forms, photo attachment placeholders and a read-only supervisor dashboard.",
    originalMinutes: 1800,
    originalFeePaise: 4500000,
    status: "active",
    shareEnabled: true,
    shareTokenHash: hashShareToken(atlasToken),
    shareCreatedAt: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000)
  });

  const kite = await Project.create({
    owner: user._id,
    title: "Kite House Brand Sprint",
    clientName: "Kite House Studio",
    scopeSummary:
      "Create a focused identity direction for the studio launch: two visual routes, one selected route refined into a practical mark, colour palette, typography system and a concise usage guide.",
    originalMinutes: 1200,
    originalFeePaise: 3000000,
    status: "draft",
    shareEnabled: false
  });

  const approved = await ChangeRequest.create({
    project: northstar._id,
    createdBy: user._id,
    title: "Add five campaign landing pages",
    description:
      "Five additional responsive landing pages for the spring campaign, each using an existing page template with campaign-specific copy and imagery.",
    additionalMinutes: 480,
    additionalFeePaise: 800000,
    status: "approved",
    decisionNote: "Approved — these pages are needed for the spring launch.",
    decidedAt: new Date(Date.now() - 24 * 60 * 60 * 1000)
  });

  const pending = await ChangeRequest.create({
    project: northstar._id,
    createdBy: user._id,
    title: "Connect newsletter signup to Mailchimp",
    description:
      "Add a newsletter form to the footer and journal page, connect it to the client’s Mailchimp audience and include basic success and error states. This integration was not part of the original form scope.",
    additionalMinutes: 180,
    additionalFeePaise: 300000,
    status: "pending"
  });

  const declined = await ChangeRequest.create({
    project: northstar._id,
    createdBy: user._id,
    title: "Build a custom storefront checkout",
    description:
      "Design and implement a custom checkout flow with product variations, delivery estimates and payment-provider integration.",
    additionalMinutes: 240,
    additionalFeePaise: 400000,
    status: "declined",
    decisionNote: "Let’s keep the store out of this phase and revisit it after launch.",
    decidedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  });

  const atlasChange = await ChangeRequest.create({
    project: atlas._id,
    createdBy: user._id,
    title: "Add supervisor CSV export",
    description:
      "Add a date-filtered export button to the supervisor dashboard so completed inspections can be downloaded as a CSV file.",
    additionalMinutes: 240,
    additionalFeePaise: 600000,
    status: "approved",
    decisionNote: "Approved for the sprint review.",
    decidedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000)
  });

  await AuditEvent.insertMany([
    {
      project: kite._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "project.created",
      entityType: "project",
      entityId: kite._id
    },
    {
      project: atlas._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "project.activated_and_shared",
      entityType: "project",
      entityId: atlas._id
    },
    {
      project: atlas._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "change.created",
      entityType: "change_request",
      entityId: atlasChange._id
    },
    {
      project: atlas._id,
      actorType: "client",
      actorName: "Atlas Logistics",
      action: "change.approved",
      entityType: "change_request",
      entityId: atlasChange._id
    },
    {
      project: northstar._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "project.activated_and_shared",
      entityType: "project",
      entityId: northstar._id
    },
    {
      project: northstar._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "change.created",
      entityType: "change_request",
      entityId: approved._id
    },
    {
      project: northstar._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "change.created",
      entityType: "change_request",
      entityId: declined._id
    },
    {
      project: northstar._id,
      actorType: "client",
      actorName: "Northstar Bakery",
      action: "change.approved",
      entityType: "change_request",
      entityId: approved._id
    },
    {
      project: northstar._id,
      actorType: "client",
      actorName: "Northstar Bakery",
      action: "change.declined",
      entityType: "change_request",
      entityId: declined._id
    },
    {
      project: northstar._id,
      actorType: "freelancer",
      actorName: "Project owner",
      action: "change.created",
      entityType: "change_request",
      entityId: pending._id
    }
  ]);

  console.log("ScopeGuard demo data is ready.");
  console.log(`Login: ${DEMO_EMAIL}`);
  console.log(`Password: ${DEMO_PASSWORD}`);
  console.log(`Northstar client portal: /portal/${northstarToken}`);
  console.log(`Atlas client portal: /portal/${atlasToken}`);
}

seed()
  .catch((error) => {
    console.error("Could not seed ScopeGuard:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDatabase();
  });
