"use client";
import * as React from "react";
import uPlot from "uplot";
import "uplot/dist/uPlot.min.css";
import type { ChartModel, Overlay } from "@/lib/chart-model";
import { yAt } from "@/lib/chart-model";
import { token, useTheme } from "@/lib/use-theme";
import { cn } from "@/lib/utils";

const CHANNEL_TOKENS = ["signal-1", "signal-2", "signal-3", "signal-4", "signal-5", "signal-6"];

function overlayPlugin(model: ChartModel, channel: number, overlays: Overlay[]): uPlot.Plugin {
  return {
    hooks: {
      draw: [
        (u) => {
          const ctx = u.ctx;
          const dpr = devicePixelRatio || 1;
          const { left, top, width, height } = u.bbox;
          for (const o of overlays) {
            const color = token(o.color);
            ctx.save();
            if (o.kind === "band") {
              ctx.fillStyle = color;
              ctx.globalAlpha = 0.16;
              for (const [a, b] of o.bands ?? []) {
                const x0 = Math.max(u.valToPos(a, "x", true), left);
                const x1 = Math.min(u.valToPos(b, "x", true), left + width);
                if (x1 > x0) ctx.fillRect(x0, top, x1 - x0, height);
              }
            } else {
              ctx.fillStyle = color;
              const s = 4.5 * dpr;
              for (const t of o.at ?? []) {
                const x = u.valToPos(t, "x", true);
                if (x < left || x > left + width) continue;
                const yv = yAt(model, channel, t);
                const y = yv === null ? top + 8 * dpr : Math.max(u.valToPos(yv, "y", true) - 7 * dpr, top + s);
                // downward-pointing triangle: a shape (not only a colour) so it is readable without colour vision
                ctx.beginPath();
                ctx.moveTo(x - s, y - s);
                ctx.lineTo(x + s, y - s);
                ctx.lineTo(x, y + s);
                ctx.closePath();
                ctx.fill();
              }
            }
            ctx.restore();
          }
        },
      ],
    },
  };
}

function Plot({ model, channel, height, overlays, showXAxis, syncKey, compact }: {
  model: ChartModel; channel: number; height: number; overlays: Overlay[]; showXAxis: boolean; syncKey: string; compact: boolean;
}) {
  const host = React.useRef<HTMLDivElement>(null);
  const theme = useTheme();

  React.useEffect(() => {
    const el = host.current;
    if (!el) return;
    const text = token("muted");
    const grid = token("grid");
    // A clinical 12-lead is one colour; a short stack (accelerometer x/y/z) gets distinct colours.
    const stroke = model.kind === "bars" ? token("signal-1") : token(model.channels.length === 1 || model.layout === "grid" ? "trace" : CHANNEL_TOKENS[channel % CHANNEL_TOKENS.length]);
    const axis = { stroke: text, grid: { stroke: grid, width: 1 }, ticks: { stroke: grid, width: 1 }, font: "11px Inter Variable, system-ui, sans-serif" };
    const opts: uPlot.Options = {
      width: el.clientWidth || 600,
      height,
      padding: [compact ? 6 : 10, compact ? 6 : 10, 0, 0],
      legend: { show: false },
      cursor: { sync: { key: syncKey }, drag: { x: true, y: false, setScale: true } },
      scales: { x: { time: false } },
      axes: [
        { ...axis, show: showXAxis, size: 30, label: showXAxis && !compact ? model.xLabel : undefined, labelSize: 18, labelFont: "11px Inter Variable, system-ui, sans-serif" },
        { ...axis, size: compact ? 40 : 56, label: compact ? undefined : model.yLabel, labelSize: 18, labelFont: "11px Inter Variable, system-ui, sans-serif" },
      ],
      series: [
        {},
        model.kind === "bars"
          ? { stroke, fill: stroke, paths: uPlot.paths.bars?.({ size: [0.6, 100] }), points: { show: false } }
          : { stroke, width: model.channels.length === 1 ? 1.6 : 1.3, points: { show: false }, spanGaps: false },
      ],
      plugins: [overlayPlugin(model, channel, overlays)],
    };
    const u = new uPlot(opts, [model.x, model.channels[channel].y as number[]], el);
    const ro = new ResizeObserver(() => u.setSize({ width: el.clientWidth, height }));
    ro.observe(el);
    return () => { ro.disconnect(); u.destroy(); };
  }, [model, channel, height, overlays, showXAxis, syncKey, compact, theme]);

  return <div ref={host} className="w-full" />;
}

/** Waveform / time-series / bar chart for any ChartModel. Multi-channel models are stacked or tiled with a synced cursor. */
export function SignalChart({ model, visibleOverlays, ariaLabel, className }: {
  model: ChartModel;
  visibleOverlays?: string[];
  ariaLabel: string;
  className?: string;
}) {
  const overlays = React.useMemo(() => model.overlays.filter((o) => !visibleOverlays || visibleOverlays.includes(o.id)), [model, visibleOverlays]);
  const syncKey = React.useId();
  const n = model.channels.length;
  const grid = model.layout === "grid";
  const single = n === 1;

  return (
    <div role="img" aria-label={ariaLabel} className={cn("monitor-grid rounded-md border border-border bg-surface p-2", className)}>
      <div className={cn(grid ? "grid grid-cols-1 gap-x-2 sm:grid-cols-2 lg:grid-cols-3" : "flex flex-col")}>
        {model.channels.map((c, i) => (
          <div key={c.id} className="relative">
            {!single ? <span className="pointer-events-none absolute left-12 top-1 z-10 rounded bg-surface/80 px-1.5 text-xs font-semibold text-muted">{c.label}</span> : null}
            <Plot
              model={model}
              channel={i}
              height={single ? 360 : grid ? 120 : 130}
              overlays={overlays}
              showXAxis={single || grid ? true : i === n - 1}
              syncKey={syncKey}
              compact={!single}
            />
          </div>
        ))}
      </div>
      {!single ? <p className="mt-1 px-2 text-xs text-muted">{model.xLabel}</p> : null}
    </div>
  );
}
