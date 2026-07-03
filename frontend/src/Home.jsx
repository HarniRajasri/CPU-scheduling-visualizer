import React, { useState } from "react";
import "./Home.css";

const Home = () => {
    const [expanded, setExpanded] = useState(null);

    const algorithms = [
        {
            name: "FCFS",
            title: "First Come First Serve (FCFS)",
            description: "Processes are executed in the order they arrive in the ready queue.",
            formula: "Average Waiting Time = (Sum of waiting times) / n",
            example: "If P1 arrives before P2 and P3, it runs first.",
        },
        {
            name: "SJF-NP",
            title: "Shortest Job First (Non-Preemptive)",
            description: "Process with the shortest burst time runs next without preemption.",
            formula: "Choose process with minimum burst time among ready processes.",
            example: "P2 (2 ms) executes before P1 (5 ms).",
        },
        {
            name: "SJF-P",
            title: "Shortest Remaining Time First (Preemptive)",
            description: "Preemptive version of SJF. Process with least remaining time runs first.",
            formula: "Continuously check remaining burst times of all ready processes.",
            example: "P3 interrupts P2 if its remaining time is shorter.",
        },
        {
            name: "RR",
            title: "Round Robin (RR)",
            description: "Each process executes for a fixed quantum in cyclic order.",
            formula: "Time Quantum (q) defines each process's CPU time slice.",
            example: "P1 → P2 → P3 → P1 → ... until all complete.",
        },
        {
            name: "PRIORITY-NP",
            title: "Priority Scheduling (Non-Preemptive)",
            description: "Process with the highest priority runs next until completion.",
            formula: "Higher priority = lower number value (if configured that way).",
            example: "P1 (Priority 1) runs before P3 (Priority 3).",
        },
        {
            name: "PRIORITY-P",
            title: "Priority Scheduling (Preemptive)",
            description: "A higher-priority process can preempt a running one.",
            formula: "If a new process arrives with higher priority, preempt current one.",
            example: "P2 interrupts P1 if P2 has higher priority.",
        },
    ];

    const toggleExpand = (name) => {
        setExpanded(expanded === name ? null : name);
    };

    return (
        <div className="home-container">
            <h1 className="home-title">CPU Scheduling Algorithms</h1>
            <p style={{ marginBottom: "30px", fontSize: "1.1rem", opacity: 0.8 }}>
                Learn and visualize how different CPU scheduling algorithms work with examples, formulas, and simulations.
            </p>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))",
                    gap: "20px",
                    padding: "20px",
                }}
            >
                {algorithms.map((algo) => (
                    <div
                        key={algo.name}
                        onClick={() =>
                            setExpanded(expanded === algo.name ? null : algo.name)
                        }
                        style={{
                            backgroundColor: expanded === algo.name ? "#1e1e2f" : "#2a2a3b",
                            color: "#fff",
                            borderRadius: "10px",
                            padding: "20px",
                            transition: "all 0.3s ease",
                            boxShadow:
                                expanded === algo.name
                                    ? "0 0 15px rgba(0,255,255,0.5)"
                                    : "0 0 5px rgba(0,0,0,0.3)",
                            cursor: "pointer",
                        }}
                    >
                        {/* Card Title */}
                        <h3 style={{ marginBottom: "10px" }}>{algo.title}</h3>
                        <p>{algo.description}</p>

                        {/* Expand only when selected */}
                        {expanded === algo.name && (
                            <div style={{ marginTop: "10px", fontSize: "0.9rem" }}>
                                <p><strong>Formula:</strong> {algo.formula}</p>
                                <p><strong>Example:</strong> {algo.example}</p>
                            </div>
                        )}
                    </div>
                ))}
            </div>

        </div>
    );
};

export default Home;
