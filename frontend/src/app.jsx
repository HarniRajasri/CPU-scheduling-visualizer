import React from "react";
import { BrowserRouter as Router, Routes, Route, Link } from "react-router-dom";
import Home from "./Home";
import Simulator from "./simulator"; // or your scheduling main file

function App() {
  return (
    <Router>
      <nav style={{
        backgroundColor: "#1f1f1f",
        padding: "1rem",
        textAlign: "center",
      }}>
        <Link to="/" style={{ color: "#00bcd4", margin: "0 15px", textDecoration: "none" }}>Home</Link>
        <Link to="/simulator" style={{ color: "#00bcd4", margin: "0 15px", textDecoration: "none" }}>Simulator</Link>
      </nav>

      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/simulator" element={<Simulator />} />
      </Routes>
    </Router>
  );
}

export default App;
