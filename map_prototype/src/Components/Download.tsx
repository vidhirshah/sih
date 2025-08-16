import "./Download.css";

interface DownloadProps {
  ifDownload: boolean;
  onDownloadClick: () => void;
}

function Download({ ifDownload, onDownloadClick }: DownloadProps) {
  return (
    <button onClick={onDownloadClick} className="btn btn-light drawaoi">
      Download results
    </button>
  );
}

export default Download;
