"use client";

import { FileText, FolderGit2 } from "lucide-react";
import { track } from "@/lib/analytics/client";

export function ProfileActions({ resume, github, className }: { resume: string; github: string; className: string }) {
  return <>
    {resume && <a className={className} href={resume} onClick={() => track("RESUME_DOWNLOAD")} target="_blank" rel="noreferrer"><FileText size={16} aria-hidden="true" /> Resume</a>}
    <a className={className} href={github} onClick={() => track("SOCIAL_CLICK")} target="_blank" rel="noreferrer"><FolderGit2 size={16} aria-hidden="true" /> GitHub</a>
  </>;
}
