import { redirect } from "next/navigation";

export default async function LegacySharePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  redirect(`/s/${token}`);
}
