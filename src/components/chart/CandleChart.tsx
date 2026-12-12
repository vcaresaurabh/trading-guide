"use client";

import type { CanvasRenderingTarget2D } from "fancy-canvas";
import {
  CandlestickSeries,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  createSeriesMarkers,
  type IChartApi,
  type IPriceLine,
  type ISeriesApi,
  type ISeriesMarkersPluginApi,
  type ISeriesPrimitive,
  type SeriesAttachedParameter,
  type SeriesMarker,
  type Time,
  type UTCTimestamp,
} from "lightweight-charts";
import { useEffect, useRef } from "react";
import type { Analysis, ChartNote, Level } from "@/lib/engine/analysis";
import type { Candle } from "@/lib/market/types";

export interface ChartLayers {
  structure: boolean;
  levels: boolean;
  gaps: boolean;
  ema: boolean;
  vwap: boolean;
  volume: boolean;
}

interface Zone {
  from: Time;
  top: number;
  bottom: number;
  label: string;
  fill: string;
  stroke: string;
  text: string;
}

/** Draws shaded price bands (open gaps) behind the candles, from a start time to the right edge. */
class ZonesPrimitive implements ISeriesPrimitive<Time> {
  private zones: Zone[] = [];
  private params: SeriesAttachedParameter<Time> | null = null;
  private readonly views = [
    {
      zOrder: () => "bottom" as const,
      renderer: () => ({ draw: (target: CanvasRenderingTarget2D) => this.draw(target) }),
    },
  ];

  attached(params: SeriesAttachedParameter<Time>): void {
    this.params = params;
  }
  detached(): void {
    this.params = null;
  }
  paneViews() {
    return this.views;
  }
  setZones(zones: Zone[]): void {
    this.zones = zones;
    this.params?.requestUpdate();
  }

  private draw(target: CanvasRenderingTarget2D): void {
    const p = this.params;
    if (!p || this.zones.length === 0) return;
    target.useMediaCoordinateSpace(({ context: ctx, mediaSize }) => {
      for (const z of this.zones) {
        const x1 = p.chart.timeScale().timeToCoordinate(z.from);
        const y1 = p.series.priceToCoordinate(z.top);
        const y2 = p.series.priceToCoordinate(z.bottom);
        if (x1 === null || y1 === null || y2 === null) continue;
        const left = Math.max(0, x1);
        const width = mediaSize.width - left;
        const height = Math.max(2, y2 - y1);
        if (width <= 0) continue;
        ctx.fillStyle = z.fill;
        ctx.fillRect(left, y1, width, height);
        ctx.strokeStyle = z.stroke;
        ctx.setLineDash([3, 3]);
        ctx.lineWidth = 1;
        ctx.strokeRect(left + 0.5, y1 + 0.5, width, height);
        ctx.setLineDash([]);
        if (height >= 12) {
          ctx.fillStyle = z.text;
          ctx.font = "600 12px 'Inter Variable', system-ui, sans-serif";
          ctx.textBaseline = "middle";
          ctx.textAlign = "right";
          ctx.fillText(z.label, mediaSize.width - 8, y1 + height / 2);
          ctx.textAlign = "left";
        }
      }
    });
  }
}

interface Handles {
  chart: IChartApi;
  candles: ISeriesApi<"Candlestick">;
  ema: ISeriesApi<"Line">;
  vwap: ISeriesApi<"Line">;
  volume: ISeriesApi<"Histogram">;
  markers: ISeriesMarkersPluginApi<Time>;
  zones: ZonesPrimitive;
  priceLines: IPriceLine[];
  loaded: { key: string; first: number; last: number; len: number } | null;
}

const UP = "#1FA97A";
const DOWN = "#B3263E";

/** Chart times are shifted so the axis shows the viewer's local time (IST for India). */
function toTime(ms: number, offsetMs: number): UTCTimestamp {
  return Math.floor((ms + offsetMs) / 1000) as UTCTimestamp;
}

