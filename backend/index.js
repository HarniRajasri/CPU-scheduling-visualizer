// index.js
console.log("== STARTING SCHEDULER SERVER - index.js loaded ==");

const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

// ----------------- Utility -----------------
const calculateMetrics = (processes, timeline) => {
  const metrics = {};
  processes.forEach((p) => {
    const completionTime = timeline
      .filter((t) => t[0] === p.id)
      .map((t) => t[2])
      .pop();
    const TAT = completionTime - p.arrival;
    const WT = TAT - p.burst;
    metrics[p.id] = { WT, TAT, CT: completionTime };
  });
  const avgWT =
    Object.values(metrics).reduce((sum, m) => sum + m.WT, 0) / processes.length;
  const avgTAT =
    Object.values(metrics).reduce((sum, m) => sum + m.TAT, 0) / processes.length;
  return { metrics, avgWT, avgTAT };
};

// ----------------- Scheduling Algorithms -----------------

// FCFS
const fcfs = (processes) => {
  const timeline = [];
  let time = 0;
  const sorted = [...processes].sort((a, b) => a.arrival - b.arrival);
  sorted.forEach((p) => {
    if (time < p.arrival) time = p.arrival;
    timeline.push([p.id, time, time + p.burst]);
    time += p.burst;
  });
  return timeline;
};

// Round Robin (instrumented for debugging)
const rr = (processes, quantum) => {
  const timeline = [];

  // Normalize input -> local objects
  const procs = processes.map((p) => ({
    id: String(p.id ?? p.process ?? p.name),
    arrival: Number(p.arrival),
    burst: Number(p.burst),
    remaining: Number(p.burst),
  }));

  // sort by arrival then id for deterministic tie-breaking
  procs.sort((a, b) =>
    a.arrival === b.arrival ? a.id.localeCompare(b.id) : a.arrival - b.arrival
  );

  console.log("RR: normalized processes:", JSON.stringify(procs, null, 2));

  // readyQueue holds process ids in FIFO order
  const readyQueue = [];
  const remainingMap = new Map(procs.map((p) => [p.id, p.remaining]));
  let time = procs.length ? Math.max(0, procs[0].arrival) : 0;

  // pointer to next process in procs (sorted by arrival) to enqueue
  let nextIdx = 0;

  // helper: enqueue all arrivals whose arrival <= t
  const enqueueArrivalsUpTo = (t) => {
    while (nextIdx < procs.length && procs[nextIdx].arrival <= t) {
      const id = procs[nextIdx].id;
      if (remainingMap.get(id) > 0 && !readyQueue.includes(id)) {
        readyQueue.push(id);
        console.log(`RR: enqueue arrival ${id} (arrival=${procs[nextIdx].arrival}) at time=${t}`);
      }
      nextIdx++;
    }
  };

  // initial enqueue (any processes with arrival == starting time)
  enqueueArrivalsUpTo(time);

  while ([...remainingMap.values()].some((r) => r > 0) || readyQueue.length > 0) {
    console.log("RR: loop top time=", time, "readyQueue=", JSON.stringify(readyQueue), "remaining=", JSON.stringify(Object.fromEntries(remainingMap)));
    // if nothing is ready, jump forward to next arrival
    if (readyQueue.length === 0) {
      if (nextIdx < procs.length) {
        time = procs[nextIdx].arrival;
        console.log("RR: queue empty, jumping time to next arrival:", time);
        enqueueArrivalsUpTo(time);
        continue;
      } else {
        break;
      }
    }

    const currentId = readyQueue.shift();
    const rem = remainingMap.get(currentId);
    const runTime = Math.min(quantum, rem);

    console.log(`RR: running ${currentId} from ${time} to ${time + runTime} (rem before=${rem}, run=${runTime})`);
    // push timeline segment
    timeline.push([currentId, time, time + runTime]);

    // advance time and reduce remaining
    time += runTime;
    remainingMap.set(currentId, rem - runTime);

    // enqueue any processes that arrived during this run
    enqueueArrivalsUpTo(time);

    // if current still needs CPU, push it to queue's end
    if (remainingMap.get(currentId) > 0) {
      readyQueue.push(currentId);
      console.log(`RR: re-queued ${currentId} (remaining now=${remainingMap.get(currentId)})`);
    }

    console.log("RR: end-iteration readyQueue=", JSON.stringify(readyQueue), "remaining=", JSON.stringify(Object.fromEntries(remainingMap)));
  }

  console.log("RR: final timeline:", JSON.stringify(timeline, null, 2));
  return timeline;
};

