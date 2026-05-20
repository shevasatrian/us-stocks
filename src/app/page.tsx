import { MarketOverview } from "@/components/MarketOverview";
import { MarketClock } from "@/components/MarketClock";
import { TopPicks } from "@/components/TopPicks";
import { TopMovers } from "@/components/TopMovers";
import { OpenPositionsTile } from "@/components/OpenPositionsTile";

export default function HomePage() {
  return (
    <div className="space-y-6">
      <MarketClock variant="card" />

      <OpenPositionsTile />

      <section>
        <h1 className="text-lg font-semibold mb-3">Market Overview</h1>
        <MarketOverview />
      </section>

      <section className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-1">
          <TopPicks style="day" limit={5} />
        </div>
        <div className="lg:col-span-1">
          <TopPicks style="swing" limit={5} />
        </div>
        <div className="lg:col-span-1">
          <TopMovers />
        </div>
      </section>
    </div>
  );
}
