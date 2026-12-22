import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { getDatabase } from "../src/lib/database";
import { saveContent, getContent, listContent, moveContent, deleteContent } from "../src/lib/cms/repository";
import { getPublicContent } from "../src/lib/content/public-content";
import { dashboardData } from "../src/lib/cms/dashboard";
import { appIds, resourceConfig, type ResourceKey } from "../src/lib/cms/resources";

test("CMS CRUD, relationships, ordering and publication", { skip: process.env.RUN_CMS_DB_TESTS !== "1" }, async () => {
  const url = new URL(process.env.DATABASE_URL || "postgresql://invalid");
  assert.ok(["127.0.0.1", "localhost"].includes(url.hostname) && url.pathname === "/peter_port_test",
    "Use a disposable local peter_port_test database.");
  const db = getDatabase();
  const marker = randomUUID().slice(0, 8);
  const created: { resource: ResourceKey; id: string }[] = [];
  const ids: Partial<Record<ResourceKey, string>> = {};
  let adminId = "";
  const mediaIds: string[] = [];
  try {
    assert.equal(await db.profile.count(), 0, "Test database must be empty.");
    assert.equal(await db.siteSettings.count(), 0, "Test database must be empty.");
    const admin = await db.administrator.create({ data: { email: marker + "@example.invalid", passwordHash: "test-only" } });
    adminId = admin.id;
    for (const kind of ["IMAGE", "RESUME"] as const) {
      const media = await db.mediaAsset.create({ data: { storageKey: "/documents/test-" + marker + "-" + kind, originalName: kind, mimeType: kind === "IMAGE" ? "image/png" : "application/pdf", sizeBytes: 1, kind } });
      mediaIds.push(media.id);
    }
    const resources: ResourceKey[] = ["skillCategories", "skills", "articleCategories", "tags", "profile",
      "projects", "education", "experience", "articles", "certifications", "timeline", "socialLinks", "settings"];
    function formFor(resource: ResourceKey) {
      const form = new FormData();
      for (const field of resourceConfig(resource).fields) {
        if (field.kind === "status") form.set(field.key, "PUBLISHED");
        else if (field.kind === "number") form.set(field.key, "0");
        else if (field.kind === "boolean") form.set(field.key, "on");
        else if (field.kind === "select") form.set(field.key, field.options![0]);
        else if (field.kind === "date") form.set(field.key, "2024-01-01");
        else if (field.kind === "url") form.set(field.key, "https://example.com");
        else if (field.kind === "email") form.set(field.key, "test@example.invalid");
        else if (field.kind === "relation" && field.source === "media") form.set(field.key, field.key === "resumeId" ? mediaIds[1] : mediaIds[0]);
        else if (field.kind === "multi" && field.source === "media") form.append(field.key, mediaIds[0]);
        else if (field.kind === "relation" && field.required) form.set(field.key, ids.skillCategories!);
        else if (field.kind === "multi" && field.source === "apps") for (const app of appIds) form.append(field.key, app);
        else if (field.kind === "multi" && field.source === "tags") form.append(field.key, ids.tags!);
        else if (field.kind === "text" || field.kind === "long") form.set(field.key,
          field.key === "slug" ? resource.toLowerCase() + "-" + marker : "Test " + resource + " " + marker);
      }
      if (resource === "articles") form.set("categoryId", ids.articleCategories!);
      return form;
    }
    for (const resource of resources) {
      const form = formFor(resource);
      const id = await saveContent(resource, null, form, adminId);
      created.push({ resource, id }); ids[resource] = id;
      assert.ok(await getContent(resource, id), resource + " read");
      assert.equal((await listContent(resource, "", "", 1)).total, 1, resource + " list");
      assert.equal(await saveContent(resource, id, form, adminId), id, resource + " update");
    }
    const extra = formFor("projects");
    extra.set("slug", "second-" + marker);
    extra.set("title", "Second project");
    extra.set("sortOrder", "1");
    extra.set("status", "DRAFT");
    const second = await saveContent("projects", null, extra, adminId);
    created.push({ resource: "projects", id: second });
    await moveContent("projects", second, "up", adminId);
    assert.equal((await getContent("projects", second))?.sortOrder, 0);
    const published = await getPublicContent();
    assert.equal(published.projects.length, 1);
    assert.equal(published.articles.length, 1);
    assert.match(published.profile.resume, /^\/documents\/test-/);
    assert.match(published.projects[0].screenshot, /^\/documents\/test-/);
    assert.equal(published.settings.name, "Test settings " + marker);
    assert.equal(published.skillCategories[0].skills.length, 1);
    const dashboard = await dashboardData(7);
    assert.equal(dashboard.projects, 1);
    assert.equal(dashboard.chart.length, 7);
  } finally {
    for (const entry of created.reverse()) await deleteContent(entry.resource, entry.id, adminId);
    if (mediaIds.length) await db.mediaAsset.deleteMany({ where: { id: { in: mediaIds } } });
    if (adminId) {
      await db.auditLog.deleteMany({ where: { administratorId: adminId } });
      await db.administrator.delete({ where: { id: adminId } });
    }
    await db.$disconnect();
  }
});
