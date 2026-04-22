require("dotenv").config()

const express = require("express")
const cors = require("cors")
const http = require("http")
const path = require("path")
const fs = require("fs")

// Database
const connectDB = require("./config/db")

// Routes
const authRoutes = require("./routes/auth")
const complaintRoutes = require("./routes/complaints")
const sensorRoutes = require("./routes/sensors")

// Socket
const { initializeSocket } = require("./utils/socket")

const app = express()

// Create HTTP server
const server = http.createServer(app)

// Initialize Socket.io
initializeSocket(server)

// Connect Database
connectDB()

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))

// Serve uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")))

// API Routes
app.use("/api/auth", authRoutes)
app.use("/api/complaints", complaintRoutes)
app.use("/api/sensors", sensorRoutes)

const frontendPath = path.resolve(__dirname, "../frontend")
const hasFrontend = fs.existsSync(frontendPath)

if (hasFrontend) {
    app.use(express.static(frontendPath))
}

// Health check (useful for deployment)
app.get("/health", (req, res) => {
    res.json({
        status: "OK",
        message: "Server is healthy",
        time: new Date()
    })
})

// Root route
app.get("/", (req, res) => {
    if (hasFrontend) {
        return res.sendFile(path.join(frontendPath, "index.html"))
    }

    res.send("Smart Manhole Backend Running")
})

// 404 handler
app.use((req,res)=>{
    res.status(404).json({
        message:"Route not found"
    })
})

const PORT = process.env.PORT || 5000

server.listen(PORT,"0.0.0.0",()=>{
    console.log("==============================")
    console.log("🚀 Smart Manhole Server Started")
    console.log("📍 Port:", PORT)
    console.log("🌐 Local: http://localhost:" + PORT)
    console.log("🌐 Network: http://192.168.1.13:" + PORT)
    console.log("==============================")
})
