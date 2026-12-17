import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import { createApp } from "../src/app.js";
import { AuditEvent } from "../src/models/audit-event.model.js";
import { ChangeRequest } from "../src/models/change-request.model.js";
import { Project } from "../src/models/project.model.js";
import { User } from "../src/models/user.model.js";

let mongo;
let app;

const ownerDetails = {
  name: "Ananya Sharma",
  email: "ananya@example.com",
  password: "StrongPass123!"
};

const projectDetails = {
  title: "Northstar Website Redesign",
  clientName: "Northstar Bakery",
  scopeSummary: "Design and build seven marketing pages, including copy layout and responsive implementation.",
  originalMinutes: 2400,
  originalFeePaise: 4000000
};

async function register(details = ownerDetails) {
  const agent = request.agent(app);
  const response = await agent.post("/api/auth/register").send(details);
  return { agent, response };
}

async function createActiveProject(agent, details = projectDetails) {
  const created = await agent.post("/api/projects").send(details);
  expect(created.status).toBe(201);
  const projectId = created.body.data.project.id;
  const shared = await agent.post(`/api/projects/${projectId}/share/enable`);
  expect(shared.status).toBe(200);
  return { projectId, token: shared.body.data.shareToken };
}

async function addChange(agent, projectId, overrides = {}) {
  return agent.post(`/api/projects/${projectId}/changes`).send({
    title: "Add five landing pages",
    description: "Five campaign-specific pages with responsive layouts and forms.",
    additionalMinutes: 480,
    additionalFeePaise: 800000,
    ...overrides
  });
}

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
  app = createApp();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Project.deleteMany({}),
    ChangeRequest.deleteMany({}),
    AuditEvent.deleteMany({})
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongo.stop();
});

describe("authentication and validation", () => {
  it("registers, normalizes email, stores a hash, and manages a session", async () => {
    const first = request.agent(app);
    const registered = await first.post("/api/auth/register").send({
      ...ownerDetails,
      email: "  ANANYA@Example.COM "
    });

    expect(registered.status).toBe(201);
    expect(registered.body.data.user.email).toBe("ananya@example.com");
    expect(registered.body.data.user).not.toHaveProperty("passwordHash");
    expect(registered.headers["set-cookie"].join(";")).toContain("HttpOnly");

    const stored = await User.findOne({ email: "ananya@example.com" }).select("+passwordHash");
    expect(stored.passwordHash).not.toBe(ownerDetails.password);
    expect(stored.passwordHash.startsWith("$2")).toBe(true);

    const duplicate = await request(app).post("/api/auth/register").send(ownerDetails);
    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error.code).toBe("EMAIL_IN_USE");

    const me = await first.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.user.name).toBe(ownerDetails.name);

    expect((await first.post("/api/auth/logout")).status).toBe(204);
    expect((await first.get("/api/auth/me")).status).toBe(401);

    const wrong = await request(app).post("/api/auth/login").send({
      email: ownerDetails.email,
      password: "NotThePassword!"
    });
    expect(wrong.status).toBe(401);

    const second = request.agent(app);
    const loggedIn = await second.post("/api/auth/login").send({
      email: "ANANYA@example.com",
      password: ownerDetails.password
    });
    expect(loggedIn.status).toBe(200);
    expect((await second.get("/api/auth/me")).status).toBe(200);
  });

  it("validates project and change input and rejects malformed amounts", async () => {
    const { agent } = await register();
    const invalidProject = await agent.post("/api/projects").send({
      title: "A",
      clientName: "",
      scopeSummary: "short",
      originalMinutes: 1.5,
      originalFeePaise: -1
    });

    expect(invalidProject.status).toBe(400);
    expect(invalidProject.body.error.code).toBe("VALIDATION_ERROR");
    expect(Object.keys(invalidProject.body.error.fields).length).toBeGreaterThanOrEqual(4);

    const { projectId } = await createActiveProject(agent);
    const invalidChange = await addChange(agent, projectId, {
      additionalMinutes: 0,
      additionalFeePaise: 12.5
    });
    expect(invalidChange.status).toBe(400);
    expect(invalidChange.body.error.code).toBe("VALIDATION_ERROR");
  });
});

