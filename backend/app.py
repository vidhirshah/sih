from flask import Flask, jsonify, request
from flask_cors import CORS
import ee
from datetime import datetime, timedelta
import time
from datetime import datetime

app = Flask(__name__)
CORS(app, resources={r"/*": {"origins": "http://localhost:5173"}})
ee.Authenticate()

ee.Initialize(project='stoked-producer-443500-i7')

@app.route('/get_output',methods=['POST'])
def get_cell_diff():
    data = request.json
    north_east = data.get('northEast')
    south_west = data.get('southWest')
    print("\n\n",north_east, south_west)
    
    geometry = ee.Geometry.Rectangle([
        [north_east['lng'],north_east['lat']],
        [south_west['lng'],south_west['lat']]
    ])

    s1_collection = ee.ImageCollection('LANDSAT/LC09/C02/T1').filterBounds(geometry)

    st_image1 = s1_collection.toList(2).get(0)
    st_image1 = ee.Image(st_image1)
    st_image2 = s1_collection.toList(2).get(1)
    st_image2 = ee.Image(st_image2)

    # diff_image = st_image1.select('VV').subtract(st_image2.select('VV'))
    diff_image = st_image1

    # diff_image_db = diff_image.log10().multiply(10)
    diff_image_clipped = diff_image.clip(geometry)

    vis_params = {
    'bands': ['B4', 'B3', 'B2'],  # RGB composite
    'min': 0,
    'max': 0.3
    }

    thumb_url = diff_image_clipped.getThumbURL({
    'region': geometry.getInfo(),
    'dimensions': 512,
    'format': 'png',
    **vis_params
    })
    # either use the thumb_url to show a low resolution image or make use of the tile url which comes from that map_id thing.
    map_id = diff_image_clipped.getMapId()
    tile_url = map_id['tile_fetcher'].url_format
    print(map_id)
    tile_url = tile_url
    print(tile_url)

    result = diff_image.getInfo()

    return jsonify({'metadata':result, 'thumb_url':thumb_url, 'tile_url':tile_url})

