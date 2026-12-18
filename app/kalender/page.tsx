import { redirect } from "next/navigation";

// Der Kalender gehört zu Heute. Alte Adressen /kalender?von=…&tag=… leiten dorthin.
export default async function KalenderPage({ searchParams }: { searchParams: Promise<{ von?: string; tag?: string }> }) {
  const { von, tag } = await searchParams;
  const q = new URLSearchParams({ kalender: "1" });
  if (von) q.set("von", von);
  if (tag) q.set("tag", tag);
  redirect("/?" + q.toString());
}
