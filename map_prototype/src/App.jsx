// import React from "react" ;
import "leaflet/dist/leaflet.css" ;
import "leaflet/dist/leaflet.css" ;
import "leaflet-draw/dist/leaflet.draw.css" ;
import GEEMap from "./GEEMap";
import React, { useEffect, useState } from "react";
import LeftPanel from "./Components/LeftPanel";

function App() {
  // State management
  const [ifSelected, setIfSelected] = useState(false);
  const [selectedDate1, setSelectedDate1] = useState(null);
  const [selectedDate2, setSelectedDate2] = useState(null);
  const [paddingValue, setPaddingValue] = useState(12);
  const [threshValue, setThreshValue] = useState(0);
  const [mapUrl, setMapUrl] = useState(null);
  const [geometry, setGeometry] = useState(null);

  const [dprbiD1DownLink, setDprbiD1DownLink] = useState(null);

  useEffect(() => {
    console.log(geometry, "This changed");
  }, [geometry]);

  // Handlers for state updates
  const handleDrawAoi = () => setIfSelected(true);
  const handleStartDateChange = (date) => setSelectedDate1(date);
  const handleEndDateChange = (date) => setSelectedDate2(date);
  const handlePaddingChange = (value) => setPaddingValue(value);
  const handleThreshChange = (value) => setThreshValue(value);

  // Function to send data to the backend
  const handleRunAnalysis = () => {
    const requestData = {
      aoiSelected: ifSelected,
      startDate: selectedDate1,
      endDate: selectedDate2,
      padding: paddingValue,
      threshold: threshValue,
      geometry: geometry,
    };

    console.log("Sending data : ", requestData);

    fetch("http://localhost:5000/run_analysis", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(requestData),
    })
      .then((response) => response.json())
      .then((data) => {
        setDprbiD1DownLink(data.dprbi_d1_uri);
      })
      .catch((error) => {
        console.error("Failed to get download link:", error);
      });
  };

  return (
    <div
      className="App"
      style={{
        display: "flex",
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        padding: "0",
        backgroundColor: "#f5f5f5",
        height: "100vh",
        boxSizing: "border-box",
      }}
    >
      {/* LeftPanel Component */}
      <div
        style={{
          flex: 1,
          maxWidth: "400px",
          backgroundColor: "#fff",
          padding: "20px",
          borderRadius: "10px",
          boxShadow: "0 4px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        <LeftPanel
          ifSelected={ifSelected}
          onDrawaoiClick={handleDrawAoi}
          selectedDate1={selectedDate1}
          onStartDateChange={handleStartDateChange}
          selectedDate2={selectedDate2}
          onEndDateChange={handleEndDateChange}
          paddingValue={paddingValue}
          onPaddingChange={handlePaddingChange}
          threshValue={threshValue}
          onThreshChange={handleThreshChange}
          mapUrl={mapUrl}
        />
        <div style={{ marginTop: "20px", textAlign: "center" }}>
          <button
            onClick={handleRunAnalysis}
            style={{
              padding: "10px 20px",
              backgroundColor: "#007bff",
              color: "#fff",
              border: "none",
              borderRadius: "5px",
              cursor: "pointer",
              fontWeight: "bold",
              transition: "background-color 0.2s",
            }}
            onMouseEnter={(e) => (e.target.style.backgroundColor = "#0056b3")}
            onMouseLeave={(e) => (e.target.style.backgroundColor = "#007bff")}
          >
            Run Analysis
          </button>
        </div>
        <div style={{ marginTop: "10px", textAlign: "center" }}>
          {dprbiD1DownLink && (
            <button
              style={{
                padding: "10px 20px",
                backgroundColor: "#28a745",
                color: "#fff",
                border: "none",
                borderRadius: "5px",
                cursor: "pointer",
                fontWeight: "bold",
                transition: "background-color 0.2s",
              }}
              onMouseEnter={(e) => (e.target.style.backgroundColor = "#1e7e34")}
              onMouseLeave={(e) => (e.target.style.backgroundColor = "#28a745")}
            >
              <a
                href={dprbiD1DownLink}
                style={{
                  textDecoration: "none",
                  color: "white",
                }}
                target="_blank"
                rel="noopener noreferrer"
              >
                Download Link
              </a>
            </button>
          )}
        </div>
      </div>

      {/* GEEMap Component */}
      <div
        style={{
          flex: 2,
          height: "100%",
          backgroundColor: "#fff",
          borderRadius: "10px",
          overflow: "hidden",
          boxShadow: "0 4px 8px rgba(0, 0, 0, 0.1)",
        }}
      >
        <GEEMap setGeometry={setGeometry} />
      </div>
    </div>
  );
}

export default App;
