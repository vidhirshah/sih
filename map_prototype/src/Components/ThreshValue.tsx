import React, { useState } from "react";
import "./ThreshValue.css";

interface ThreshValueProps {
  threshValue: number | null;
  onThreshChange: (newThreshValue: number) => void;
}

function ThreshValue({ threshValue, onThreshChange }: ThreshValueProps) {
  const [localThreshValue, setLocalThreshValue] = useState<number>(
    threshValue || 0
  );

  const handleSliderChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = Number(event.target.value);
    setLocalThreshValue(newValue);
    onThreshChange(newValue);
  };

  return (
    <div className="thresh-value-container">
      <div className="slider-label min-label">0</div>
      <input
        type="range"
        min="0"
        max="3"
        value={localThreshValue}
        onChange={handleSliderChange}
        className="thresh-slider"
      />
      <div className="slider-label max-label">3</div>
    </div>
  );
}

export default ThreshValue;
