import { LoadingScreen } from "@/components/loading-screen";
import { connection } from "next/server";
import { Suspense } from "react";
import { PublicSectionPage, sectionInfo } from "@/components/public/sections";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  await connection();
  return pageMetadata(sectionInfo.contact[0] + " | Peter Prum", sectionInfo.contact[1], "/contact");
}
export default function Page() {
  return <Suspense fallback={<LoadingScreen />}><PublicSectionPage section="contact" /></Suspense>;
}