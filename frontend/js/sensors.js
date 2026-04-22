import CONFIG from "./config.js"

let sensors = {}


// =======================================
// AUTO-INIT ON PAGE LOAD
// =======================================

document.addEventListener("DOMContentLoaded", () => {
    loadSensors()
})


// =======================================
// FETCH ALL SENSORS
// =======================================

export async function loadSensors(){

try{

const res = await fetch(
CONFIG.API_BASE_URL + CONFIG.ENDPOINTS.SENSORS
)

const data = await res.json()

const sensorList = data.data || data

sensorList.forEach(sensor=>{
sensors[sensor.sensorId] = sensor
})

renderSensors()

}catch(err){

console.error("Error loading sensors:",err)

}

}



// =======================================
// RENDER — supports both card list and table
// =======================================

export function renderSensors() {

    // Card view
    const container = document.getElementById("sensorList")
    if (container) {
        container.innerHTML = ""
        Object.values(sensors).forEach(sensor => {
            let cls = "safe"
            if (sensor.status === "Warning") cls = "warning"
            if (sensor.status === "Danger")  cls = "danger"

            container.innerHTML += `
                <div class="sensor-card ${cls}">
                    <h3>${sensor.sensorId}</h3>
                    <p>Status: <span class="${cls}">${sensor.status}</span></p>
                    <p>Water: ${sensor.waterLevel ?? "N/A"} cm</p>
                    <p>Gas: ${sensor.gasLevel ?? "N/A"} ppm</p>
                    <p>Temp: ${sensor.temperature ?? "N/A"}°C | Humidity: ${sensor.humidity ?? "N/A"}%</p>
                    <p>Lid: ${sensor.lidStatus ?? "Unknown"}</p>
                    <p style="font-size:12px;color:#999;">Updated: ${sensor.lastUpdated ? new Date(sensor.lastUpdated).toLocaleTimeString() : "N/A"}</p>
                </div>
            `
        })
    }

    // Table view
    const tbody = document.getElementById("sensorTable")
    if (tbody) {
        tbody.innerHTML = ""
        const list = Object.values(sensors)
        if (list.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" style="text-align:center;color:#888;">No sensors found</td></tr>`
            return
        }
        list.forEach(sensor => {
            let color = "#2ecc71"
            if (sensor.status === "Warning") color = "#f39c12"
            if (sensor.status === "Danger")  color = "#e74c3c"

            tbody.innerHTML += `
                <tr>
                    <td><strong>${sensor.sensorId}</strong></td>
                    <td>${sensor.waterLevel ?? "N/A"} cm</td>
                    <td>${sensor.gasLevel ?? "N/A"} ppm</td>
                    <td>${sensor.temperature ?? "N/A"}°C</td>
                    <td>${sensor.humidity ?? "N/A"}%</td>
                    <td><span style="color:${color};font-weight:bold;">${sensor.status}</span><br><small>${sensor.lidStatus}</small></td>
                </tr>
            `
        })
    }

}



// =======================================
// UPDATE SINGLE SENSOR (REALTIME)
// =======================================

export function updateSensor(sensor){

if(!sensor || !sensor.sensorId) return

sensors[sensor.sensorId] = sensor

renderSensors()

}



// =======================================
// FILTER SENSORS BY STATUS
// =======================================

export function filterSensors(status){

const container = document.getElementById("sensorList")

if(!container) return

container.innerHTML=""

Object.values(sensors)
.filter(sensor=>sensor.status === status)
.forEach(sensor=>{

container.innerHTML += `

<div class="sensor-card">

<h3>${sensor.sensorId}</h3>

<p>Status: ${sensor.status}</p>

<p>Water: ${sensor.waterLevel}</p>
<p>Gas: ${sensor.gasLevel}</p>

</div>

`

})

}