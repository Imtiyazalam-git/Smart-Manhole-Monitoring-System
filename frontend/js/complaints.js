import { checkAuth } from "./auth.js";
import CONFIG from "./config.js";

checkAuth();

let complaints = {};


// =======================================
// LOAD COMPLAINTS FROM SERVER
// =======================================

export async function loadComplaints(){

try{

const res = await fetch(
CONFIG.API_BASE_URL + CONFIG.ENDPOINTS.COMPLAINTS
)

const data = await res.json()

const complaintList = data.data || data

complaintList.forEach(c=>{
complaints[c._id] = c
})

renderComplaints()

}catch(err){

console.error("Error loading complaints:",err)

}

}



// =======================================
// RENDER COMPLAINT LIST
// =======================================

export function renderComplaints(){

const container = document.getElementById("complaintsList")

if(!container) return

container.innerHTML=""

Object.values(complaints).forEach(c=>{

container.innerHTML += `

<div class="complaint-card">

<h3>${c.title}</h3>

<p><strong>Priority:</strong> ${c.priority}</p>

<p><strong>Status:</strong> ${c.status}</p>

<p><strong>Description:</strong> ${c.description || "No details"}</p>

<p><strong>Location:</strong> 
${c.location?.lat || "N/A"}, ${c.location?.lng || ""}
</p>

</div>

`

})

}



// =======================================
// UPDATE COMPLAINT (REALTIME)
// =======================================

export function updateComplaint(complaint){

if(!complaint || !complaint._id) return

complaints[complaint._id] = complaint

renderComplaints()

}



// =======================================
// CHANGE COMPLAINT STATUS
// =======================================

export async function updateComplaintStatus(id,status){

try{

await fetch(
CONFIG.API_BASE_URL +
CONFIG.ENDPOINTS.COMPLAINTS + "/" + id,
{
method:"PUT",
headers:{
"Content-Type":"application/json"
},
body:JSON.stringify({status})
}
)

if(complaints[id]){
complaints[id].status = status
renderComplaints()
}

}catch(err){

console.error("Error updating complaint:",err)

}

}