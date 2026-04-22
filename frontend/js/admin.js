import { apiGet, apiRequest } from "./api.js";
import CONFIG from "./config.js";

const socket = io(CONFIG.SOCKET_URL);

let complaints = [];

document.addEventListener("DOMContentLoaded", async () => {
  await loadComplaints();
});

async function loadComplaints() {
  try {
    const data = await apiGet("/complaints");
    complaints = data || [];
    updateStats();
    renderTable();
  } catch (err) {
    console.error("Error:", err);
  }
}

socket.on("complaintCreated", (complaint) => {
  complaints.push(complaint);
  updateStats();
  renderTable();
});

socket.on("complaintUpdated", (updated) => {
  const index = complaints.findIndex((c) => c._id === updated._id);

  if (index !== -1) {
    complaints[index] = updated;
  }

  updateStats();
  renderTable();
});

function updateStats() {
  let total = complaints.length;
  let pending = 0;
  let progress = 0;
  let resolved = 0;

  complaints.forEach((c) => {
    if (c.status === "Pending") pending++;
    else if (c.status === "In Progress") progress++;
    else if (c.status === "Resolved") resolved++;
  });

  document.getElementById("totalComplaints").innerText = total;
  document.getElementById("pendingComplaints").innerText = pending;
  document.getElementById("progressComplaints").innerText = progress;
  document.getElementById("resolvedComplaints").innerText = resolved;
}

function renderTable() {
  const table = document.getElementById("complaintTable");

  table.innerHTML = "";

  if (complaints.length === 0) {
    table.innerHTML = `<tr><td colspan="5" style="text-align:center;color:#888;">No complaints found</td></tr>`;
    return;
  }

  complaints.forEach((c) => {
    const lat = c.location?.latitude || "-";
    const lng = c.location?.longitude || "-";
    const addr = c.location?.address || "";
    const loc = addr || (lat !== "-" ? `${lat}, ${lng}` : "N/A");
    const mediaUrl = c.mediaUrl ? `${CONFIG.SOCKET_URL}${c.mediaUrl}` : "";
    const media = mediaUrl ? `<a href="${mediaUrl}" target="_blank">View</a>` : "";

    table.innerHTML += `
      <tr>
        <td>${c._id.slice(-6).toUpperCase()}</td>
        <td>${c.userName || c.userEmail || "N/A"} ${media}</td>
        <td>${c.title}<br><small style="color:#888">${loc}</small></td>
        <td>
          <select onchange="updateStatus('${c._id}', this.value)">
            <option ${c.status === "Pending" ? "selected" : ""}>Pending</option>
            <option ${c.status === "In Progress" ? "selected" : ""}>In Progress</option>
            <option ${c.status === "Resolved" ? "selected" : ""}>Resolved</option>
          </select>
        </td>
        <td>
          <button onclick="focusLocation(${lat}, ${lng})" ${lat === "-" ? "disabled" : ""}>
            View
          </button>
        </td>
      </tr>
    `;
  });
}

window.updateStatus = async function(id, status) {
  try {
    await apiRequest(`/complaints/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status })
    });

    const complaint = complaints.find((c) => c._id === id);
    if (complaint) complaint.status = status;

    updateStats();
    renderTable();
  } catch (err) {
    alert("Failed to update status");
  }
};

window.focusLocation = function(lat, lng) {
  if (!lat || !lng) {
    alert("No location available");
    return;
  }

  alert(`Location: ${lat}, ${lng}`);
};
