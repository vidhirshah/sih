import Calender from "./Calender";
import Padding from "./Padding";
import ThreshValue from "./ThreshValue";
import React from "react";

function LeftPanel({
  selectedDate1,
  onStartDateChange,
  selectedDate2,
  onEndDateChange,
  paddingValue,
  onPaddingChange,
  threshValue,
  onThreshChange,
}) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        backgroundColor: "#f5f5f5",
        fontFamily: "'Roboto', sans-serif",
        padding: "20px",
        boxSizing: "border-box",
      }}
    >
      <div
        style={{
          width: "100%",
          backgroundColor: "#fff",
          padding: "20px",
          borderRadius: "12px",
          boxShadow: "0 6px 12px rgba(0, 0, 0, 0.1)",
          display: "flex",
          flexDirection: "column",
          gap: "16px",
          alignItems: "center",
        }}
      >
        {/* Logo */}
        <div style={{ textAlign: "center" }}>
          <img
            src="/hexaSAR.png"
            alt="Logo"
            style={{
              width: "100px",
              marginBottom: "8px",
            }}
          />
          <h2 style={{ fontSize: "18px", color: "#333" }}>SAR Tool</h2>
        </div>

        {/* Start Date */}
        <div style={{ width: "100%" }}>
          <p style={{ marginBottom: "6px", fontWeight: "500" }}>Start Date</p>
          <Calender
            selectedDate={selectedDate1}
            onDateChange={onStartDateChange}
          />
        </div>

        {/* End Date */}
        <div style={{ width: "100%" }}>
          <p style={{ marginBottom: "6px", fontWeight: "500" }}>End Date</p>
          <Calender
            selectedDate={selectedDate2}
            onDateChange={onEndDateChange}
          />
        </div>

        {/* Number of Days */}
        <div style={{ width: "100%" }}>
          <p style={{ marginBottom: "6px", fontWeight: "500" }}>
            Enter Number of Days
          </p>
          <Padding
            paddingValue={paddingValue}
            onPaddingChange={onPaddingChange}
          />
        </div>

        {/* Threshold Value */}
        <div style={{ width: "100%" }}>
          <p style={{ margin: "16px", display:"flex", fontWeight: "500" }}>
            Select Threshold Value (0-3)
          </p>
          <ThreshValue
            threshValue={threshValue}
            onThreshChange={onThreshChange}
          />
        </div>
      </div>
    </div>
  );
}

export default LeftPanel;
