import CONFIG from "./config.js";

// Multiple simulated sensors with Gorakhpur-area coordinates
const SENSORS = [
    { id: "SENSOR001", location: { lat: 26.7606, lng: 83.3732 } },
    { id: "SENSOR002", location: { lat: 26.7883, lng: 83.3617 } },
    { id: "SENSOR003", location: { lat: 26.7521, lng: 83.3891 } }
];

function random(min, max) {
    return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}

async function sendReading(sensor) {

    const payload = {
        waterLevel:  random(10, 150),
        gasLevel:    random(5, 60),
        temperature: random(20, 55),
        humidity:    random(40, 90),
        lidStatus:   Math.random() > 0.9 ? "Open" : "Closed",
        location:    sensor.location
    };

    try {

        const res = await fetch(
            `${CONFIG.API_BASE_URL}/sensors/${sensor.id}/reading`,
            {
                method:  "POST",
                headers: { "Content-Type": "application/json" },
                body:    JSON.stringify(payload)
            }
        );

        const result = await res.json();

        console.log(
            `[${sensor.id}] Status: ${result.sensor?.status || "?"} | Alerts: ${result.alerts?.join(", ") || "None"}`
        );

    } catch (e) {
        console.error(`[${sensor.id}] Error:`, e.message);
    }

}

function simulateAll() {
    SENSORS.forEach(s => sendReading(s));
}

// Send immediately then every 5 seconds
simulateAll();
setInterval(simulateAll, 5000);

console.log("🔄 Sensor Simulator running — 3 sensors active");
