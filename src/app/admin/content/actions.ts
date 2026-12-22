"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdministrator } from "@/lib/auth/authorize";
import { isResource, type ResourceKey } from "@/lib/cms/resources";
import { parseContentForm, parseId } from "@/lib/cms/validation";
import { deleteContent, moveContent, saveContent } from "@/lib/cms/repository";

export type CmsState = { error: string };
function resourceFrom(form: FormData): ResourceKey {
  const key = String(form.get("resource") || "");
  if (!isResource(key)) throw new Error("Unknown resource.");
  return key;
}
function refresh(resource: ResourceKey) {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/content/" + resource);
}

export async function saveAction(_previous: CmsState, form: FormData): Promise<CmsState> {
  const admin = await requireAdministrator();
  let resource: ResourceKey;
  try {
    resource = resourceFrom(form);
    parseContentForm(resource, form);
  } catch (error) {
    return { error: error instanceof Error ? error.message : "Invalid input." };
  }
  try {
    const rawId = form.get("id");
    await saveContent(resource, rawId ? parseId(rawId) : null, form, admin.id);
  } catch {
    return { error: "Could not save. Check for duplicate values and valid related entries." };
  }
  refresh(resource);
  redirect("/admin/content/" + resource + "?saved=1");
}

export async function deleteAction(form: FormData) {
  const admin = await requireAdministrator();
  const resource = resourceFrom(form);
  if (form.get("confirmed") !== "yes") throw new Error("Deletion confirmation required.");
  await deleteContent(resource, parseId(form.get("id")), admin.id);
  refresh(resource);
  redirect("/admin/content/" + resource + "?deleted=1");
}

export async function moveAction(form: FormData) {
  const admin = await requireAdministrator();
  const resource = resourceFrom(form);
  const direction = form.get("direction");
  if (direction !== "up" && direction !== "down") throw new Error("Invalid direction.");
  await moveContent(resource, parseId(form.get("id")), direction, admin.id);
  refresh(resource);
  redirect("/admin/content/" + resource);
}
