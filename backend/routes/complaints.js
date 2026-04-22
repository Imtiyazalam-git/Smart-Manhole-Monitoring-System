const express = require("express")

const router = express.Router()

const {

createComplaint,
getComplaints,
getComplaintById,
updateComplaintStatus,
deleteComplaint

} = require("../controllers/complaintController")

const upload = require("../middleware/upload")
const { protect, authorize } = require("../middleware/auth")

router.post("/", protect, authorize("Citizen","Worker","Admin"), upload.single("media"), createComplaint)

router.get("/", protect, authorize("Citizen","Worker","Admin"), getComplaints)

router.get("/:id", protect, authorize("Citizen","Worker","Admin"), getComplaintById)

router.patch("/:id/status", protect, authorize("Worker","Admin"), updateComplaintStatus)

router.delete("/:id", protect, authorize("Admin"), deleteComplaint)

module.exports = router
