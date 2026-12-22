import "server-only";
import { getDatabase } from "@/lib/database";
import { resourceConfig, type ResourceKey } from "./resources";
import { parseContentForm, parseId } from "./validation";

type Row = Record<string, unknown>;
type Delegate = {
  findMany: (args: object) => Promise<Row[]>;
  findUnique: (args: object) => Promise<Row | null>;
  count: (args: object) => Promise<number>;
  create: (args: object) => Promise<Row>;
  update: (args: object) => Promise<Row>;
  delete: (args: object) => Promise<Row>;
};
function delegate(db: unknown, model: string): Delegate {
  return (db as Record<string, Delegate>)[model];
}
function plain(row: Row): Row { return JSON.parse(JSON.stringify(row)) as Row; }
function unpack(resource: ResourceKey, row: Row): Row {
  const result = plain(row);
  if (resource === "settings") return { ...result, ...(result.values as Row) };
  if (resource === "projects" && Array.isArray(result.media))
    result.mediaIds = (result.media as Row[]).map((item) => item.mediaId);
  if (resource === "articles" && Array.isArray(result.tags))
    result.tagIds = (result.tags as Row[]).map((item) => item.id);
  return result;
}
function includeFor(resource: ResourceKey) {
  return resource === "projects" ? { media: { orderBy: { sortOrder: "asc" } } }
    : resource === "articles" ? { tags: true } : undefined;
}

export async function listContent(resource: ResourceKey, query: string, status: string, page: number, sort = "default") {
  const config = resourceConfig(resource);
  const model = delegate(getDatabase(), config.model);
  const where = {
    ...(config.singleton ? { key: config.singleton } : {}),
    ...(query ? { [config.search]: { contains: query.slice(0, 200), mode: "insensitive" } } : {}),
    ...(config.published && ["DRAFT", "PUBLISHED"].includes(status) ? { status } : {}),
  };
  const [rows, total] = await Promise.all([
    model.findMany({ where, orderBy: sort === "asc" || sort === "desc" ? [{ [config.search]: sort }, { id: "asc" }] : config.ordered ? [{ sortOrder: "asc" }, { id: "asc" }] : [{ [config.search]: "asc" }, { id: "asc" }],
      skip: (page - 1) * 20, take: 20 }),
    model.count({ where }),
  ]);
  return { rows: rows.map((row) => unpack(resource, row)), total };
}

export async function getContent(resource: ResourceKey, id: string) {
  const row = await delegate(getDatabase(), resourceConfig(resource).model).findUnique({ where: { id: parseId(id) }, include: includeFor(resource) });
  return row ? unpack(resource, row) : null;
}

export async function contentOptions() {
  const db = getDatabase();
  const [media, skills, categories, tags] = await Promise.all([
    db.mediaAsset.findMany({ select: { id: true, originalName: true, kind: true }, orderBy: { originalName: "asc" } }),
    db.skillCategory.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.articleCategory.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
    db.tag.findMany({ select: { id: true, name: true }, orderBy: { name: "asc" } }),
  ]);
  return {
    media: media.map((item) => ({ value: item.id, label: item.originalName, kind: item.kind })),
    skillCategories: skills.map((item) => ({ value: item.id, label: item.name })),
    articleCategories: categories.map((item) => ({ value: item.id, label: item.name })),
    tags: tags.map((item) => ({ value: item.id, label: item.name })),
  };
}
export type ContentOptions = Awaited<ReturnType<typeof contentOptions>>;

export async function saveContent(resource: ResourceKey, id: string | null, form: FormData, adminId: string) {
  const config = resourceConfig(resource);
  const values = parseContentForm(resource, form);
  for (const field of config.fields) {
    if (field.kind === "date" && typeof values[field.key] === "string") values[field.key] = new Date(values[field.key] as string + "T00:00:00.000Z");
  }
  const db = getDatabase();
  return db.$transaction(async (tx) => {
    const model = delegate(tx, config.model);
    if (id && !await model.findUnique({ where: { id: parseId(id) } })) throw new Error("Entry not found.");
    const data: Row = { ...values };
    if (resource === "settings") {
      for (const key of Object.keys(data)) delete data[key];
      data.values = values;
    }
    if (config.singleton && !id) data.key = config.singleton;
    if (resource === "projects") {
      const ids = data.mediaIds as string[]; delete data.mediaIds;
      const media = await tx.mediaAsset.findMany({ where: { id: { in: ids }, kind: "IMAGE" }, select: { id: true } });
      if (media.length !== ids.length) throw new Error("Project images must be existing image assets.");
      data.media = { ...(id ? { deleteMany: {} } : {}), create: ids.map((mediaId, sortOrder) => ({ mediaId, sortOrder })) };
    }
    if (resource === "articles") {
      const ids = data.tagIds as string[]; delete data.tagIds;
      data.tags = { [id ? "set" : "connect"]: ids.map((tagId) => ({ id: tagId })) };
    }
    for (const [key, kind] of [["imageId", "IMAGE"], ["resumeId", "RESUME"]] as const) {
      if (typeof data[key] === "string") {
        const media = await tx.mediaAsset.findUnique({ where: { id: data[key] as string } });
        if (!media || media.kind !== kind) throw new Error("Select an appropriate existing media asset.");
      }
    }
    const row = id ? await model.update({ where: { id }, data }) : await model.create({ data });
    await tx.auditLog.create({ data: { administratorId: adminId, action: id ? "UPDATE" : "CREATE", resource, resourceId: String(row.id) } });
    return String(row.id);
  });
}

export async function deleteContent(resource: ResourceKey, id: string, adminId: string) {
  const config = resourceConfig(resource);
  return getDatabase().$transaction(async (tx) => {
    await delegate(tx, config.model).delete({ where: { id: parseId(id) } });
    await tx.auditLog.create({ data: { administratorId: adminId, action: "DELETE", resource, resourceId: id } });
  });
}

export async function moveContent(resource: ResourceKey, id: string, direction: "up" | "down", adminId: string) {
  const config = resourceConfig(resource);
  if (!config.ordered) throw new Error("This resource cannot be reordered.");
  await getDatabase().$transaction(async (tx) => {
    const model = delegate(tx, config.model);
    const rows = await model.findMany({ select: { id: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
    const index = rows.findIndex((row) => row.id === parseId(id));
    const next = index + (direction === "up" ? -1 : 1);
    if (index < 0 || next < 0 || next >= rows.length) return;
    [rows[index], rows[next]] = [rows[next], rows[index]];
    for (const [sortOrder, row] of rows.entries()) await model.update({ where: { id: row.id }, data: { sortOrder } });
    await tx.auditLog.create({ data: { administratorId: adminId, action: "REORDER", resource, resourceId: id } });
  }, { isolationLevel: "Serializable" });
}
