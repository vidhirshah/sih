// Initialize map panels
var mapPanel1 = ui.Map();
var mapPanel2 = ui.Map();
var mapPanel3 = ui.Map();

// Synchronize extents between the maps
var linker = ui.Map.Linker([mapPanel1, mapPanel2, mapPanel3]);

// Create date input boxes
var dateInput1 = ui.Textbox({
  value: '2017-01-01',
  placeholder: 'Enter Start Date',
  style: {stretch: 'horizontal'}
});

var dateInput2 = ui.Textbox({
  value: '2020-01-01',
  placeholder: 'Enter Start Date',
  style: {stretch: 'horizontal'}
});

// Create slider
var slider = ui.Slider({
  min: 3,
  max: 9,
  value: 6,
  step: 0.1,
  style: {stretch: 'horizontal',backgroundColor: '#f0f8ff'}
});

// Add titles for each panel
mapPanel1.add(ui.Label('Before', {position: 'top-center', fontSize: '16px', fontWeight: 'bold'}));
mapPanel2.add(ui.Label('After', {position: 'top-center', fontSize: '16px', fontWeight: 'bold'}));
mapPanel3.add(ui.Label('Change', {position: 'top-center', fontSize: '16px', fontWeight: 'bold'}));

// Add input panels
var inputPanel1 = ui.Panel([ui.Label('Panel 1 Start Date'), dateInput1], null, {height: '170px', backgroundColor: '#f0f8ff'});
var inputPanel2 = ui.Panel([ui.Label('Panel 2 Start Date'), dateInput2], null, {height: '170px', backgroundColor: '#f0f8ff'});

// Global variable to store results
var analysisResults = {before: null, after: null, change: null};

// Add Run Analysis Button
var runAnalysisButton = ui.Button({
  label: 'Run Analysis',
  style: {stretch: 'horizontal', backgroundColor: '#0073e6', color: 'black'},
  onClick: function() {
    var startDate1 = dateInput1.getValue();
    var startDate2 = dateInput2.getValue();
    var geometry = mapPanel1.drawingTools().layers().length() > 0
      ? mapPanel1.drawingTools().layers().get(0).getEeObject()
      : null;

    if (!geometry) {
      print('Error', 'Please draw an AOI on the "Before" panel.', false);
      return;
    }
    if (!startDate1 || !startDate2) {
      print('Error', 'Please enter valid start dates in both input fields.', false);
      return;
    }

    try {
      var beforeEndDate = ee.Date(startDate1).advance(1, 'month');
      var afterEndDate = ee.Date(startDate2).advance(1, 'month');
      var s1Collection = ee.ImageCollection('COPERNICUS/S1_GRD')
        .filterBounds(geometry)
        .filter(ee.Filter.eq('instrumentMode', 'IW')).select('VV');

      var beforeImage = s1Collection
        .filterDate(startDate1, beforeEndDate)
        .mean()
        .clip(geometry);

      var afterImage = s1Collection
        .filterDate(startDate2, afterEndDate)
        .mean()
        .clip(geometry);

      var changeImage = beforeImage.subtract(afterImage);

      analysisResults.before = beforeImage;
      analysisResults.after = afterImage;
      analysisResults.change = changeImage;

      mapPanel1.clear();
      mapPanel2.clear();
      mapPanel3.clear();

      mapPanel1.addLayer(beforeImage, {min: -20, max: 0}, 'Before Image');
      mapPanel2.addLayer(afterImage, {min: -20, max: 0}, 'After Image');
      mapPanel3.addLayer(changeImage, {min: -20, max: 0}, 'Change Image');

      print('Analysis complete!');
    } catch (err) {
      print('Error', 'An error occurred: ' + err.message, false);
    }
  }
});

// Checkboxes for selecting export options
var beforeCheckbox = ui.Checkbox('Before Image');
var afterCheckbox = ui.Checkbox('After Image');
var changeCheckbox = ui.Checkbox('Change Image');
var changeVectorCheckbox = ui.Checkbox('Change Vector');

