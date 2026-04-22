import { updateCharts } from "./charts.js"
import CONFIG from "./config.js"

let socket
let initialized = false
let activeAlerts = {}

export function initSocket(){

if(initialized) return
initialized = true

socket = io(CONFIG.SOCKET_URL,{
reconnection:true,
reconnectionAttempts:Infinity,
reconnectionDelay:2000
})


// ============================
// CONNECTION EVENTS
// ============================

socket.on("connect",()=>{
console.log("✅ Socket connected:",socket.id)
})

socket.on("disconnect",()=>{
console.log("❌ Socket disconnected")
})

socket.on("connect_error",(err)=>{
console.error("⚠ Socket connection error:",err.message)
})


// ============================
// NEW COMPLAINT EVENT
// ============================

socket.on("new-complaint",(data)=>{

console.log("📢 New complaint:",data)

document.dispatchEvent(
new CustomEvent("newComplaint",{detail:data})
)

})


// ============================
// SENSOR UPDATE EVENT
// ============================

socket.on("sensorUpdate",(sensor)=>{

console.log("📡 Sensor update:",sensor)

dispatchSensorUpdate(sensor)

updateCharts(sensor)

if(sensor.status === "Danger"){
showAlert(sensor)
}

})

}



// ============================
// DISPATCH SENSOR UPDATE
// ============================

function dispatchSensorUpdate(sensor){

document.dispatchEvent(
new CustomEvent("sensorUpdate",{detail:sensor})
)

}



// ============================
// ALERT SYSTEM
// ============================

function showAlert(sensor){

const id = sensor.sensorId

// prevent duplicate alerts
if(activeAlerts[id]) return

let alertBox = document.getElementById("alertBox")

if(!alertBox){

alertBox = document.createElement("div")
alertBox.id = "alertBox"

alertBox.style.position = "fixed"
alertBox.style.top = "20px"
alertBox.style.right = "20px"
alertBox.style.width = "300px"
alertBox.style.zIndex = "9999"

document.body.appendChild(alertBox)

}

const alert = document.createElement("div")

alert.style.background = "#e74c3c"
alert.style.color = "white"
alert.style.padding = "14px"
alert.style.marginBottom = "10px"
alert.style.borderRadius = "6px"
alert.style.boxShadow = "0 4px 10px rgba(0,0,0,0.3)"
alert.style.fontSize = "14px"

alert.innerHTML = `
<strong>⚠ DANGER ALERT</strong><br>
Sensor: ${sensor.sensorId}<br>
Gas: ${sensor.gasLevel}<br>
Water: ${sensor.waterLevel}<br>
Temp: ${sensor.temperature}°C<br>
Lid: ${sensor.lidStatus}
`

alertBox.appendChild(alert)

activeAlerts[id] = true

setTimeout(()=>{

alert.remove()
delete activeAlerts[id]

},6000)

}



// ============================
// GET SOCKET INSTANCE
// ============================

export function getSocket(){
return socket
}