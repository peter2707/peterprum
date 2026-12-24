import type { Metadata } from "next";
import EarthExplorer from "@/components/earth/earth-explorer";

export const metadata: Metadata = {
  title: "Earth Live | Peter Prum",
  description: "Explore a detailed 3D Earth, live aircraft and satellite orbits.",
};

export default function EarthPage() {
  const ionToken = process.env.CESIUM_ION_TOKEN ?? process.env.NEXT_PUBLIC_CESIUM_ION_TOKEN ?? "";
  return <EarthExplorer ionToken={ionToken} />;
}