def processImages(geometry, start_date_first, start_date_second, date_padding_pre, date_padding_post, thresh):
    print("process_images function started")
    print(f"Threshold: {thresh}")
    print(f"Date padding (pre, post): {date_padding_pre}, {date_padding_post}")
    if geometry and start_date_first and start_date_second and date_padding_pre and date_padding_post:
        print("Found all parameters")
    start_date_first = datetime.strptime(start_date_first, '%Y-%m-%d').date()
    start_date_second = datetime.strptime(start_date_second, '%Y-%m-%d').date()
    end_date_first = start_date_first + timedelta(days=date_padding_pre)
    end_date_second = start_date_second + timedelta(days=date_padding_post)
    start_date_first = ee.Date(str(start_date_first))
    start_date_second = ee.Date(str(start_date_second))
    end_date_first = ee.Date(str(end_date_first))
    end_date_second = ee.Date(str(end_date_second))

    def align_images_kernel(image,img_ref):
        kernel = ee.Kernel.square(radius=5, units='meters')
        proj = image.reduceNeighborhood(
                reducer=ee.Reducer.mean(),
                kernel=kernel
        ).reproject(crs=img_ref.projection(), scale=10)
        return proj
    def norm95(image):
        deets = image.reduceRegion(
            reducer=ee.Reducer.percentile(
                    percentiles=[96.5],
                    maxRaw=1000000,
                    maxBuckets=1000000,
                    minBucketWidth=1e-10
            ),
            geometry=img_extent,
            scale=100,
            maxPixels=1e13
        )
        band_name = image.bandNames().get(0)
        p95 = ee.Number(deets.get(band_name))
        clip95 = image.where(image.gte(p95), p95)
        return clip95.divide(p95)
    def dprbi(vv, vh, g1):
        vv_sq = vv.pow(2)
        vh_sq = vh.pow(2)
        sum_squares = vv_sq.add(vh_sq).divide(2).sqrt()
        return sum_squares.multiply(g1).rename('DpRBI')
    image_collection = ee.ImageCollection("COPERNICUS/S1_GRD_FLOAT")
    noise = 0.000001
    image_d1 = image_collection.filterBounds(geometry)\
            .filterDate(start_date_first, end_date_first)\
            .filter(ee.Filter.eq("instrumentMode", "IW"))\
            .filter(ee.Filter.eq("orbitProperties_pass", "DESCENDING"))
    print(f"First date image count: {image_d1.size().getInfo()}")
    image_d1_vv = image_d1.select(["VV"]).mean()
    image_d1_vh = image_d1.select(["VH"]).mean()
    img_extent = image_d1.first().geometry().dissolve()
    img_Ref = image_d1.first().select('VV')
    image_d1_vv = image_d1_vv.clip(img_extent)
    image_d1_vh = image_d1_vh.clip(img_extent)
    # Slope Mask
    data_dem = ee.Image("USGS/SRTMGL1_003")
    elevation = data_dem.select("elevation").clip(img_extent)
    slope = ee.Terrain.slope(elevation)
    slope_msk = slope.lt(12).selfMask()

    image_d1_vv = image_d1_vv.multiply(slope_msk)
    image_d1_vh = image_d1_vh.multiply(slope_msk)
    g1_d1 = image_d1_vv.subtract(image_d1_vh).abs().rename('g1')

    # Normalize and compute DpRBI for date 1
    VVn_d1 = norm95(image_d1_vv)
    VHn_d1 = norm95(image_d1_vh)
    g1n_d1 = norm95(g1_d1)
    dprbi_d1 = dprbi(VVn_d1,VHn_d1,g1n_d1)
    dprbi_D1_aoi = dprbi_d1.add(noise).clip(geometry).rename('DpRBI_D1')
    dprbi_D1_aoi = align_images_kernel(dprbi_D1_aoi,img_Ref)
    # Second date selection
    image_d2 = image_collection.filterBounds(geometry)\
            .filterDate(start_date_second, end_date_second)\
            .filter(ee.Filter.eq("instrumentMode", "IW"))\
            .filter(ee.Filter.eq("orbitProperties_pass", "DESCENDING"))
    print(f"Second date image count: {image_d2.size().getInfo()}")

    image_d2_vv = image_d2.select(["VV"]).mean()
    image_d2_vh = image_d2.select(["VH"]).mean()
    img_extent = image_d2.first().geometry().dissolve()
    image_d2_vv = image_d2_vv.clip(img_extent)
    image_d2_vh = image_d2_vh.clip(img_extent)

    # Apply slope mask
    image_d2_vv = image_d2_vv.multiply(slope_msk)
    image_d2_vh = image_d2_vh.multiply(slope_msk)
    g1_d2 = image_d2_vv.subtract(image_d2_vh).abs().rename('g1')

    # Normalize and compute DpRBI for date 2
    VVn_d2 = norm95(image_d2_vv)
    VHn_d2 = norm95(image_d2_vh)
    g1n_d2 = norm95(g1_d2)

    # DpRBI date 2
    dprbi_d2 = dprbi(VVn_d2,VHn_d2,g1n_d2)
    dprbi_D2_aoi = dprbi_d2.add(noise).clip(geometry).rename('DpRBI_D2')
    dprbi_D2_aoi = align_images_kernel(dprbi_D2_aoi,img_Ref)

    # Compute delta DpRBI
    del_dprbi = dprbi_d2.divide(dprbi_D1_aoi).rename('delta_dprbi')
    del_dprbi_log = del_dprbi.log10();
    del_dprbi_dB = del_dprbi_log.multiply(10);

    # threshing
    threshold1 = thresh
    threshold2 = -thresh
    print(f"Thresholds: {threshold1}, {threshold2}")

    change1 = del_dprbi_dB.gt(threshold1)
    change2 = del_dprbi_dB.lt(threshold2)
    change2 = change2.where(change2.eq(1),-1)
    change_f = change1.add(change2)
    change_f1 = change_f.where(dprbi_D1_aoi.lt(0.50).And(dprbi_D2_aoi.lt(0.5)), 0)
    change_all = change_f1.abs()

    # Visualization parameters
    viridis = [
    '#481567FF', '#482677FF', '#453781FF', '#39568CFF', '#2D708EFF', '#287D8EFF', 
   '#1F968BFF', '#55C667FF', '#95D840FF', '#B8DE29FF', '#FDE725FF'
    ]
    dprbiParams = {"min": 0, "max": 1,"palette": viridis}
    changeParams = {"min": -1, "max": 1, "palette": ["ffff00", "#D3D3D3", "0000ff"]}

    # After computing dprbi_D1_aoi, dprbi_D2_aoi, and change_f1, store them in global variables
    dprbi_D1_aoi = align_images_kernel(dprbi_D1_aoi,img_Ref).rename('DpRBI_d1_val');
    dprbi_D2_aoi = align_images_kernel(dprbi_D2_aoi,img_Ref).rename('DpRBI_d2_val');
    change_f1 = change_f1.where(dprbi_D1_aoi.lt(0.50).And(dprbi_D2_aoi.lt(0.5)), 0).rename('change_val')

    down_dprbi_d1 = ee.batch.Export.image.toDrive(
        image=dprbi_D1_aoi,
        description='SelectedBands_Export',
        folder='GEE_Exports',
        fileNamePrefix='dprbi_d1_'+str(datetime.now()),
        region=geometry,
        scale=10,
        crs=img_Ref.projection(),
        maxPixels=1e13,
    )
    down_dprbi_d1.start()
    while down_dprbi_d1.active():
        print('Task running')
        time.sleep(10)
    print('Uploaded dprbi_D1')
    print(down_dprbi_d1.status().keys())
    down_dprbi_d1_uri = down_dprbi_d1.status()['destination_uris'][0]
    print(down_dprbi_d1.status().keys())

    down_dprbi_d2 = ee.batch.Export.image.toDrive(
        image=dprbi_D2_aoi,
        description='SelectedBands_Export',
        folder='GEE_Exports',
        fileNamePrefix='dprbi_d2_'+str(datetime.now()),
        region=geometry,
        scale=10,
        crs=img_Ref.projection(),
        maxPixels=1e13,
    )
    down_dprbi_d2.start()
    while down_dprbi_d2.active():
        print('Task running')
        time.sleep(10)
    print('Uploaded dprbi_D2')
    print(down_dprbi_d2.status().keys())
    down_dprbi_d2_uri = down_dprbi_d2.status()['destination_uris'][0]

    down_change_f1 = ee.batch.Export.image.toDrive(
        image=change_f1,
        description='SelectedBands_Export',
        folder='GEE_Exports',
        fileNamePrefix='change_f1_'+str(datetime.now()),
        region=geometry,
        scale=10,
        crs=img_Ref.projection(),
        maxPixels=1e13,
    )
    down_change_f1.start()
    while down_change_f1.active():
        print('Task running')
        time.sleep(10)
    print('Uploaded change_f1')
    print(down_change_f1.status().keys())
    down_change_f1_uri = down_change_f1.status()['destination_uris'][0]

    # Start the task automatically
    # down_change_f1.start()
    # while down_change_f1.active():
    #     print('Task running')
    #     time.sleep(10)
    # Print task status
    print('Export task started')
    print("download Completed\n")
    print(down_change_f1.status())
    return {
        "dprbi_D1_aoi": dprbi_D1_aoi,
        "dprbi_D2_aoi": dprbi_D2_aoi,
        "change_f1": change_f1,
        "dprbi_d1_uri": down_dprbi_d1_uri,
        "dprbi_d2_uri": down_dprbi_d2_uri,
        "change_f1_uri": down_change_f1_uri
    }

