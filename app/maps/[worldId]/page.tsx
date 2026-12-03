import { MapsPanel } from "@/components/MapsPanel";

export default async function MapsRoute({
  params,
}: {
  params: Promise<{ worldId: string }>;
}) {
  const { worldId } = await params;
  return <MapsPanel worldId={worldId} />;
}
