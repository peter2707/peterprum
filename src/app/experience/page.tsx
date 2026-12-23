import { LoadingScreen } from "@/components/loading-screen";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicSectionPage, sectionInfo } from "@/components/public/sections";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  await connection();
  return pageMetadata(sectionInfo.experience[0] + " | Peter Prum", sectionInfo.experience[1], "/experience");
}
export default function Page() {
  return <Suspense fallback={<LoadingScreen />}><PublicSectionPage section="experience" /></Suspense>;
}