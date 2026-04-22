import { getToken } from "./auth.js";
import CONFIG from "./config.js";

let compressedFile = null;

window.getLocation = function() {
  if (!navigator.geolocation) {
    alert("Geolocation not supported");
    return;
  }

  navigator.geolocation.getCurrentPosition(
    (pos) => {
      document.getElementById("lat").value = pos.coords.latitude;
      document.getElementById("lng").value = pos.coords.longitude;
    },
    () => alert("Location access denied")
  );
};

document.getElementById("media").addEventListener("change", async (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const preview = document.getElementById("preview");
  preview.innerHTML = "";

  if (file.type.startsWith("image/")) {
    compressedFile = await compressImage(file);

    const img = document.createElement("img");
    img.src = URL.createObjectURL(compressedFile);
    img.width = 150;

    preview.appendChild(img);
  } else if (file.type.startsWith("video/")) {
    compressedFile = file;

    const video = document.createElement("video");
    video.src = URL.createObjectURL(file);
    video.controls = true;
    video.width = 200;

    preview.appendChild(video);
  }
});

function compressImage(file) {
  return new Promise((resolve) => {
    const reader = new FileReader();
    const img = new Image();

    reader.onload = (e) => {
      img.src = e.target.result;
    };

    img.onload = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");

      const maxWidth = 800;
      const scale = maxWidth / img.width;

      canvas.width = maxWidth;
      canvas.height = img.height * scale;

      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      canvas.toBlob(
        (blob) => {
          resolve(new File([blob], file.name, { type: "image/jpeg" }));
        },
        "image/jpeg",
        0.6
      );
    };

    reader.readAsDataURL(file);
  });
}

document
  .getElementById("complaintForm")
  .addEventListener("submit", async (e) => {
    e.preventDefault();

    const formData = new FormData();

    formData.append("title", document.getElementById("title").value);
    formData.append("description", document.getElementById("description").value);
    formData.append("lat", document.getElementById("lat").value);
    formData.append("lng", document.getElementById("lng").value);

    if (compressedFile) {
      formData.append("media", compressedFile);
    }

    try {
      const response = await fetch(`${CONFIG.API_BASE_URL}${CONFIG.ENDPOINTS.COMPLAINTS}`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${getToken() || ""}`
        },
        body: formData
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || "Upload failed");
      }

      showMessage("Complaint submitted successfully");

      e.target.reset();
      document.getElementById("preview").innerHTML = "";
      compressedFile = null;
    } catch (err) {
      console.error(err);
      showMessage(err.message || "Upload failed");
    }
  });

function showMessage(msg) {
  const box = document.getElementById("message");

  box.innerText = msg;

  setTimeout(() => {
    box.innerText = "";
  }, 3000);
}
