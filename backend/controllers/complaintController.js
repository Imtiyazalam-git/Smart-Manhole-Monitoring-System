const Complaint = require("../models/Complaint")
const { getIO } = require("../utils/socket")

// CREATE COMPLAINT
exports.createComplaint = async (req, res) => {

try {

const {
    title, description, category, priority,
    lat, lng, address,
    userName, userEmail, userPhone
} = req.body

const complaintData = {
    title,
    description,
    category: category || "Other",
    priority: priority || "Medium",
    location: {
        address: address || "",
        latitude: parseFloat(lat) || 0,
        longitude: parseFloat(lng) || 0
    },
    userName,
    userEmail,
    userPhone
}

if (req.file) {
    complaintData.mediaUrl = "/uploads/" + req.file.filename
    complaintData.mediaType = req.file.mimetype
}

const complaint = new Complaint(complaintData)

await complaint.save()

try { getIO().emit("complaintCreated", complaint) } catch(e) {}

res.status(201).json({
    message: "Complaint created successfully",
    data: complaint
})

} catch(err) {

res.status(500).json({
    message: "Error creating complaint",
    error: err.message
})

}

}

// GET ALL COMPLAINTS
exports.getComplaints = async (req,res)=>{

try{

const complaints = await Complaint.find()
.sort({createdAt:-1})

res.json(complaints)

}
catch(err){

res.status(500).json({
message:"Error fetching complaints"
})

}

}

// GET SINGLE COMPLAINT
exports.getComplaintById = async (req,res)=>{

try{

const complaint = await Complaint.findById(req.params.id)

if(!complaint){
return res.status(404).json({
message:"Complaint not found"
})
}

res.json(complaint)

}
catch(err){

res.status(500).json({
message:"Error fetching complaint"
})

}

}

// UPDATE STATUS
exports.updateComplaintStatus = async (req, res) => {

try {

const complaint = await Complaint.findById(req.params.id)

if (!complaint) {
    return res.status(404).json({
        message: "Complaint not found"
    })
}

complaint.status = req.body.status

await complaint.save()

try { getIO().emit("complaintUpdated", complaint) } catch(e) {}

res.json({
    message: "Status updated",
    data: complaint
})

} catch(err) {

res.status(500).json({
    message: "Error updating status"
})

}

}

// DELETE COMPLAINT
exports.deleteComplaint = async (req,res)=>{

try{

await Complaint.findByIdAndDelete(req.params.id)

res.json({
message:"Complaint deleted"
})

}
catch(err){

res.status(500).json({
message:"Error deleting complaint"
})

}

}
