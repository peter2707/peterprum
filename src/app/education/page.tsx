import { LoadingScreen } from "@/components/loading-screen";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicSectionPage, sectionInfo } from "@/components/public/sections";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  await connection();
  return pageMetadata(sectionInfo.education[0] + " | Peter Prum", sectionInfo.education[1], "/education");
}
export default function Page() {
  return <Suspense fallback={<LoadingScreen />}><PublicSectionPage section="education" /></Suspense>;
}