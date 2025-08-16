import ee
import folium
ee.Authenticate()
ee.Initialize(project='stoked-producer-443500-i7')
geometry = ee.Geometry.Rectangle([
        [72,21],
        [70,20]
    ])

s1_collection = ee.ImageCollection('COPERNICUS/S1_GRD').filterBounds(geometry)
diff_image_clipped = s1_collection
map_id = diff_image_clipped.getMapId()
tile_url = map_id['tile_fetcher'].url_format
attr = (
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> '
    'contributors, &copy; <a href="https://cartodb.com/attributions">CartoDB</a>'
)
map = folium.Map(location=[20,70], tiles=tile_url, attr=attr, zoom_start=16)
map.save('result.html')