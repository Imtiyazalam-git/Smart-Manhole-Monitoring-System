let waterChart, gasChart, tempChart;

export function initCharts() {

const ctx1 = document.getElementById("waterChart");
const ctx2 = document.getElementById("gasChart");
const ctx3 = document.getElementById("tempChart");

waterChart = new Chart(ctx1, {
type: "line",
data: {
labels: [],
datasets: [{
label: "Water Level",
data: []
}]
}
});

gasChart = new Chart(ctx2, {
type: "line",
data: {
labels: [],
datasets: [{
label: "Gas Level",
data: []
}]
}
});

tempChart = new Chart(ctx3, {
type: "line",
data: {
labels: [],
datasets: [{
label: "Temperature",
data: []
}]
}
});

}


export function updateCharts(sensor) {

const time = new Date().toLocaleTimeString();

function update(chart, value) {
chart.data.labels.push(time);
chart.data.datasets[0].data.push(value);

if(chart.data.labels.length > 10){
chart.data.labels.shift();
chart.data.datasets[0].data.shift();
}

chart.update();
}

update(waterChart, sensor.waterLevel);
update(gasChart, sensor.gasLevel);
update(tempChart, sensor.temperature);

}