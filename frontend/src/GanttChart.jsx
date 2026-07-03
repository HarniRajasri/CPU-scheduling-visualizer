import React, { useMemo } from "react";

/*
  Props:
    - chartData: array of { process: "P1", start: number, end: number }
      (your backend returns result.ganttChart in exactly this format)

  What this component does:
    - groups segments by process
    - computes global min/max time and uses percent-based position to draw bars
    - draws ticks with padding so "Time" label doesn't overlap numbers
*/

const COLORS = [
  ["#00c6ff", "#0072ff"],
  ["#ff758c", "#ff7eb3"],
  ["#7CFC00", "#00B386"],
  ["#ffd07a", "#ff8a00"],
  ["#b98cff", "#f7a1ff"],
  ["#7fe0c6", "#08a0a0"],
];

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export default function GanttChart({ chartData }) {
  // accept prop names 'chartData' or 'data' for convenience
  const data = chartData || [];

  if (!data || !data.length) {
    return (
      <div style={{ textAlign: "center", marginTop: 18, color: "#00ffd5" }}>
        No chart data available
      </div>
    );
  }

  // group segments by process preserving order
  const segmentsByProcess = useMemo(() => {
    const map = new Map();
    data.forEach((seg) => {
      // normalize numbers
      const start = Number(seg.start);
      const end = Number(seg.end);
      if (!map.has(seg.process)) map.set(seg.process, []);
      map.get(seg.process).push({ start, end });
    });
    // sort segments of each process by start time (helps visual continuity)
    for (const [k, arr] of map.entries()) {
      arr.sort((a, b) => a.start - b.start);
    }
    return Array.from(map.entries()); // [ [process, [{start,end},...]], ...]
  }, [data]);

  // compute overall timeline range (add small padding)
  const minTime = Math.min(...data.map((d) => Number(d.start)));
  const maxTime = Math.max(...data.map((d) => Number(d.end)));
  const padding = Math.max(1, Math.floor((maxTime - minTime) * 0.05)); // 5% pad
  const t0 = Math.max(0, minTime - padding);
  const t1 = maxTime + padding;
  const range = Math.max(1, t1 - t0);

  // helper: convert time -> percent (0..100)
  const toPct = (time) => ((time - t0) / range) * 100;

  // layout sizes
  const rowHeight = 48;
  const chartHeight = segmentsByProcess.length * rowHeight + 60; // extra for x-axis

  // ticks: choose integer ticks - around 6 ticks
  const guessTickCount = 6;
  const step = Math.max(1, Math.ceil(range / guessTickCount));
  const ticks = [];
  for (let s = Math.ceil(t0 / step) * step; s <= t1; s += step) ticks.push(s);

  return (
    <div style={{ width: "95%", margin: "26px auto" }}>
      {/* single heading — App should not render another "Gantt Chart" heading */}
      <div style={{ textAlign: "center", marginBottom: 12 }}>
        <h2 style={{ margin: 0, color: "#00ffd5" }}>Gantt Chart</h2>
      </div>

      <div
        style={{
          background: "#0f1724",
          borderRadius: 14,
          padding: 18,
          boxShadow: "0 8px 20px rgba(0,0,0,0.4)",
        }}
      >
        {/* Legend */}
        <div
          style={{
            display: "flex",
            justifyContent: "center",
            gap: 18,
            flexWrap: "wrap",
            marginBottom: 14,
          }}
        >
          {segmentsByProcess.map(([proc], i) => {
            const col = COLORS[i % COLORS.length];
            return (
              <div
                key={proc}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  color: "#dbeafe",
                  fontWeight: 500,
                }}
              >
                <div
                  style={{
                    width: 16,
                    height: 12,
                    borderRadius: 4,
                    background: `linear-gradient(90deg, ${col[0]}, ${col[1]})`,
                    boxShadow: "0 1px 6px rgba(0,0,0,0.4)",
                    border: "1px solid rgba(255,255,255,0.06)",
                  }}
                />
                <div>{proc}</div>
              </div>
            );
          })}
        </div>

        {/* chart area */}
        <div style={{ position: "relative", paddingLeft: 110, minHeight: chartHeight }}>
          {/* y labels and rows */}
          <div style={{ position: "absolute", left: 16, top: 8 }}>
            {segmentsByProcess.map(([proc], idx) => (
              <div
                key={proc}
                style={{
                  height: rowHeight,
                  display: "flex",
                  alignItems: "center",
                  color: "#bcd3df",
                  fontWeight: 600,
                }}
              >
                {proc}
              </div>
            ))}
          </div>

          {/* time grid and bars container */}
          <div
            style={{
              marginLeft: 0,
              padding: "8px 12px",
              borderRadius: 8,
              background: "#0b1722",
              minHeight: chartHeight - 8,
              position: "relative",
              overflowX: "auto",
            }}
          >
            {/* vertical grid lines and ticks (top overlay) */}
            <div style={{ position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }}>
              {ticks.map((t, i) => {
                const left = `${toPct(t)}%`;
                return (
                  <div key={t} style={{ position: "absolute", left, top: 0, bottom: 0 }}>
                    <div
                      style={{
                        width: 1,
                        height: "100%",
                        background: "rgba(255,255,255,0.06)",
                        transform: "translateX(-0.5px)",
                        borderLeft: "1px dashed rgba(255,255,255,0.04)",
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* process rows and their segments */}
            <div style={{ position: "relative" }}>
              {segmentsByProcess.map(([proc, segs], rowIdx) => {
                return (
                  <div
                    key={proc}
                    style={{
                      height: rowHeight,
                      display: "flex",
                      alignItems: "center",
                      position: "relative",
                    }}
                  >
                    {segs.map((seg, si) => {
                      const segStartPct = clamp(toPct(seg.start), 0, 100);
                      const segEndPct = clamp(toPct(seg.end), 0, 100);
                      const widthPct = Math.max(0.5, segEndPct - segStartPct); // minimal visible width
                      const col = COLORS[rowIdx % COLORS.length];
                      return (
                        <div
                          key={`${proc}-${si}`}
                          title={`${proc} (${seg.start} - ${seg.end})`}
                          style={{
                            position: "absolute",
                            left: `${segStartPct}%`,
                            width: `${widthPct}%`,
                            height: rowHeight * 0.64,
                            top: rowHeight * 0.18,
                            borderRadius: 8,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            color: "#021017",
                            fontWeight: 700,
                            fontSize: 13,
                            background: `linear-gradient(90deg, ${col[0]}, ${col[1]})`,
                            boxShadow: "0 6px 18px rgba(2,6,23,0.6)",
                            border: "1px solid rgba(255,255,255,0.06)",
                          }}
                        >
                          <span style={{ color: "#001a22" }}>{`${proc} (${seg.start}-${seg.end})`}</span>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>

            {/* x-axis labels bottom */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: -36,
                height: 36,
                display: "flex",
                alignItems: "center",
                justifyContent: "flex-start",
                pointerEvents: "none",
              }}
            >
              <div style={{ position: "relative", width: "100%" }}>
                {ticks.map((t) => {
                  const left = `${toPct(t)}%`;
                  return (
                    <div
                      key={`tick-${t}`}
                      style={{
                        position: "absolute",
                        left,
                        transform: "translateX(-50%)",
                        color: "#9fb6c7",
                        fontSize: 13,
                      }}
                    >
                      {t}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* x-axis label centered below ticks */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: -68,
                textAlign: "center",
                color: "#9feee3",
                fontWeight: 700,
              }}
            >
              Time
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
