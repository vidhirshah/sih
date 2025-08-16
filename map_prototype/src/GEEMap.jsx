import React, { useRef, useState, useEffect } from "react";
import {MapContainer, TileLayer, FeatureGroup} from "react-leaflet" ;
import {EditControl} from "react-leaflet-draw" ;
import L from "leaflet" ;


function GEEMap({ setGeometry}) {
    const featureGroupRef = useRef(null) ;
    // const [geometry, setGeometry] = useState() ;
    let [tileUrl, setTileUrl] = useState("") ;
    const editOptions = {
        enable:true,
        remove:true
    }

    const handleDrawCreate = async (e) => {
        const {layer} = e ;
        let geom = {
            northEast: {lat : e.layer._bounds._northEast.lat , lng : e.layer._bounds._northEast.lng},
            southWest: {lat : e.layer._bounds._southWest.lat, lng : e.layer._bounds._southWest.lng}
        }
        console.log(geom);
        setGeometry(geom) ;
        let bounds = [
            [geom.southWest.lat, geom.southWest.lng],
            [geom.northEast.lat, geom.northEast.lng]
        ]
        let rectangle = L.rectangle(bounds, 
            {color: "green", weight: 1}
        )
        featureGroupRef.current.clearLayers() ;
        featureGroupRef.current.addLayer(rectangle) ;

        const url=' http://127.0.0.1:5000/get_output'

        const response = await fetch(url, {
            method: "POST",
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify(geom)
        })
        const data = await response.json()
        console.log('Value of Tile URL : ',data.tile_url)
        // setTileUrl(data.tile_url)
    }

    // useEffect( ()=>{
    //     console.log(geometry,'The geometry has been changed') ;
    // },[geometry])

    useEffect( ()=>{
        console.log(tileUrl,'The tile url has been changed') ;
    },[tileUrl])

    return (
        <MapContainer center={[21.0,71.0]} zoom={13}  style={{ width: "800px", height: "500px" }}>
            {tileUrl && 
            <TileLayer url={tileUrl} />
            }
            <TileLayer url='http://mt0.google.com/vt/lyrs=m&hl=en&x={x}&y={y}&z={z}' />\
            <FeatureGroup ref={featureGroupRef}>
                <EditControl
                draw={{
                    rectangle: false
                }}
                onCreated={handleDrawCreate}
                />
            </FeatureGroup>
        </MapContainer>
    ) ;
}

export default GEEMap ;