// SJF Non-preemptive
const sjfNonPreemptive = (processes) => {
  const timeline = [];
  const remaining = [...processes].map((p) => ({ ...p }));
  let time = 0;

  while (remaining.length > 0) {
    const available = remaining.filter((p) => p.arrival <= time);
    let next;
    if (available.length > 0) {
      // Select process with smallest burst time
      next = available.reduce((a, b) => (a.burst < b.burst ? a : b));
    } else {
      // If no process is available, jump to the next arrival
      next = remaining.reduce((a, b) => (a.arrival < b.arrival ? a : b));
      time = next.arrival;
    }

    timeline.push([next.id, time, time + next.burst]);
    time += next.burst;

    // Remove completed process
    const index = remaining.findIndex((p) => p.id === next.id);
    remaining.splice(index, 1);
  }

  return timeline;
};

// SJF Preemptive (SRTF)
const sjfPreemptive = (processes) => {
  const timeline = [];
  const remaining = processes.map((p) => ({ ...p, remaining: p.burst }));
  let time = 0;

  while (remaining.some((p) => p.remaining > 0)) {
    const available = remaining.filter((p) => p.arrival <= time && p.remaining > 0);
    if (available.length === 0) {
      time = remaining.find((p) => p.remaining > 0).arrival;
      continue;
    }
    const current = available.reduce((a, b) => (a.remaining < b.remaining ? a : b));
    timeline.push([current.id, time, time + 1]);
    current.remaining -= 1;
    time += 1;
  }
  return timeline;
};

// Priority Non-preemptive
const priorityNonPreemptive = (processes) => {
  const timeline = [];
  const remaining = [...processes].map((p) => ({ ...p }));
  let time = 0;

  while (remaining.length) {
    const available = remaining.filter((p) => p.arrival <= time);
    let next;
    if (available.length) {
      next = available.reduce((a, b) => (a.priority < b.priority ? a : b));
    } else {
      next = remaining.reduce((a, b) => (a.arrival < b.arrival ? a : b));
      time = next.arrival;
    }
    timeline.push([next.id, time, time + next.burst]);
    time += next.burst;
    const index = remaining.findIndex((p) => p.id === next.id);
    remaining.splice(index, 1);
  }
  return timeline;
};

// Priority Preemptive
const priorityPreemptive = (processes) => {
  const timeline = [];
  const remaining = processes.map((p) => ({ ...p, remaining: p.burst }));
  let time = 0;

  while (remaining.some((p) => p.remaining > 0)) {
    const available = remaining.filter((p) => p.arrival <= time && p.remaining > 0);
    if (available.length === 0) {
      time = remaining.find((p) => p.remaining > 0).arrival;
      continue;
    }
    const current = available.reduce((a, b) => (a.priority < b.priority ? a : b));
    timeline.push([current.id, time, time + 1]);
    current.remaining -= 1;
    time += 1;
  }
  return timeline;
};

// ----------------- API Route -----------------
app.post("/api/schedule", (req, res) => {
  const { algorithm, quantum, processes } = req.body;

  // --- Debugging / sanity logs (temporary) ---
  console.log("API HIT /api/schedule");
  console.log("Request body:", JSON.stringify(req.body, null, 2));
  console.log("algorithm (raw):", algorithm, "quantum:", quantum);
  // Sanitize common shapes
  const procSample = (processes && processes.length) ? processes.map(p => ({ id: p.id, arrival: p.arrival, burst: p.burst })) : [];
  console.log("process sample:", JSON.stringify(procSample, null, 2));
  // --- end debug logs ---
  
  if (!algorithm || !processes || !processes.length) {
    return res.status(400).json({ error: "Invalid input" });
  }

  let timeline = [];

  switch (algorithm) {
    case "FCFS":
      timeline = fcfs(processes);
      break;
    case "SJF-NP":
      timeline = sjfNonPreemptive(processes);
      break;
    case "SJF-P":
      timeline = sjfPreemptive(processes);
      break;
    case "RR":
      console.log("Calling rr() function reference:", rr && rr.toString ? rr.toString().slice(0,200) : String(rr));
      timeline = rr(processes, quantum);
      console.log("rr() returned timeline (first 20 segments):", JSON.stringify(timeline.slice(0,20), null, 2));
      break;
    case "PRIORITY-NP":
      timeline = priorityNonPreemptive(processes);
      break;
    case "PRIORITY-P":
      timeline = priorityPreemptive(processes);
      break;
    default:
      return res.status(400).json({ error: "Unknown algorithm" });
  }

  // existing post-processing...
  const { metrics, avgWT, avgTAT } = calculateMetrics(processes, timeline);
  const ganttChart = timeline.map(t => ({ process: t[0], start: t[1], end: t[2] }));

  console.log("Responding with avgWT, avgTAT:", avgWT, avgTAT);
  res.json({ algorithm, timeline, ganttChart, metrics, avgWT, avgTAT });
});

// ----------------- Start Server -----------------
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
