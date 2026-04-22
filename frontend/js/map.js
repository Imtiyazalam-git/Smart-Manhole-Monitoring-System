const runtimeConfig = window.SMMS_RUNTIME_CONFIG || {
apiBaseUrl: "http://localhost:5000/api"
}

const API_SENSORS = `${runtimeConfig.apiBaseUrl}/sensors`
const API_COMPLAINTS = `${runtimeConfig.apiBaseUrl}/complaints`

const map = L.map("map").setView([28.6139,77.2090],12)

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{
attribution:"© OpenStreetMap"
}).addTo(map)

let sensorMarkers = {}
let complaintMarkers = {}
let blinkIntervals = {}



// ============================
// LOAD SENSORS
// ============================
async function loadSensors(){

try{

const res = await fetch(API_SENSORS)
const data = await res.json()

const sensors = data.data || data

sensors.forEach(updateSensorMarker)

autoFitMap()

}catch(err){
console.error("Error loading sensors:",err)
}

}



// ============================
// UPDATE SENSOR MARKER
// ============================
function updateSensorMarker(sensor){

if(!sensor.location) return

const lat = sensor.location.lat
const lng = sensor.location.lng

let color="green"

if(sensor.status==="Warning") color="orange"
if(sensor.status==="Danger") color="red"


// Update existing marker
if(sensorMarkers[sensor.sensorId]){

sensorMarkers[sensor.sensorId].setLatLng([lat,lng])
sensorMarkers[sensor.sensorId].setStyle({
color:color,
fillColor:color
})

}else{

const marker = L.circleMarker([lat,lng],{
radius:10,
color:color,
fillColor:color,
fillOpacity:0.9
}).addTo(map)

sensorMarkers[sensor.sensorId] = marker

}


// Update popup
sensorMarkers[sensor.sensorId].bindPopup(`
<b>Sensor ID:</b> ${sensor.sensorId}<br>
Water Level: ${sensor.waterLevel}<br>
Gas Level: ${sensor.gasLevel}<br>
Temperature: ${sensor.temperature}<br>
Status: ${sensor.status}<br>
Last Updated: ${sensor.lastUpdated || "N/A"}
`)


// Handle blinking for danger
if(sensor.status==="Danger"){
startBlink(sensor.sensorId)
}else{
stopBlink(sensor.sensorId)
}

}



// ============================
// BLINKING SYSTEM
// ============================
function startBlink(sensorId){

if(blinkIntervals[sensorId]) return

const marker = sensorMarkers[sensorId]

let visible = true

blinkIntervals[sensorId] = setInterval(()=>{

marker.setStyle({
opacity: visible ? 0.3 : 1
})

visible = !visible

},600)

}


function stopBlink(sensorId){

if(!blinkIntervals[sensorId]) return

clearInterval(blinkIntervals[sensorId])
delete blinkIntervals[sensorId]

sensorMarkers[sensorId].setStyle({opacity:1})

}



// ============================
// LOAD COMPLAINTS
// ============================
async function loadComplaints(){

try{

const res = await fetch(API_COMPLAINTS)
const complaints = await res.json()

complaints.forEach(c=>{

if(!c.location || !c.location.lat) return

const marker = L.marker([c.location.lat,c.location.lng]).addTo(map)

marker.bindPopup(`
<b>Complaint:</b> ${c.title}<br>
Priority: ${c.priority}<br>
Status: ${c.status}
`)

complaintMarkers[c._id] = marker

})

}catch(err){
console.error("Error loading complaints:",err)
}

}



// ============================
// AUTO FIT MAP
// ============================
function autoFitMap(){

const markers = Object.values(sensorMarkers)

if(markers.length === 0) return

const group = new L.featureGroup(markers)

map.fitBounds(group.getBounds(),{
padding:[40,40]
})

}



// ============================
// REAL-TIME SENSOR UPDATES
// ============================
document.addEventListener("sensorUpdate",(e)=>{
updateSensorMarker(e.detail)
})



// ============================
// INIT
// ============================
loadSensors()
loadComplaints()
