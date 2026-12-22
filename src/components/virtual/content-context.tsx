"use client";

import { createContext, useContext, useMemo } from "react";
import { type PublicContent } from "@/content/public";
import { createFilesystem, type VirtualFilesystem } from "./filesystem";

const ContentContext = createContext<{ content: PublicContent; filesystem: VirtualFilesystem } | null>(null);

export function PublicContentProvider({ content, children }: { content: PublicContent; children: React.ReactNode }) {
  const value = useMemo(() => {
    let filesystem: VirtualFilesystem | undefined;
    return { content, get filesystem() { return filesystem ??= createFilesystem(content); } };
  }, [content]);
  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function usePublicContent() {
  const value = useContext(ContentContext);
  if (!value) throw new Error("PublicContentProvider is required.");
  return value;
}