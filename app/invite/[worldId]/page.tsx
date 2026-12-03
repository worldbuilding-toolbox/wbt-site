import { InvitePanel } from "@/components/InvitePanel";

export default async function InviteRoute({
  params,
}: {
  params: Promise<{ worldId: string }>;
}) {
  const { worldId } = await params;
  return <InvitePanel worldId={worldId} />;
}
