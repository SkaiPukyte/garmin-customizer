import React from "react";

export default function SwatchGrid({ title, options, value, onChange, big = false }) {
  return (
    <div className="swatch-block">
      {title && <div className="question">{title}</div>}
      <div className="swatch-grid">
        {options.map(o => (
          <button
            key={o.id}
            className={`swatch ${value === o.id ? "active" : ""} ${big ? "big" : ""}`}
            onClick={() => onChange(o.id)}
            title={o.label}
          >
            <div className="swatch-img">
              <img src={o.img} alt={o.label} draggable="false" />
            </div>
            <span className="swatch-label">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
