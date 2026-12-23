import { Suspense } from "react";
import season4Data from "@/data/npl_season4_data.json";
import { MatchCenterView } from "@/components/MatchCenterView";

export function generateStaticParams() {
  return season4Data.matches.map((m) => ({
    matchNumber: String(m.matchNumber),
  }));
}

async function MatchCenterLoader({
  params,
}: {
  params: Promise<{ matchNumber: string }>;
}) {
  const { matchNumber } = await params;
  return <MatchCenterView matchNumber={Number(matchNumber)} />;
}

export default function MatchCenterPage({
  params,
}: {
  params: Promise<{ matchNumber: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="glass-card rounded-2xl p-8 text-center text-xs text-[#FAF7F0]/65">
          Loading Match Center…
        </div>
      }
    >
      <MatchCenterLoader params={params} />
    </Suspense>
  );
}
