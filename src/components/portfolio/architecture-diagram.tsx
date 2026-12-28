import type { Architecture, DiagramNode, NodeKind } from "@/content/project-architecture";

const NODE = { w: 196, h: 86, pitchY: 134, top: 52 };
const WIDTH = 1120;
const kinds: Record<NodeKind, string> = { person: "Person", app: "Application", service: "Logic or service", data: "Data", external: "Outside service or tool" };

function lines(text: string, max = 26) {
  const out: string[] = [];
  for (const word of text.split(" ")) {
    const last = out.at(-1);
    if (last !== undefined && (last + " " + word).length <= max) out[out.length - 1] = last + " " + word;
    else out.push(word);
  }
  return out;
}

/** Draws a project's architecture on a shared grid, so every project page uses the same visual language. */
export function ArchitectureDiagram({ architecture: a, title, id }: { architecture: Architecture; title: string; id: string }) {
  const count = a.columns.length;
  const step = (WIDTH - 2 - NODE.w) / (count - 1);
  const x = (node: DiagramNode) => 1 + node.col * step;
  const y = (node: DiagramNode) => NODE.top + node.row * NODE.pitchY;
  const height = NODE.top + Math.max(...a.nodes.map(node => node.row)) * NODE.pitchY + NODE.h + 6;
  const byId = new Map(a.nodes.map(node => [node.id, node]));
  const find = (nodeId: string) => byId.get(nodeId)!;
  const gap = step - NODE.w;

  // Lines between boxes in the same row leave from the middle. Others leave above or below it, so lines never overlap.
  const ports = new Map<string, { edge: number; at: number }[]>();
  a.edges.forEach((edge, index) => {
    const from = find(edge.from), to = find(edge.to);
    if (from.col === to.col) return;
    const right = to.col > from.col;
    const add = (node: DiagramNode, side: string, other: DiagramNode) => {
      const key = node.id + side;
      ports.set(key, [...(ports.get(key) || []), { edge: index, at: other.row }]);
    };
    add(from, right ? "R" : "L", to); add(to, right ? "L" : "R", from);
  });
  const portY = (node: DiagramNode, side: string, edge: number) => {
    const list = ports.get(node.id + side)!, at = list.find(p => p.edge === edge)!.at, middle = y(node) + NODE.h / 2;
    if (at === node.row || list.length === 1) return middle;
    const same = list.filter(p => at < node.row ? p.at < node.row : p.at > node.row).sort((p, q) => Math.abs(p.at - node.row) - Math.abs(q.at - node.row) || p.edge - q.edge);
    return middle + Math.sign(at - node.row) * (22 + same.findIndex(p => p.edge === edge) * 13);
  };

  const drawn = a.edges.map((edge, index) => {
    const from = find(edge.from), to = find(edge.to);
    if (from.col === to.col) {
      const down = to.row > from.row, cx = x(from) + NODE.w / 2;
      const y1 = down ? y(from) + NODE.h : y(from), y2 = down ? y(to) : y(to) + NODE.h;
      return { edge, d: `M${cx} ${y1}V${y2}`, lx: cx + 9, ly: (y1 + y2) / 2 + 4, anchor: "start" as const };
    }
    const right = to.col > from.col, dir = right ? 1 : -1;
    const x1 = right ? x(from) + NODE.w : x(from), x2 = right ? x(to) : x(to) + NODE.w;
    const y1 = portY(from, right ? "R" : "L", index), y2 = portY(to, right ? "L" : "R", index);
    if (Math.abs(y1 - y2) < 1) return { edge, d: `M${x1} ${y1}H${x2}`, lx: (x1 + x2) / 2, ly: y1 - 6, anchor: "middle" as const };
    // Lines that leave the same side for different rows turn at different points, longest first.
    const siblings = ports.get(from.id + (right ? "R" : "L"))!.filter(p => Math.sign(p.at - from.row) === Math.sign(to.row - from.row) && Math.abs(p.at - from.row) > Math.abs(to.row - from.row)).length;
    const trunk = x1 + dir * (14 + (from.row % 3) * 7 + siblings * 9), r = Math.min(7, Math.abs(y2 - y1) / 2), v = y2 > y1 ? 1 : -1;
    return {
      edge, d: `M${x1} ${y1}H${trunk - dir * r}Q${trunk} ${y1} ${trunk} ${y1 + v * r}V${y2 - v * r}Q${trunk} ${y2} ${trunk + dir * r} ${y2}H${x2}`,
      lx: (trunk + x2) / 2 + dir * 1, ly: y2 - 6, anchor: "middle" as const,
    };
  });
  const used = (Object.keys(kinds) as NodeKind[]).filter(kind => a.nodes.some(node => node.kind === kind));
  const description = a.edges.map(edge => `${find(edge.from).title} to ${find(edge.to).title}${edge.label ? ": " + edge.label : ""}`).join(". ") + ".";

  return <figure className="architecture-diagram">
    <div className="architecture-canvas" role="region" aria-label={"Architecture diagram for " + title} tabIndex={0}>
      <svg viewBox={`0 0 ${WIDTH} ${height}`} role="img" aria-labelledby={`${id}-title ${id}-desc`}>
        <title id={`${id}-title`}>{title + " architecture"}</title>
        <desc id={`${id}-desc`}>{description}</desc>
        <defs>
          <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0.8L9.5 5L0 9.2Z" className="architecture-arrow" />
          </marker>
        </defs>
        {a.columns.map((column, index) => <text key={column} x={1 + index * step} y={22} className="architecture-column">{column}</text>)}
        {drawn.map(({ edge, d }) => <path key={edge.from + edge.to} d={d} className={edge.planned ? "architecture-edge is-planned" : "architecture-edge"}
          markerEnd={`url(#${id}-arrow)`} markerStart={edge.both ? `url(#${id}-arrow)` : undefined} />)}
        {a.nodes.map(node => <g key={node.id} transform={`translate(${x(node)} ${y(node)})`} className={"architecture-node kind-" + node.kind}>
          <rect width={NODE.w} height={NODE.h} rx={10} className="architecture-box" />
          <rect x={0} y={16} width={4} height={NODE.h - 32} rx={2} className="architecture-kind" />
          <text x={17} y={28} className="architecture-title">{node.title}</text>
          {lines(node.detail).map((line, index) => <text key={line} x={17} y={49 + index * 17} className="architecture-detail">{line}</text>)}
        </g>)}
        {gap > 60 && drawn.map(({ edge, lx, ly, anchor }) => edge.label &&
          <text key={edge.from + edge.to} x={lx} y={ly} textAnchor={anchor} className="architecture-label">{edge.label}</text>)}
      </svg>
    </div>
    <figcaption>
      <p>{a.summary}</p>
      <ul aria-label="Diagram key">{used.map(kind => <li key={kind} className={"kind-" + kind}><i aria-hidden="true" />{kinds[kind]}</li>)}</ul>
    </figcaption>
  </figure>;
}
