import CONFIG from "./config.js";
import { getToken, logout } from "./auth.js";


// ======================================
// CORE API REQUEST FUNCTION
// ======================================

export async function apiRequest(endpoint, options = {}) {

try{

const controller = new AbortController();
const timeout = setTimeout(() => controller.abort(), CONFIG.REQUEST_TIMEOUT);

const headers = {
"Content-Type": "application/json",
...options.headers
};

const token = getToken();

if(token){
headers["Authorization"] = `Bearer ${token}`;
}

const response = await fetch(
`${CONFIG.API_BASE_URL}${endpoint}`,
{
...options,
headers,
signal: controller.signal
}
);

clearTimeout(timeout);

let data = null;

try{
data = await response.json();
}catch{
data = {};
}


// ==============================
// HANDLE API ERRORS
// ==============================

if(!response.ok){

if(response.status === 401){

console.warn("Session expired. Logging out.");
logout();

}

throw new Error(data.message || "API request failed");

}

return data;

}catch(error){

if(error.name === "AbortError"){
throw new Error("Request timeout. Server took too long to respond.");
}

console.error("API Error:",error);
throw error;

}

}



// ======================================
// HELPER METHODS
// ======================================

export function apiGet(endpoint){

return apiRequest(endpoint,{
method:"GET"
});

}

export function apiPost(endpoint, body){

return apiRequest(endpoint,{
method:"POST",
body: JSON.stringify(body)
});

}

export function apiPut(endpoint, body){

return apiRequest(endpoint,{
method:"PUT",
body: JSON.stringify(body)
});

}

export function apiDelete(endpoint){

return apiRequest(endpoint,{
method:"DELETE"
});

}