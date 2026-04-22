const jwt = require("jsonwebtoken")

exports.protect = (req,res,next)=>{

let token

if(
req.headers.authorization &&
req.headers.authorization.startsWith("Bearer")
){

token = req.headers.authorization.split(" ")[1]

}

if(!token){

return res.status(401).json({
message:"Not authorized"
})

}

try{

const decoded = jwt.verify(token,process.env.JWT_SECRET)

req.user = decoded

next()

}
catch(err){

res.status(401).json({
message:"Invalid token"
})

}

}

exports.authorize = (...roles) => {

return (req,res,next) => {

if(!req.user){
return res.status(401).json({
message:"Not authorized"
})
}

if(!roles.includes(req.user.role)){
return res.status(403).json({
message:"Forbidden"
})
}

next()

}

}

exports.requireSensorDevice = (req,res,next) => {

const deviceKey = req.headers["x-device-key"]

if(!process.env.SENSOR_DEVICE_KEY){
return res.status(500).json({
message:"Sensor device key is not configured"
})
}

if(deviceKey !== process.env.SENSOR_DEVICE_KEY){
return res.status(401).json({
message:"Invalid device key"
})
}

next()

}