export function CandleChart({
  chartKey,
  candles,
  analysis,
  levels,
  notes,
  layers,
  priceDecimals,
}: {
  chartKey: string;
  candles: Candle[];
  analysis: Analysis | null;
  levels: Level[];
  notes: ChartNote[];
  layers: ChartLayers;
  priceDecimals: number;
}) {
  const host = useRef<HTMLDivElement>(null);
  const handles = useRef<Handles | null>(null);
  const offset = useRef(0);

  useEffect(() => {
    if (!host.current) return;
    offset.current = -new Date().getTimezoneOffset() * 60_000;
    const chart = createChart(host.current, {
      autoSize: true,
      layout: { background: { color: "#FDFCFF" }, textColor: "#6A6683", fontFamily: "'Inter Variable', system-ui, sans-serif", fontSize: 12, attributionLogo: true },
      grid: { vertLines: { color: "#F3F1FB" }, horzLines: { color: "#EEECF6" } },
      rightPriceScale: { borderColor: "#E7E4F2" },
      timeScale: { borderColor: "#E7E4F2", timeVisible: true, secondsVisible: false, rightOffset: 6 },
      crosshair: { vertLine: { color: "#9C8AF0", labelBackgroundColor: "#5B3FD9" }, horzLine: { color: "#9C8AF0", labelBackgroundColor: "#5B3FD9" } },
    });
    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: UP,
      downColor: DOWN,
      wickUpColor: UP,
      wickDownColor: DOWN,
      borderVisible: false,
      priceLineColor: "#5B3FD9",
    });
    const volume = chart.addSeries(HistogramSeries, { priceScaleId: "volume", priceFormat: { type: "volume" }, lastValueVisible: false, priceLineVisible: false });
    chart.priceScale("volume").applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } });
    chart.priceScale("right").applyOptions({ scaleMargins: { top: 0.08, bottom: 0.22 } });
    const emaSeries = chart.addSeries(LineSeries, { color: "#5B3FD9", lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    const vwapSeries = chart.addSeries(LineSeries, { color: "#C77700", lineWidth: 2, lineStyle: LineStyle.Dashed, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
    const zones = new ZonesPrimitive();
    candleSeries.attachPrimitive(zones);
    handles.current = { chart, candles: candleSeries, ema: emaSeries, vwap: vwapSeries, volume, markers: createSeriesMarkers(candleSeries, []), zones, priceLines: [], loaded: null };
    return () => {
      handles.current = null;
      chart.remove();
    };
  }, []);

  // Candles and volume: redraw fully when the chart changes, otherwise only touch the newest candle.
  useEffect(() => {
    const h = handles.current;
    if (!h || candles.length === 0) return;
    const off = offset.current;
    const bar = (c: Candle) => ({ time: toTime(c.t, off), open: c.o, high: c.h, low: c.l, close: c.c });
    const vol = (c: Candle) => ({ time: toTime(c.t, off), value: c.v, color: c.c >= c.o ? "rgba(31,169,122,.4)" : "rgba(179,38,62,.38)" });
    const first = candles[0].t;
    const last = candles[candles.length - 1];
    const prev = h.loaded;
    const sameSeries = prev && prev.key === chartKey && prev.first === first && candles.length >= prev.len && candles.length - prev.len <= 1;
    if (sameSeries && prev) {
      if (candles.length > prev.len && candles.length >= 2) {
        const before = candles[candles.length - 2];
        h.candles.update(bar(before));
        h.volume.update(vol(before));
      }
      h.candles.update(bar(last));
      h.volume.update(vol(last));
    } else {
      h.candles.setData(candles.map(bar));
      h.volume.setData(candles.map(vol));
      if (!prev || prev.key !== chartKey) {
        h.chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, candles.length - 110), to: candles.length + 6 });
      }
    }
    h.candles.applyOptions({ priceFormat: { type: "price", precision: priceDecimals, minMove: 1 / 10 ** priceDecimals } });
    h.loaded = { key: chartKey, first, last: last.t, len: candles.length };
  }, [candles, chartKey, priceDecimals]);

  // Lines, markers, levels and zones from the analysis.
  useEffect(() => {
    const h = handles.current;
    if (!h) return;
    const off = offset.current;
    h.volume.applyOptions({ visible: layers.volume });

    if (!analysis) {
      h.ema.setData([]);
      h.vwap.setData([]);
      h.markers.setMarkers([]);
      h.zones.setZones([]);
      return;
    }
    const cs = analysis.candles;
    h.ema.setData(layers.ema ? cs.flatMap((c, i) => (analysis.ema20[i] === null ? [] : [{ time: toTime(c.t, off), value: analysis.ema20[i] as number }])) : []);
    h.vwap.setData(layers.vwap ? cs.map((c, i) => ({ time: toTime(c.t, off), value: analysis.vwap[i] })) : []);

    const byKey = new Map<string, SeriesMarker<Time>>();
    if (layers.structure) {
      for (const s of analysis.swings) {
        if (s.label === "H" || s.label === "L") continue;
        const position = s.kind === "high" ? "aboveBar" : "belowBar";
        byKey.set(`${s.t}|${position}`, {
          time: toTime(s.t, off),
          position,
          shape: "circle",
          size: 0.6,
          color: s.label === "HH" || s.label === "HL" ? "#0B7A53" : "#B3263E",
          text: s.label,
        });
      }
    }
    for (const n of notes) {
      if (n.t === undefined || !n.position) continue;
      const key = `${n.t}|${n.position}`;
      const existing = byKey.get(key);
      byKey.set(key, {
        time: toTime(n.t, off),
        position: n.position,
        shape: "square",
        size: 1,
        color: "#1B1830",
        text: existing?.text ? `${n.n} · ${existing.text}` : String(n.n),
      });
    }
    h.markers.setMarkers([...byKey.values()].sort((a, b) => (a.time as number) - (b.time as number)));

    for (const line of h.priceLines) h.candles.removePriceLine(line);
    h.priceLines = [];
    if (layers.levels) {
      // Lines closer together than 0.1% would overlap on the axis, so only the first of each cluster is drawn.
      const drawn: number[] = [];
      for (const l of levels) {
        if (l.id === "vwap") continue; // drawn as a line already
        if (drawn.some((p) => Math.abs(p - l.price) / l.price < 0.001)) continue;
        drawn.push(l.price);
        h.priceLines.push(
          h.candles.createPriceLine({
            price: l.price,
            color: l.kind === "ceiling" ? "#B3263E" : "#0B7A53",
            lineWidth: 1,
            lineStyle: LineStyle.Dashed,
            axisLabelVisible: true,
            title: "",
          }),
        );
      }
    }

    const len = cs.length;
    h.zones.setZones(
      layers.gaps
        ? analysis.gaps
            .filter((g) => g.filledIndex === null && len - g.index <= 120)
            .slice(-2)
            .map((g) => ({
              from: toTime(cs[Math.max(0, g.index - 1)].t, off),
              top: g.top,
              bottom: g.bottom,
              label: "Gap (FVG)",
              fill: "rgba(217,208,255,.55)",
              stroke: "#9C8AF0",
              text: "#4329B8",
            }))
        : [],
    );
  }, [analysis, levels, notes, layers]);

  return <div ref={host} className="h-[460px] w-full overflow-hidden rounded-xl border border-line-soft" role="img" aria-label="Live candlestick chart with teaching marks" />;
}
