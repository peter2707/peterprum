import { createRoot } from "react-dom/client";
import { ContentEditor } from "../../src/components/admin/content-editor";

createRoot(document.getElementById("root")!).render(
  <ContentEditor resource="projects" record={{ title: "Example", description: "Initial description", architecture: "Initial architecture" }}
    options={{ media: [], skillCategories: [], articleCategories: [], tags: [] }} />
);
