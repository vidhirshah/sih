import './DrawAoi.css'

interface DrawaoiProps {
    ifSelected: boolean;
    onDrawaoiClick: () => void;
}

function DrawAoi({ ifSelected, onDrawaoiClick }: DrawaoiProps){
    return <button onClick={onDrawaoiClick} className="btn btn-light drawaoi">Draw Area of Interest</button>
}

export default DrawAoi