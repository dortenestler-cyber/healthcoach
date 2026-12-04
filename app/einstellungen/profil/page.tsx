import type { Metadata } from "next";
import ProfilView from "@/components/settings/ProfilView";

export const metadata: Metadata = { title: "Profil · Health Coach" };

export default function Page() {
  return <ProfilView />;
}
