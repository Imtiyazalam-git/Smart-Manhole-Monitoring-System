exports.predictRisk = (sensor) => {

let status = "Safe"
let alerts = []

// =========================
// WATER LEVEL CHECK
// =========================
if(sensor.waterLevel >= 80){
alerts.push("High Water Level")
status = "Warning"
}

if(sensor.waterLevel >= 120){
alerts.push("Manhole Overflow Risk")
status = "Danger"
}


// =========================
// GAS LEVEL CHECK
// =========================
if(sensor.gasLevel >= 20){
alerts.push("Gas Level Rising")
if(status !== "Danger") status = "Warning"
}

if(sensor.gasLevel >= 40){
alerts.push("Toxic Gas Detected")
status = "Danger"
}


// =========================
// TEMPERATURE CHECK
// =========================
if(sensor.temperature >= 45){
alerts.push("High Temperature")
if(status !== "Danger") status = "Warning"
}


// =========================
// LID STATUS CHECK
// =========================
if(sensor.lidStatus === "Open"){
alerts.push("Manhole Lid Open")
status = "Danger"
}


// =========================
// COMBINED RISK CHECK
// =========================
if(sensor.gasLevel > 30 && sensor.waterLevel > 100){
alerts.push("Explosion Risk (Gas + Water)")
status = "Danger"
}


return {
status,
alerts
}

}