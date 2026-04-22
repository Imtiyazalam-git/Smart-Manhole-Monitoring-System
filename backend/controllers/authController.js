const jwt = require("jsonwebtoken")
const User = require("../models/User")

// REGISTER USER
exports.register = async (req,res)=>{

try{

const {name,email,password,phone} = req.body

const existingUser = await User.findOne({email})

if(existingUser){
return res.status(400).json({
message:"User already exists"
})
}

const user = new User({
name,
email,
password,
phone
})

await user.save()

res.status(201).json({
message:"User registered successfully"
})

}
catch(err){

res.status(500).json({
message:"Server error",
error:err.message
})

}

}

// LOGIN USER
exports.login = async (req,res)=>{

try{

const {email,password} = req.body

const user = await User.findOne({email})

if(!user){
return res.status(401).json({
message:"Invalid credentials"
})
}

const isMatch = await user.comparePassword(password)

if(!isMatch){
return res.status(401).json({
message:"Invalid credentials"
})
}

const token = jwt.sign(

{id:user._id,role:user.role},

process.env.JWT_SECRET,

{expiresIn:"7d"}

)

res.json({

token,

user:{
id:user._id,
name:user.name,
email:user.email,
role:user.role
}

})

}
catch(err){

res.status(500).json({
message:"Server error",
error:err.message
})

}

}

// CURRENT USER
exports.getCurrentUser = async (req,res)=>{

try{

const user = await User.findById(req.user.id).select("-password")

res.json(user)

}
catch(err){

res.status(500).json({
message:"Server error"
})

}

}
