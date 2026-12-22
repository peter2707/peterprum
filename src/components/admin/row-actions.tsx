"use client";

import { deleteAction, moveAction } from "@/app/admin/content/actions";
import type { ResourceKey } from "@/lib/cms/resources";

export function RowActions({ resource, id, ordered }: { resource: ResourceKey; id: string; ordered: boolean }) {
  return <div className="cms-row-actions">
    {ordered && (["up", "down"] as const).map((direction) => <form action={moveAction} key={direction}>
      <input type="hidden" name="resource" value={resource} /><input type="hidden" name="id" value={id} />
      <input type="hidden" name="direction" value={direction} /><button aria-label={"Move " + direction}>{direction === "up" ? "↑" : "↓"}</button>
    </form>)}
    <details className="cms-delete-details"><summary>Delete</summary><form action={deleteAction} onSubmit={(event) => {
      if (!window.confirm("Permanently delete this entry? Related records may also be removed.")) event.preventDefault();
    }}>
      <input type="hidden" name="resource" value={resource} /><input type="hidden" name="id" value={id} />
      <label><input type="checkbox" name="confirmed" value="yes" required /> Confirm deletion</label><button className="cms-danger">Delete permanently</button>
    </form></details>
  </div>;
}
