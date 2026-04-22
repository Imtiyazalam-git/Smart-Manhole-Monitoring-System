const { Server } = require("socket.io");

let io;

function initializeSocket(server){

    io = new Server(server,{
        cors:{
            origin:"*",
            methods:["GET","POST"]
        }
    });

    io.on("connection",(socket)=>{

        console.log("🔌 Client connected:",socket.id);

        socket.on("disconnect",()=>{
            console.log("❌ Client disconnected:",socket.id);
        });

    });

    console.log("⚡ Socket.IO initialized");

    return io;
}

// send sensor update to all dashboards
function emitSensorUpdate(sensor){

    if(!io){
        console.error("Socket.IO not initialized");
        return;
    }

    io.emit("sensorUpdate",sensor);
}

function getIO(){

    if(!io){
        throw new Error("Socket.io not initialized");
    }

    return io;
}

module.exports={
    initializeSocket,
    getIO,
    emitSensorUpdate
};