describe("project lifecycle and ownership", () => {
  it("locks the draft baseline after sharing and isolates freelancers", async () => {
    const { agent: owner } = await register();
    const { agent: stranger } = await register({
      name: "Vikram Rao",
      email: "vikram@example.com",
      password: "AnotherPass123!"
    });

    const created = await owner.post("/api/projects").send(projectDetails);
    const projectId = created.body.data.project.id;
    expect(created.status).toBe(201);
    expect(created.body.data.project.status).toBe("draft");

    const earlyChange = await addChange(owner, projectId);
    expect(earlyChange.status).toBe(409);
    expect(earlyChange.body.error.code).toBe("PROJECT_NOT_ACTIVE");

    const edited = await owner.patch(`/api/projects/${projectId}`).send({
      title: "Northstar Digital Redesign"
    });
    expect(edited.status).toBe(200);
    expect(edited.body.data.project.title).toBe("Northstar Digital Redesign");

    const shared = await owner.post(`/api/projects/${projectId}/share/enable`);
    expect(shared.status).toBe(200);
    expect(shared.body.data.project.status).toBe("active");
    expect(shared.body.data.project.shareEnabled).toBe(true);
    expect(shared.body.data.shareToken).toHaveLength(43);
    expect(shared.body.data.portalPath).toBe(`/portal/${shared.body.data.shareToken}`);
    expect(JSON.stringify(shared.body)).not.toContain("shareTokenHash");

    const locked = await owner.patch(`/api/projects/${projectId}`).send({
      originalFeePaise: 1
    });
    expect(locked.status).toBe(409);
    expect(locked.body.error.code).toBe("BASELINE_LOCKED");

    expect((await stranger.get("/api/projects")).body.data.projects).toEqual([]);
    expect((await stranger.get(`/api/projects/${projectId}`)).status).toBe(404);
    expect((await addChange(stranger, projectId)).status).toBe(404);
    expect((await stranger.post(`/api/projects/${projectId}/archive`)).status).toBe(404);
  });

  it("rotates and disables client links without resurrecting old tokens", async () => {
    const { agent } = await register();
    const { projectId, token: firstToken } = await createActiveProject(agent);

    expect((await request(app).get(`/api/portal/${firstToken}`)).status).toBe(200);

    const rotated = await agent.post(`/api/projects/${projectId}/share/rotate`);
    expect(rotated.status).toBe(200);
    const secondToken = rotated.body.data.shareToken;
    expect(secondToken).not.toBe(firstToken);

    const oldLink = await request(app).get(`/api/portal/${firstToken}`);
    expect(oldLink.status).toBe(404);
    expect(oldLink.body.error.code).toBe("INVALID_CLIENT_LINK");
    expect((await request(app).get(`/api/portal/${secondToken}`)).status).toBe(200);

    const disabled = await agent.delete(`/api/projects/${projectId}/share`);
    expect(disabled.status).toBe(200);
    expect(disabled.body.data.project.shareEnabled).toBe(false);
    expect((await request(app).get(`/api/portal/${secondToken}`)).status).toBe(404);

    const enabledAgain = await agent.post(`/api/projects/${projectId}/share/enable`);
    expect(enabledAgain.status).toBe(200);
    expect(enabledAgain.body.data.shareToken).not.toBe(secondToken);
    expect((await request(app).get(`/api/portal/${enabledAgain.body.data.shareToken}`)).status).toBe(200);
  });
});

