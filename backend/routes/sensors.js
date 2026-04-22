const express = require("express")
const router = express.Router()

const {
  createSensor,
  getSensors,
  getSensor,
  updateSensorReading,
  deleteSensor
} = require("../controllers/sensorController")
const { protect, authorize, requireSensorDevice } = require("../middleware/auth")


// ============================================
// CREATE SENSOR
// ============================================
router.post("/", requireSensorDevice, createSensor)


// ============================================
// GET ALL SENSORS
// ============================================
router.get("/", getSensors)


// ============================================
// GET SINGLE SENSOR
// ============================================
router.get("/:id", getSensor)


// ============================================
// UPDATE SENSOR DATA (IoT Device)
// ============================================
router.post("/:id/reading", requireSensorDevice, updateSensorReading)


// ============================================
// DELETE SENSOR
// ============================================
router.delete("/:id", protect, authorize("Admin"), deleteSensor)


module.exports = router
