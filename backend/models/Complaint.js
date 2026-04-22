const mongoose = require("mongoose");

const complaintSchema = new mongoose.Schema({

complaintId:{
type:String,
unique:true
},

title:{
type:String,
required:true
},

description:String,

category:{
type:String,
enum:["Overflow","Blockage","Odor","Damage","Other"]
},

priority:{
type:String,
enum:["Low","Medium","High","Critical"],
default:"Medium"
},

status:{
type:String,
enum:["Pending","In Progress","Resolved"],
default:"Pending"
},

// 📍 LOCATION (UPDATED)
location:{
address:String,
latitude:Number,
longitude:Number
},

// 👤 USER INFO
userName:String,
userEmail:String,
userPhone:String,

// 👷 ASSIGNMENT
assignedTo:{
type:mongoose.Schema.Types.ObjectId,
ref:"User"
},

// 🎥 MEDIA SUPPORT (NEW)
mediaUrl:{
type:String
},

mediaType:{
type:String // image/jpeg, video/mp4
},

// 🖼 OPTIONAL: MULTIPLE FILES (future-ready)
mediaList:[
{
url:String,
type:String
}
],

},{timestamps:true});

module.exports = mongoose.model("Complaint", complaintSchema);