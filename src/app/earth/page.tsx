import type { Metadata } from "next";
import EarthExplorer from "@/components/earth/earth-explorer";

export const metadata: Metadata = {
  title: "Earth Live | Peter Prum",
  description: "Explore a detailed 3D Earth, live aircraft and satellite orbits.",
};

export default function EarthPage() {
  return <EarthExplorer />;
}
