const LOCAL_API_ORIGIN = "http://localhost:5000";

function resolveRuntimeConfig() {

if(typeof window === "undefined" || !window.location){
return {
origin: LOCAL_API_ORIGIN,
apiBaseUrl: `${LOCAL_API_ORIGIN}/api`,
socketUrl: LOCAL_API_ORIGIN,
mediaBaseUrl: LOCAL_API_ORIGIN
}
}

if(window.SMMS_RUNTIME_CONFIG){
return window.SMMS_RUNTIME_CONFIG
}

const { hostname, port, protocol, origin } = window.location
const isLocalFile = protocol === "file:"
const isLocalPreview =
(hostname === "localhost" || hostname === "127.0.0.1") &&
port &&
port !== "5000"

const appOrigin = isLocalFile || isLocalPreview ? LOCAL_API_ORIGIN : origin

return {
origin: appOrigin,
apiBaseUrl: `${appOrigin}/api`,
socketUrl: appOrigin,
mediaBaseUrl: appOrigin
}

}

const RUNTIME = resolveRuntimeConfig()



// ========================================
// CONFIG OBJECT
// ========================================

const CONFIG = {

API_BASE_URL: RUNTIME.apiBaseUrl,

SOCKET_URL: RUNTIME.socketUrl,

MEDIA_BASE_URL: RUNTIME.mediaBaseUrl,

REQUEST_TIMEOUT: 10000,



// ========================================
// API ENDPOINTS
// ========================================

ENDPOINTS: {

SENSORS: "/sensors",

COMPLAINTS: "/complaints",

AUTH: "/auth",

REPORTS: "/reports"

}

};

export default CONFIG;
