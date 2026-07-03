import React, { useState } from "react";
import axios from "axios";
import "./App.css";
import GanttChart from "./GanttChart";

function App() {
  const [processes, setProcesses] = useState([
    { id: "P1", arrival: 0, burst: 5, priority: 1 },
  ]);
  const [algorithm, setAlgorithm] = useState("FCFS");
  const [quantum, setQuantum] = useState(2);
  const [result, setResult] = useState(null);
  const [dirty, setDirty] = useState(false); // track if processes changed

  // ===============================
  // Handlers
  // ===============================

  const handleProcessChange = (index, field, value) => {
    setProcesses((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
    setResult(null);
    setDirty(true);
  };

  const addProcess = () => {
    setProcesses((prev) => [
      ...prev,
      { id: `P${prev.length + 1}`, arrival: 0, burst: 1, priority: 1 },
    ]);
    setResult(null);
    setDirty(true);
  };

  const removeProcess = (index) => {
    setProcesses((prev) => prev.filter((_, i) => i !== index));
    setResult(null);
    setDirty(true);
  };

  const handleAlgorithmChange = (e) => {
    setAlgorithm(e.target.value);
    setResult(null);
    setDirty(true);
  };

  const handleSchedule = async () => {
    try {
      const response = await axios.post(" http://localhost:5000/api/schedule", {
        algorithm,
        quantum,
        processes,
      });
      setResult(response.data);
      setDirty(false);
    } catch (err) {
      console.error("Backend error:", err);
      alert("Error connecting to backend. Check your backend server.");
    }
  };

  // ===============================
  // Render
  // ===============================

  return (
    <div id="root">
      <h1>CPU Scheduling Visualizer</h1>

      {/* Algorithm Selection */}
      <div style={{ textAlign: "center", marginBottom: "1rem" }}>
        <label htmlFor="algorithm" style={{ marginRight: "10px" }}>
          Algorithm:
        </label>
        <select id="algorithm" value={algorithm} onChange={handleAlgorithmChange}>
          <option value="FCFS">FCFS</option>
          <option value="SJF-NP">SJF (Non-preemptive)</option>
          <option value="SJF-P">SJF (Preemptive)</option>
          <option value="RR">Round Robin</option>
          <option value="PRIORITY-NP">Priority (Non-preemptive)</option>
          <option value="PRIORITY-P">Priority (Preemptive)</option>
        </select>


        {algorithm === "RR" && (
          <span style={{ marginLeft: "20px" }}>
            <label>Quantum: </label>
            <input
              type="number"
              min="1"
              value={quantum}
              onChange={(e) => {
                setQuantum(Number(e.target.value));
                setResult(null);
                setDirty(true);
              }}
              style={{ width: "70px", marginLeft: "5px" }}
            />
          </span>
        )}
      </div>

      {/* Process Table */}
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Arrival Time</th>
            <th>Burst Time</th>

            {/* ✅ Show the Priority column only for Priority algorithms */}
            {(algorithm === "PRIORITY-NP" || algorithm === "PRIORITY-P") && (
              <th>Priority</th>
            )}

            <th>Action</th>
          </tr>
        </thead>

        <tbody>
          {processes.map((p, idx) => (
            <tr key={p.id}>
              <td>{p.id}</td>
              <td>
                <input
                  type="number"
                  min="0"
                  value={p.arrival}
                  onChange={(e) =>
                    handleProcessChange(idx, "arrival", Number(e.target.value))
                  }
                />
              </td>
              <td>
                <input
                  type="number"
                  min="1"
                  value={p.burst}
                  onChange={(e) =>
                    handleProcessChange(idx, "burst", Number(e.target.value))
                  }
                />
              </td>

              {/* ✅ Show priority input when priority algorithms are selected */}
              {(algorithm === "PRIORITY-NP" || algorithm === "PRIORITY-P" ||
                algorithm.includes("Priority")) && (
                  <td>
                    <input
                      type="number"
                      min="1"
                      placeholder="Priority"
                      value={p.priority ?? ""}
                      onChange={(e) =>
                        handleProcessChange(idx, "priority", Number(e.target.value))
                      }
                    />
                  </td>
                )}

              <td>
                <button
                  className="remove"
                  onClick={() => removeProcess(idx)}
                  style={{
                    background: "linear-gradient(90deg, #ff4d6d, #ff1e4d)",
                    color: "white",
                  }}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>

      </table>

      {/* Buttons */}
      <div style={{ textAlign: "center", marginTop: "1rem" }}>
        <button className="add" onClick={addProcess}>
          + Add Process
        </button>
        <button className="run" onClick={handleSchedule}>
          ▶ Run Scheduling
        </button>
      </div>

      {/* Hint if changed */}
      {dirty && (
        <p style={{ color: "#94a3b8", marginTop: "10px" }}>
          ⚠ You changed process data. Please click "Run Scheduling" to update
          results.
        </p>
      )}

      {/* Results Section */}
      {result && result.metrics && !dirty && (
        <div style={{ marginTop: "2rem" }}>
          <h2>Results</h2>
          <table>
            <thead>
              <tr>
                <th>Process ID</th>
                <th>Arrival Time</th>
                <th>Burst Time</th>
                <th>Completion Time</th>
                <th>Waiting Time</th>
                <th>Turnaround Time</th>
              </tr>
            </thead>
            <tbody>
              {processes.map((p) => {
                const m = result.metrics?.[p.id];
                return (
                  <tr key={p.id}>
                    <td>{p.id}</td>
                    <td>{p.arrival}</td>
                    <td>{p.burst}</td>
                    <td>{m?.CT ?? "-"}</td>
                    <td>{m?.WT ?? "-"}</td>
                    <td>{m?.TAT ?? "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <h3>Average Waiting Time: {result.avgWT?.toFixed(2) ?? "-"}</h3>
          <h3>Average Turnaround Time: {result.avgTAT?.toFixed(2) ?? "-"}</h3>

          {/* ✅ Gantt Chart (proper multi-segment per process) */}
          {result?.ganttChart && result.ganttChart.length > 0 && (
              <GanttChart chartData={result.ganttChart} />
          )}

        </div>
      )}

    </div >
  );
}

export default App;