@app.route('/run_analysis',methods=['POST'])
def run_analysis():
    data = request.json
    print("\n\nRun analysis",data.get('geometry')['northEast'])
    # ip var
    datePaddingpre = data.get('padding')
    datePaddingpost = data.get('padding')
    threshValue = data.get('threshold')
    # variables for computed images
    dprbi_D1_aoi = None
    dprbi_D2_aoi = None 
    change_f1 = None 
    # Define visualization parameters
    viridis = [
    '#481567FF', '#482677FF', '#453781FF', '#39568CFF', '#2D708EFF', '#287D8EFF', 
    '#1F968BFF', '#55C667FF', '#95D840FF', '#B8DE29FF', '#FDE725FF']
    dprbiParams = {"min": 0, "max": 1, "palette": viridis}
    changeParams = {"min": -1, "max": 1, "palette": ["ffff00", "#D3D3D3", "0000ff"]}
    print("Run analysis",datePaddingpre,datePaddingpost)
    startDate1 = data.get('startDate').split('T')[0]
    startDate2 = data.get('endDate').split('T')[0]
    print("Run analysis",startDate1,startDate2)
    geo = data.get('geometry')
    north_east = [geo['northEast']['lng'], geo['northEast']['lat']]
    south_west = [geo['southWest']['lng'], geo['southWest']['lat']]
    north_west = [geo['southWest']['lng'], geo['northEast']['lat']]
    south_east = [geo['northEast']['lng'], geo['southWest']['lat']]
    geometry = ee.Geometry.Polygon([[
    north_west,  # Top-left corner
    north_east,  # Top-right corner
    south_east,  # Bottom-right corner
    south_west,  # Bottom-left corner
    north_west   # Close the polygon
    ]])

    tasks = processImages(geometry, startDate1, startDate2, datePaddingpre, datePaddingpost,threshValue)
    print("\n\n tasks",tasks)
    if tasks:      
        # Assign the computed images to the global variables
        dprbi_D1_aoi = tasks["dprbi_D1_aoi"]
        dprbi_D2_aoi = tasks["dprbi_D2_aoi"]
        change_f1 = tasks["change_f1"]
        dprbi_d1_uri = tasks["dprbi_d1_uri"]
        dprbi_d2_uri = tasks["dprbi_d2_uri"]
        change_f1_uri = tasks["change_f1_uri"]
        return jsonify({'dprbi_d1_uri': dprbi_d1_uri,
        'dprbi_d2_uri': dprbi_d2_uri,
        'change_f1_uri': change_f1_uri,
        'done':True
        })
    return jsonify({'download_url':'This', 'done':False})
      
    # return jsonify({'metadata':result, 'thumb_url':thumb_url, 'tile_url':tile_url})


if __name__ == '__main__':
    app.run(debug=True)