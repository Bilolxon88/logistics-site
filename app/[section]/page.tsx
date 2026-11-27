import { notFound } from "next/navigation";
import Page from "../page";
export default async function Section({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  if (!["panel", "yuklar", "avtopark", "xarita", "tahlil"].includes(section))
    notFound();
  return <Page />;
}
