import React, { useState } from "react";
import Visualizer from "./three/Visualizer";
import "./styles.css";

const CASE_OPTIONS = [
  {
    id: "indigo",
    label: "Indigo",
    image: "/assets/swatch_case_indigo.png",
  },
  {
    id: "slate",
    label: "Slate Gray",
    image: "/assets/swatch_case_slategray.png",
  },
  {
    id: "yellow",
    label: "Yellow",
    image: "/assets/swatch_case_yellow.png",
  },
];

const BAND_OPTIONS = [
  {
    id: "purple",
    label: "Purple",
    image: "/assets/swatch_band_purple.png",
  },
  {
    id: "cyan",
    label: "Cyan",
    image: "/assets/swatch_band_cyan.png",
  },
  {
    id: "black",
    label: "Black",
    image: "/assets/swatch_band_black.png",
  },
];

function SwatchCard({ option, selected, onClick }) {
  return (
    <button
      type="button"
      className={`swatch-card ${selected ? "swatch-card--active" : ""}`}
      onClick={onClick}
    >
      <div className="swatch-card__image">
        <img src={option.image} alt={option.label} />
      </div>
      <div className="swatch-card__label">{option.label}</div>
    </button>
  );
}

export default function App() {
  const [caseId, setCaseId] = useState("indigo");
  const [bandId, setBandId] = useState("black");

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">Garmin Watch Configurator (Prototype)</div>
      </header>

      <main className="main-grid">
        <section className="left">
          <div className="visual-wrap">
            <Visualizer config={{ caseId, bandId }} />
          </div>
        </section>

        <aside className="right">
          <div className="config-panel">
            <div className="config-section">
              <h2 className="config-title">Select Case</h2>
              <div className="swatch-grid">
                {CASE_OPTIONS.map((opt) => (
                  <SwatchCard
                    key={opt.id}
                    option={opt}
                    selected={caseId === opt.id}
                    onClick={() => setCaseId(opt.id)}
                  />
                ))}
              </div>
            </div>

            <div className="config-section">
              <h2 className="config-title">Select Band</h2>
              <div className="swatch-grid">
                {BAND_OPTIONS.map((opt) => (
                  <SwatchCard
                    key={opt.id}
                    option={opt}
                    selected={bandId === opt.id}
                    onClick={() => setBandId(opt.id)}
                  />
                ))}
              </div>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}
