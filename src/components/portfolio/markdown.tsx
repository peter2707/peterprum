import Image from "next/image";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";

export function Markdown({ body }: { body: string }) {
  return <div className="markdown-body"><ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[rehypeHighlight]}
    components={{ img: ({ src, alt }) => {
      if (typeof src === "string" && /^\/(media|uploads|documents)\/[a-zA-Z0-9_./-]+$/.test(src) && !src.includes(".."))
        return <Image src={src} alt={alt || ""} width={800} height={450} unoptimized />;
      if (typeof src === "string" && /^https?:\/\//i.test(src))
        return <a href={src} rel="noreferrer">{alt || "External image"}</a>;
      return <span>{alt || "Image unavailable"}</span>;
    } }}>{body}</ReactMarkdown></div>;
}

export function readingMinutes(body: string) {
  return Math.max(1, Math.ceil(body.trim().split(/\s+/).filter(Boolean).length / 200));
}