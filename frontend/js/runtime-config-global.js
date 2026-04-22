(function () {
  const LOCAL_API_ORIGIN = "http://localhost:5000";
  const locationAvailable = typeof window !== "undefined" && window.location;
  const hostname = locationAvailable ? window.location.hostname : "";
  const port = locationAvailable ? window.location.port : "";
  const protocol = locationAvailable ? window.location.protocol : "";
  const origin = locationAvailable && window.location.origin && window.location.origin !== "null"
    ? window.location.origin
    : LOCAL_API_ORIGIN;

  const isLocalFile = protocol === "file:";
  const isLocalPreview =
    (hostname === "localhost" || hostname === "127.0.0.1") &&
    port &&
    port !== "5000";

  const configuredOrigin = window.SMMS_RUNTIME_CONFIG?.origin;
  const appOrigin = configuredOrigin || (isLocalFile || isLocalPreview ? LOCAL_API_ORIGIN : origin);

  window.SMMS_RUNTIME_CONFIG = {
    origin: appOrigin,
    apiBaseUrl: `${appOrigin}/api`,
    socketUrl: appOrigin,
    mediaBaseUrl: appOrigin
  };
})();
