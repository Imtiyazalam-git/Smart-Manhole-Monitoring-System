const mongoose = require("mongoose")

const sensorSchema = new mongoose.Schema({

sensorId:{
type:String,
required:true,
unique:true
},

manholeLocation:{
type:String
},

// MAP COORDINATES
location:{
lat:{
type:Number
},
lng:{
type:Number
}
},

distanceCm:{
type:Number,
default:0
},

waterLevel:{
type:Number,
default:0
},

gasLevel:{
type:Number,
default:0
},

mq135Value:{
type:Number,
default:0
},

mq2Value:{
type:Number,
default:0
},

temperature:{
type:Number,
default:0
},

humidity:{
type:Number,
default:0
},

gpsValid:{
type:Boolean,
default:false
},

lidStatus:{
type:String,
enum:["Open","Closed"],
default:"Closed"
},

status:{
type:String,
enum:["Safe","Warning","Danger"],
default:"Safe"
},

deviceAlerts:{
type:[String],
default:[]
},

lastUpdated:{
type:Date,
default:Date.now
}

},{timestamps:true})

module.exports = mongoose.model("Sensor",sensorSchema)
