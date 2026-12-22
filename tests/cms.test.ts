import { test } from "node:test";
import assert from "node:assert/strict";
import { parseContentForm } from "../src/lib/cms/validation";
import { resourceConfig, type ResourceKey } from "../src/lib/cms/resources";

test("CMS validation rejects invalid slugs, URLs and date ranges", () => {
  const project = new FormData();
  project.set("title", "Example"); project.set("slug", "../bad"); project.set("description", "Example");
  project.set("projectState", "development"); project.set("status", "DRAFT");
  assert.throws(() => parseContentForm("projects", project));
  project.set("slug", "example"); project.set("liveUrl", "javascript:alert(1)");
  assert.throws(() => parseContentForm("projects", project));
  project.set("liveUrl", "https://example.com");
  assert.equal(parseContentForm("projects", project).slug, "example");
  const education = new FormData();
  education.set("title", "Example"); education.set("institution", "Example");
  education.set("status", "DRAFT"); education.set("startDate", "2025-01-01"); education.set("endDate", "2024-01-01");
  assert.throws(() => parseContentForm("education", education), /End date/);
});

test("all CMS resources have editable fields", () => {
  const keys: ResourceKey[] = ["profile", "projects", "education", "experience", "skillCategories", "skills",
    "articleCategories", "tags", "articles", "certifications", "timeline", "socialLinks", "settings"];
  for (const key of keys) assert.ok(resourceConfig(key).fields.length);
});
