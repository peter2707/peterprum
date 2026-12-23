import { LoadingScreen } from "@/components/loading-screen";
import { connection } from "next/server";
import { Suspense } from "react";
import { AboutExperience } from "@/components/public/about-experience";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata() {
  await connection();
  return pageMetadata("About | Peter Prum", "Explore Peter Prum's portfolio, projects and professional journey.", "/about");
}
export default function Page() {
  return <Suspense fallback={<LoadingScreen />}><AboutExperience /></Suspense>;
}
