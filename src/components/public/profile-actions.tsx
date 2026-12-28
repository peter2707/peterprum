"use client";

import { FileText } from "lucide-react";
import { track } from "@/lib/analytics/client";
import { GitHubIcon } from "./github-icon";

export function ProfileActions({ resume, github, className }: { resume: string; github: string; className: string }) {
  return <>
    {resume && <a className={className} href={resume} onClick={() => track("RESUME_DOWNLOAD")} target="_blank" rel="noreferrer"><FileText size={16} aria-hidden="true" /> Resume</a>}
    <a className={className} href={github} onClick={() => track("SOCIAL_CLICK")} target="_blank" rel="noreferrer"><GitHubIcon /> GitHub</a>
  </>;
}
