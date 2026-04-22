const { getIO } = require("../utils/socket")
const Sensor = require("../models/Sensor")
const { predictRisk } = require("../utils/predictRisk")

const DEFAULT_MANHOLE_DEPTH_CM = 150
const MQ2_WARNING_LEVEL = 500
const MQ2_DANGER_LEVEL = 550
const MQ135_WARNING_LEVEL = 400
const MQ135_DANGER_LEVEL = 450

const toFiniteNumber = (value) => {

if(value === null || value === undefined || value === ""){
return undefined
}

const parsed = Number(value)

return Number.isFinite(parsed) ? parsed : undefined

}

const toLocation = (value) => {

if(!value || typeof value !== "object"){
return undefined
}

const lat = toFiniteNumber(value.lat)
const lng = toFiniteNumber(value.lng)

if(lat === undefined || lng === undefined){
return undefined
}

return { lat, lng }

}

const toLidStatus = (value) => {

if(value === "Open" || value === "Closed"){
return value
}

return undefined

}

const toAlerts = (value) => {

if(!Array.isArray(value)){
return undefined
}

return value
.map(item => String(item).trim())
.filter(Boolean)

}

const scaleGasLevel = (value, warningLevel, dangerLevel) => {

const reading = toFiniteNumber(value)

if(reading === undefined || reading <= 0){
return 0
}

if(reading < warningLevel){
return Math.round((reading / warningLevel) * 19)
}

if(reading < dangerLevel){
const ratio = (reading - warningLevel) / Math.max(1, dangerLevel - warningLevel)
return 20 + Math.round(ratio * 19)
}

const capped = Math.min(reading, dangerLevel + 200)
const ratio = (capped - dangerLevel) / 200

return 40 + Math.round(ratio * 20)

}

const resolveGasLevel = (body, sensor) => {

const explicitGasLevel = toFiniteNumber(body.gasLevel)

if(explicitGasLevel !== undefined){
return explicitGasLevel
}

const mq2Value = body.mq2Value !== undefined ? body.mq2Value : sensor.mq2Value
const mq135Value = body.mq135Value !== undefined ? body.mq135Value : sensor.mq135Value

return Math.max(
scaleGasLevel(mq2Value, MQ2_WARNING_LEVEL, MQ2_DANGER_LEVEL),
scaleGasLevel(mq135Value, MQ135_WARNING_LEVEL, MQ135_DANGER_LEVEL)
)

}

const resolveWaterLevel = (body, sensor) => {

const explicitWaterLevel = toFiniteNumber(body.waterLevel)

if(explicitWaterLevel !== undefined){
return explicitWaterLevel
}

const distanceCm = body.distanceCm !== undefined ? body.distanceCm : sensor.distanceCm
const parsedDistance = toFiniteNumber(distanceCm)

if(parsedDistance === undefined){
return sensor.waterLevel
}

const maxDepthCm = toFiniteNumber(body.maxDepthCm) ?? DEFAULT_MANHOLE_DEPTH_CM

return Math.max(0, Math.round((maxDepthCm - parsedDistance) * 100) / 100)

}

// ============================================
// CREATE SENSOR
// ============================================
exports.createSensor = async (req,res)=>{

try{

const sensor = new Sensor(req.body)

await sensor.save()

// notify dashboard
getIO().emit("sensorUpdate", sensor)

res.status(201).json({
message:"Sensor created successfully",
data:sensor
})

}catch(err){

res.status(500).json({
message:"Error creating sensor",
error:err.message
})

}

}



// ============================================
// GET ALL SENSORS
// ============================================
exports.getSensors = async (req,res)=>{

try{

const sensors = await Sensor.find().sort({createdAt:-1})

res.json({
count:sensors.length,
data:sensors
})

}catch(err){

res.status(500).json({
message:"Error fetching sensors",
error:err.message
})

}

}



// ============================================
// GET SINGLE SENSOR
// ============================================
exports.getSensor = async (req,res)=>{

try{

const sensor = await Sensor.findOne({ sensorId:req.params.id })

if(!sensor){
return res.status(404).json({
message:"Sensor not found"
})
}

res.json(sensor)

}catch(err){

res.status(500).json({
message:"Error fetching sensor",
error:err.message
})

}

}



// ============================================
// UPDATE SENSOR READING (FROM ESP32)
// ============================================
exports.updateSensorReading = async (req,res)=>{

try{

const sensorId = req.params.id

let sensor = await Sensor.findOne({ sensorId:sensorId })
const sensorCreated = !sensor

if(!sensor){
sensor = new Sensor({
sensorId,
manholeLocation:req.body.manholeLocation || sensorId
})
}


// update sensor values
sensor.waterLevel = resolveWaterLevel(req.body, sensor)
sensor.gasLevel = resolveGasLevel(req.body, sensor)

const temperature = toFiniteNumber(req.body.temperature)
if(temperature !== undefined){
sensor.temperature = temperature
}

const humidity = toFiniteNumber(req.body.humidity)
if(humidity !== undefined){
sensor.humidity = humidity
}

const lidStatus = toLidStatus(req.body.lidStatus)
if(lidStatus){
sensor.lidStatus = lidStatus
}

const distanceCm = toFiniteNumber(req.body.distanceCm)
if(distanceCm !== undefined){
sensor.distanceCm = distanceCm
}

const mq135Value = toFiniteNumber(req.body.mq135Value)
if(mq135Value !== undefined){
sensor.mq135Value = mq135Value
}

const mq2Value = toFiniteNumber(req.body.mq2Value)
if(mq2Value !== undefined){
sensor.mq2Value = mq2Value
}

if(typeof req.body.gpsValid === "boolean"){
sensor.gpsValid = req.body.gpsValid
}

if(req.body.manholeLocation){
sensor.manholeLocation = req.body.manholeLocation
}


// update GPS location
const location = toLocation(req.body.location)
if(location){
sensor.location = location
}

const deviceAlerts = toAlerts(req.body.deviceAlerts || req.body.alerts)
if(deviceAlerts){
sensor.deviceAlerts = deviceAlerts
}


// run risk prediction
const result = predictRisk(sensor)

sensor.status = result.status
sensor.lastUpdated = new Date()

await sensor.save()


// 🔴 VERY IMPORTANT
// send update to dashboard
getIO().emit("sensorUpdate", sensor)


res.status(sensorCreated ? 201 : 200).json({
message:sensorCreated ? "Sensor created and updated successfully" : "Sensor updated successfully",
sensor,
alerts: [...new Set([...(sensor.deviceAlerts || []), ...result.alerts])]
})

}catch(err){

res.status(500).json({
message:"Error updating sensor",
error:err.message
})

}

}



// ============================================
// DELETE SENSOR
// ============================================
exports.deleteSensor = async (req,res)=>{

try{

const sensor = await Sensor.findOneAndDelete({ sensorId:req.params.id })

if(!sensor){
return res.status(404).json({
message:"Sensor not found"
})
}

res.json({
message:"Sensor deleted successfully"
})

}catch(err){

res.status(500).json({
message:"Error deleting sensor",
error:err.message
})

}

}
