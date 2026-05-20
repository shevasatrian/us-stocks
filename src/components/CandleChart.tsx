"use client";

import { useEffect, useRef } from "react";
import type { Candle } from "@/lib/types";
import type { UTCTimestamp } from "lightweight-charts";

export function CandleChart({
  candles,
  sma20,
  sma50,
  sma200,
  height = 360,
}: {
  candles: Candle[];
  sma20?: (number | null)[];
  sma50?: (number | null)[];
  sma200?: (number | null)[];
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    let cleanup: (() => void) | undefined;
    let cancelled = false;

    (async () => {
      const lwc = await import("lightweight-charts");
      if (cancelled || !containerRef.current) return;

      const chart = lwc.createChart(containerRef.current, {
        height,
        layout: {
          background: { type: lwc.ColorType.Solid, color: "transparent" },
          textColor: "#94949e",
        },
        grid: {
          vertLines: { color: "#2a2a3266" },
          horzLines: { color: "#2a2a3266" },
        },
        rightPriceScale: { borderColor: "#2a2a32" },
        timeScale: { borderColor: "#2a2a32", timeVisible: true, secondsVisible: false },
        autoSize: true,
      });

      const toTime = (ms: number) => Math.floor(ms / 1000) as UTCTimestamp;

      const candleSeries = chart.addSeries(lwc.CandlestickSeries, {
        upColor: "#22c55e",
        downColor: "#ef4444",
        borderUpColor: "#22c55e",
        borderDownColor: "#ef4444",
        wickUpColor: "#22c55e",
        wickDownColor: "#ef4444",
      });

      candleSeries.setData(
        candles.map((c) => ({
          time: toTime(c.time),
          open: c.open,
          high: c.high,
          low: c.low,
          close: c.close,
        })),
      );

      const addLine = (data: (number | null)[] | undefined, color: string) => {
        if (!data) return;
        const series = chart.addSeries(lwc.LineSeries, {
          color,
          lineWidth: 1,
          priceLineVisible: false,
          lastValueVisible: false,
        });
        const points = data
          .map((v, i) =>
            v == null || !candles[i] ? null : { time: toTime(candles[i].time), value: v },
          )
          .filter((p): p is { time: UTCTimestamp; value: number } => p !== null);
        series.setData(points);
      };
      addLine(sma20, "#7c9cf5");
      addLine(sma50, "#a3b9ff");
      addLine(sma200, "#f9d57e");

      chart.timeScale().fitContent();

      cleanup = () => {
        chart.remove();
      };
    })();

    return () => {
      cancelled = true;
      cleanup?.();
    };
  }, [candles, sma20, sma50, sma200, height]);

  return <div ref={containerRef} style={{ width: "100%", height }} />;
}
