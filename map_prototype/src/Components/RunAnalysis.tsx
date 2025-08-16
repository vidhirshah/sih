import "./RunAnalysis.css";

interface RunAnalysisProps {
  ifRun: boolean;
  onRunClick: () => void;
}

function RunAnalysis({ ifRun, onRunClick }: RunAnalysisProps) {
  return (
    <button onClick={onRunClick} className="btn btn-light drawaoi">
      Run Analysis
    </button>
  );
}

export default RunAnalysis;
