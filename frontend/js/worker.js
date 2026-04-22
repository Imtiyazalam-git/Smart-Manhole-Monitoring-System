import { apiGet, apiRequest } from "./api.js";
import { checkAuth, checkRole } from "./auth.js";

checkAuth();
checkRole("Worker");

let complaints = [];


// ==============================
// INIT
// ==============================

document.addEventListener("DOMContentLoaded", async () => {
    await loadComplaints();
});


// ==============================
// LOAD COMPLAINTS
// ==============================

async function loadComplaints() {

    try {

        const data = await apiGet("/complaints");

        complaints = (data || []).filter(c =>
            c.status === "Pending" || c.status === "In Progress"
        );

        renderTable();

    } catch (err) {
        console.error("Error loading complaints:", err);
        document.getElementById("workerComplaints").innerHTML =
            `<tr><td colspan="4" style="text-align:center;color:red;">Failed to load complaints</td></tr>`;
    }

}


// ==============================
// RENDER TABLE
// ==============================

function renderTable() {

    const tbody = document.getElementById("workerComplaints");
    if (!tbody) return;

    tbody.innerHTML = "";

    if (complaints.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" style="text-align:center;color:#888;">No active complaints assigned</td></tr>`;
        return;
    }

    complaints.forEach(c => {

        const loc = c.location?.address ||
            (c.location?.latitude ? `${c.location.latitude}, ${c.location.longitude}` : "N/A");

        const actions = c.status === "Pending"
            ? `<button class="btn-start" onclick="updateStatus('${c._id}', 'In Progress')">▶ Start</button>`
            : `<button class="btn-resolve" onclick="updateStatus('${c._id}', 'Resolved')">✔ Resolve</button>`;

        tbody.innerHTML += `
            <tr>
                <td>${c._id.slice(-6).toUpperCase()}</td>
                <td>
                    <strong>${c.title}</strong><br>
                    <small style="color:#888;">${c.description || ""}</small><br>
                    <small>📍 ${loc}</small>
                </td>
                <td><span class="badge badge-${c.status === 'Pending' ? 'pending' : 'progress'}">${c.status}</span></td>
                <td>${actions}</td>
            </tr>
        `;

    });

}


// ==============================
// UPDATE STATUS
// ==============================

window.updateStatus = async function(id, status) {

    try {

        await apiRequest(`/complaints/${id}/status`, {
            method: "PATCH",
            body: JSON.stringify({ status })
        });

        await loadComplaints();

    } catch (err) {
        alert("Failed to update status");
    }

};