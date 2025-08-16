import "./Padding.css";
import { useState } from "react";

interface PaddingProps {
  paddingValue: number | null;
  onPaddingChange: (value: number | null) => void;
}

function Padding({ paddingValue, onPaddingChange }: PaddingProps) {
  const [localPadding, setLocalPadding] = useState<number | null>(paddingValue);
  const handleInputChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const newValue = event.target.valueAsNumber;
    setLocalPadding(newValue);
    onPaddingChange(newValue);
  };
  return (
    <form className="padding">
      <input
        type="number"
        value={localPadding ?? ""}
        onChange={handleInputChange}
        required
      ></input>
    </form>
  );
}

export default Padding;
