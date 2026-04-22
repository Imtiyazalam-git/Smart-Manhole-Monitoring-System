// ======================================
// IMPORTS
// ======================================

import { apiRequest } from "./api.js";


// ======================================
// CONSTANTS
// ======================================

const TOKEN_KEY = "authToken";
const ROLE_KEY = "userRole";

function resolveAppPath(path){
  return new URL(path, window.location.origin + window.location.pathname).pathname;
}


// ======================================
// LOGIN
// ======================================

export async function loginUser(email, password){

try{

const response = await apiRequest("/auth/login",{
method:"POST",
body:JSON.stringify({ email, password })
});

const { token, user } = response;

if(!token || !user){
throw new Error("Invalid login response");
}

// SAVE
localStorage.setItem(TOKEN_KEY, token);
localStorage.setItem(ROLE_KEY, user.role);

// REDIRECT
redirectByRole(user.role);

}
catch(error){

console.error("Login failed:", error);
alert(error.message || "Login failed");

}

}


// ======================================
// REGISTER
// ======================================

export async function registerUser(data){

try{

await apiRequest("/auth/register",{
method:"POST",
body:JSON.stringify(data)
});

alert("Registration successful");
window.location.href = "./login.html";

}
catch(error){

console.error("Registration error:", error);
alert(error.message || "Registration failed");

}

}


// ======================================
// LOGOUT
// ======================================

export function logout(){

localStorage.removeItem(TOKEN_KEY);
localStorage.removeItem(ROLE_KEY);

window.location.href = resolveAppPath("/frontend/login.html");

}


// ======================================
// REDIRECT BASED ON ROLE
// ======================================

export function redirectByRole(role){

switch(role){

case "Admin":
window.location.href = resolveAppPath("/frontend/dashboard/admin.html");
break;

case "Worker":
window.location.href = resolveAppPath("/frontend/dashboard/worker.html");
break;

case "Citizen":
window.location.href = resolveAppPath("/frontend/dashboard/citizen.html");
break;

default:
console.warn("Unknown role:", role);
window.location.href = resolveAppPath("/frontend/login.html");

}

}


// ======================================
// CHECK AUTH (WITH TOKEN EXPIRY)
// ======================================

export function checkAuth(){

const token = localStorage.getItem(TOKEN_KEY);

if(!token){
window.location.href = resolveAppPath("/frontend/login.html");
return false;
}

try{

// Decode JWT
const payload = JSON.parse(atob(token.split(".")[1]));
const isExpired = payload.exp * 1000 < Date.now();

if(isExpired){
logout();
return false;
}

}catch(e){
console.warn("Invalid token");
logout();
return false;
}

return true;

}


// ======================================
// CHECK ROLE ACCESS
// ======================================

export function checkRole(requiredRole){

const role = localStorage.getItem(ROLE_KEY);

if(role !== requiredRole){

console.warn("Unauthorized role access");

redirectByRole(role);

}

}


// ======================================
// GET TOKEN
// ======================================

export function getToken(){
return localStorage.getItem(TOKEN_KEY);
}


// ======================================
// GET ROLE
// ======================================

export function getUserRole(){
return localStorage.getItem(ROLE_KEY);
}
