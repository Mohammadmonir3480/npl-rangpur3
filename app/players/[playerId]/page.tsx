import { Suspense } from "react";
import season4Data from "@/data/npl_season4_data.json";
import { PlayerProfileView } from "@/components/PlayerProfileView";

export function generateStaticParams() {
  return (season4Data.players ?? []).map((p) => ({ playerId: p.playerId }));
}

async function PlayerProfileLoader({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  const { playerId } = await params;
  return <PlayerProfileView playerId={playerId} />;
}

export default function PlayerProfilePage({
  params,
}: {
  params: Promise<{ playerId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-[#FAF7F0]/65">
          Loading player career profile…
        </div>
      }
    >
      <PlayerProfileLoader params={params} />
    </Suspense>
  );
}