// Add "Download Options" label above the checkboxes
var downloadOptionsLabel = ui.Label('Download Options', {fontWeight: 'bold', fontSize: '14px',backgroundColor: '#f0f8ff'});

// Add download button below the checkboxes
var downloadButton = ui.Button({
  label: 'Download Images',
  style: {stretch: 'horizontal', backgroundColor: '#28a745', color: 'black'},
  onClick: function() {
    var beforeSelected = beforeCheckbox.getValue();
    var afterSelected = afterCheckbox.getValue();
    var changeSelected = changeCheckbox.getValue();

    if (!beforeSelected && !afterSelected && !changeSelected) {
      ui.alert('None selected', 'Please select at least one image to export.', false);
      return;
    }

    if (beforeSelected && analysisResults.before) {
      exportToDrive(analysisResults.before, 'Before Image');
    }
    if (afterSelected && analysisResults.after) {
      exportToDrive(analysisResults.after, 'After Image');
    }
    if (changeSelected && analysisResults.change) {
      exportToDrive(analysisResults.change, 'Change Image');
    }
  }
});

// Inspector Panel with a Checkbox
var inspectorCheckbox = ui.Checkbox('Inspector');
var inspectorPanel = ui.Panel([], null, {height: '95px',backgroundColor: '#f0f8ff'});
inspectorPanel.style().set('shown', false);
inspectorCheckbox.onChange(function(checked) {
  inspectorPanel.style().set('shown', checked);
});



// Updated slider and checkbox panel
var sliderVerticalPanel = ui.Panel([
  ui.Label('Adjust dB (3 to 9)', {fontWeight: 'bold',backgroundColor: '#f0f8ff'}), slider, 
  runAnalysisButton], 
  ui.Panel.Layout.flow('vertical'), {width: '200px', padding: '10px',backgroundColor: '#f0f8ff'});

var checkboxPanel = ui.Panel([
  downloadOptionsLabel,
  beforeCheckbox, 
  afterCheckbox, 
  changeCheckbox, 
  changeVectorCheckbox,
  downloadButton], 
  ui.Panel.Layout.flow('vertical'), {width: '200px', height: '130px', padding: '5px',backgroundColor: '#f0f8ff'});

var inspectorWrapperPanel = ui.Panel([
  inspectorCheckbox, 
  inspectorPanel
], ui.Panel.Layout.flow('vertical'), {width: '200px', padding: '10px',backgroundColor: '#f0f8ff'});

var sliderPanel = ui.Panel([
  sliderVerticalPanel, 
  inspectorWrapperPanel, checkboxPanel
], ui.Panel.Layout.flow('horizontal'), {height: '170px', padding: '10px', backgroundColor: '#f0f8ff'});


// Panels for each map and controls
var fullPanel1 = ui.Panel([mapPanel1, inputPanel1], ui.Panel.Layout.flow('vertical'), {stretch: 'both',border: '2px solid #0077B6'});
var fullPanel2 = ui.Panel([mapPanel2, inputPanel2], ui.Panel.Layout.flow('vertical'), {stretch: 'both',border: '2px solid #0077B6'});
var fullPanel3 = ui.Panel([mapPanel3, sliderPanel], ui.Panel.Layout.flow('vertical'), {stretch: 'both',border: '2px solid #0077B6'});

// Main panel layout
var mainPanel = ui.Panel([fullPanel1, fullPanel2, fullPanel3], ui.Panel.Layout.flow('horizontal'), {stretch: 'both'});

// Set the main UI
ui.root.clear();
ui.root.add(mainPanel);

// Add the Geometry Input Tool to the first panel
var drawingTools = mapPanel1.drawingTools();
drawingTools.setShown(true);
drawingTools.onDraw(function(geometry) {
  print('Drawn Geometry:', geometry);
});

// Function to export selected images to Drive
function exportToDrive(image, imageName) {
  Export.image.toDrive({
    image: image,
    description: imageName,
    scale: 30,
    region: image.geometry(),
    fileFormat: 'GeoTIFF'
  });
  print('Exporting ' + imageName + ' to Google Drive...');
}