describe("change approval workflow", () => {
  it("updates revised totals only after approval and preserves a clean audit trail", async () => {
    const { agent } = await register();
    const { projectId, token } = await createActiveProject(agent);

    const first = await addChange(agent, projectId);
    expect(first.status).toBe(201);
    expect(first.body.data.change.status).toBe("pending");
    const firstId = first.body.data.change.id;

    const second = await addChange(agent, projectId, {
      title: "Additional illustration set",
      description: "Three custom spot illustrations requested after the original agreement.",
      additionalMinutes: 180,
      additionalFeePaise: 300000
    });
    expect(second.status).toBe(201);
    const secondId = second.body.data.change.id;

    let details = await agent.get(`/api/projects/${projectId}`);
    expect(details.body.data.summary).toEqual({
      original: { minutes: 2400, feePaise: 4000000 },
      approved: { minutes: 0, feePaise: 0 },
      pending: { minutes: 660, feePaise: 1100000 },
      declined: { minutes: 0, feePaise: 0 },
      revised: { minutes: 2400, feePaise: 4000000 }
    });

    const portalBefore = await request(app).get(`/api/portal/${token}`);
    expect(portalBefore.status).toBe(200);
    expect(portalBefore.body.data.portal.freelancer.name).toBe(ownerDetails.name);
    expect(portalBefore.body.data.portal.agreement.revised).toEqual({
      minutes: 2400,
      feePaise: 4000000
    });
    expect(portalBefore.body.data.portal.changeRequests).toHaveLength(2);
    const serializedPortal = JSON.stringify(portalBefore.body);
    expect(serializedPortal).not.toContain(ownerDetails.email);
    expect(serializedPortal).not.toContain("passwordHash");
    expect(serializedPortal).not.toContain("createdBy");

    const approved = await request(app)
      .post(`/api/portal/${token}/changes/${firstId}/decision`)
      .send({ decision: "approved", note: "Approved for the revised launch." });
    expect(approved.status).toBe(200);
    expect(approved.body.data.change.status).toBe("approved");
    expect(approved.body.data.agreement.revised).toEqual({
      minutes: 2880,
      feePaise: 4800000
    });
    expect(approved.body.data.agreement.pending).toEqual({
      minutes: 180,
      feePaise: 300000
    });

    const duplicateDecision = await request(app)
      .post(`/api/portal/${token}/changes/${firstId}/decision`)
      .send({ decision: "declined" });
    expect(duplicateDecision.status).toBe(409);
    expect(duplicateDecision.body.error.code).toBe("ALREADY_DECIDED");

    const declined = await request(app)
      .post(`/api/portal/${token}/changes/${secondId}/decision`)
      .send({ decision: "declined", note: "Not needed for this launch." });
    expect(declined.status).toBe(200);
    expect(declined.body.data.change.status).toBe("declined");

    details = await agent.get(`/api/projects/${projectId}`);
    expect(details.body.data.summary).toEqual({
      original: { minutes: 2400, feePaise: 4000000 },
      approved: { minutes: 480, feePaise: 800000 },
      pending: { minutes: 0, feePaise: 0 },
      declined: { minutes: 180, feePaise: 300000 },
      revised: { minutes: 2880, feePaise: 4800000 }
    });
    expect(details.body.data.audit.some((event) => event.action === "change.approved")).toBe(true);
    expect(details.body.data.audit.some((event) => event.action === "change.declined")).toBe(true);

    const editFinal = await agent
      .patch(`/api/projects/${projectId}/changes/${firstId}`)
      .send({ title: "Changed after approval" });
    expect(editFinal.status).toBe(409);
    expect(editFinal.body.error.code).toBe("CHANGE_NOT_PENDING");
  });

  it("allows withdrawing pending work and hides it from the client portal", async () => {
    const { agent } = await register();
    const { projectId, token } = await createActiveProject(agent);
    const created = await addChange(agent, projectId);
    const changeId = created.body.data.change.id;

    const updated = await agent
      .patch(`/api/projects/${projectId}/changes/${changeId}`)
      .send({ title: "Add three landing pages", additionalMinutes: 300 });
    expect(updated.status).toBe(200);
    expect(updated.body.data.change.title).toBe("Add three landing pages");
    expect(updated.body.data.change.additionalMinutes).toBe(300);

    const withdrawn = await agent.delete(`/api/projects/${projectId}/changes/${changeId}`);
    expect(withdrawn.status).toBe(200);
    expect(withdrawn.body.data.change.status).toBe("withdrawn");

    const portal = await request(app).get(`/api/portal/${token}`);
    expect(portal.body.data.portal.changeRequests).toEqual([]);
    expect(portal.body.data.portal.agreement.revised).toEqual({
      minutes: 2400,
      feePaise: 4000000
    });
    expect(portal.body.data.portal.agreement.pending).toEqual({
      minutes: 0,
      feePaise: 0
    });

    const decided = await request(app)
      .post(`/api/portal/${token}/changes/${changeId}/decision`)
      .send({ decision: "approved" });
    expect(decided.status).toBe(409);
    expect(decided.body.error.code).toBe("CHANGE_NOT_PENDING");
  });

  it("accepts only one decision when two clients approve concurrently", async () => {
    const { agent } = await register();
    const { projectId, token } = await createActiveProject(agent);
    const created = await addChange(agent, projectId);
    const changeId = created.body.data.change.id;
    const endpoint = `/api/portal/${token}/changes/${changeId}/decision`;

    const responses = await Promise.all([
      request(app).post(endpoint).send({ decision: "approved", note: "First click" }),
      request(app).post(endpoint).send({ decision: "declined", note: "Second click" })
    ]);

    expect(responses.map((response) => response.status).sort()).toEqual([200, 409]);
    expect(responses.find((response) => response.status === 409).body.error.code).toBe(
      "ALREADY_DECIDED"
    );

    const details = await agent.get(`/api/projects/${projectId}`);
    const finalChange = details.body.data.changes.find((change) => change.id === changeId);
    expect(["approved", "declined"]).toContain(finalChange.status);
    if (finalChange.status === "approved") {
      expect(details.body.data.summary.approved).toEqual({ minutes: 480, feePaise: 800000 });
      expect(details.body.data.summary.revised).toEqual({ minutes: 2880, feePaise: 4800000 });
    } else {
      expect(details.body.data.summary.approved).toEqual({ minutes: 0, feePaise: 0 });
      expect(details.body.data.summary.revised).toEqual({ minutes: 2400, feePaise: 4000000 });
    }

    const stored = await ChangeRequest.findById(changeId).lean();
    expect(stored.status).toBe(finalChange.status);
    expect(
      await AuditEvent.countDocuments({
        entityId: stored._id,
        action: { $in: ["change.approved", "change.declined"] }
      })
    ).toBe(1);
  });

  it("archives read-only projects and invalidates their client links", async () => {
    const { agent } = await register();
    const { projectId, token } = await createActiveProject(agent);
    const archived = await agent.post(`/api/projects/${projectId}/archive`);
    expect(archived.status).toBe(200);
    expect(archived.body.data.project.status).toBe("archived");
    expect(archived.body.data.project.shareEnabled).toBe(false);

    const portal = await request(app).get(`/api/portal/${token}`);
    expect(portal.status).toBe(404);
    const blocked = await addChange(agent, projectId);
    expect(blocked.status).toBe(409);
    expect(blocked.body.error.code).toBe("PROJECT_ARCHIVED");
  });

  it("returns a clear error for invalid portal tokens and cross-project decisions", async () => {
    const { agent } = await register();
    const first = await createActiveProject(agent);
    const second = await createActiveProject(agent, {
      ...projectDetails,
      title: "Second Project"
    });
    const foreignChange = await addChange(agent, second.projectId);
    const foreignId = foreignChange.body.data.change.id;

    expect((await request(app).get("/api/portal/not-a-real-token")).status).toBe(404);
    const wrongPortal = await request(app)
      .post(`/api/portal/${first.token}/changes/${foreignId}/decision`)
      .send({ decision: "approved" });
    expect(wrongPortal.status).toBe(404);
    expect((await agent.get("/api/projects/not-an-object-id")).status).toBe(404);
  });
});
