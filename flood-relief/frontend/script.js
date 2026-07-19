// DOM Elements
const form = document.getElementById("sosForm");
const messageInput = document.getElementById("message");
const voiceBtn = document.getElementById("voiceBtn");
const gpsBtn = document.getElementById("gpsBtn");
const locationInput = document.getElementById("location");
const statusMsg = document.getElementById("statusMsg");

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================
function showToast(message, type = "info") {
  const container = document.getElementById("toast-container");
  if (!container) return;

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span>${message}</span>`;
  container.appendChild(toast);

  // Trigger animation
  setTimeout(() => toast.classList.add("show"), 10);

  // Remove toast
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// AI suggestion logic replaced by backend dynamic Priority Engine.

// ==========================================
// 2. VOICE-TO-TEXT ASSISTANT
// ==========================================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
  const recognition = new SpeechRecognition();
  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = 'en-US';

  voiceBtn.addEventListener("click", () => {
    if (voiceBtn.classList.contains("active")) {
      recognition.stop();
    } else {
      recognition.start();
      voiceBtn.classList.add("active");
      showMsg("Listening...", "var(--accent)");
    }
  });

  recognition.onresult = (event) => {
    const transcript = event.results[0][0].transcript;
    messageInput.value += (messageInput.value ? " " : "") + transcript;
    voiceBtn.classList.remove("active");
    showMsg("Recognized: " + transcript, "var(--success)");
    setTimeout(() => showMsg(""), 3000);
  };

  recognition.onerror = (event) => {
    console.error("Speech Recognition Error:", event.error);
    voiceBtn.classList.remove("active");
    showMsg("Voice error: " + event.error, "var(--danger)");
  };

  recognition.onend = () => {
    voiceBtn.classList.remove("active");
  };
} else {
  voiceBtn.style.display = "none";
  console.warn("Speech recognition not supported in this browser.");
}

// ==========================================
// 3. CORE FUNCTIONALITY (GPS & SUBMIT)
// ==========================================
function showMsg(text, color = "var(--text-white)") {
  statusMsg.innerText = text;
  statusMsg.style.color = color;
}

gpsBtn.addEventListener("click", () => {
  if (!navigator.geolocation) {
    showToast("Geolocation not supported", "error");
    return;
  }

  gpsBtn.innerHTML = `<span>📡</span> Fetching location...`;

  navigator.geolocation.getCurrentPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      locationInput.value = `${latitude},${longitude}`;
      gpsBtn.innerHTML = `<span>✅</span> Location captured`;
    },
    () => {
      showToast("❌ Unable to get location", "error");
      gpsBtn.innerHTML = `<span>📍</span> Current Location`;
    }
  );
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const data = {
    name: document.getElementById("name").value.trim(),
    message: messageInput.value.trim(),
    location: locationInput.value.trim(),
    phone: document.getElementById("phone").value.trim(),
    people_count: document.getElementById("people_count").value.trim()
  };

  const submitBtn = document.getElementById("submitBtn");

  if (!data.name || !data.message || !data.location || !data.phone || !data.people_count) {
    showMsg("⚠️ Please complete all fields", "var(--warning)");
    showToast("Please complete all fields", "warning");
    return;
  }

  submitBtn.classList.add("btn-loading");

  try {
    const res = await fetch("http://localhost:3000/sos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data)
    });

    if (res.ok) {
      showMsg("✅ SOS DISPATCHED SUCCESSFULLY", "var(--success)");
      showToast("SOS Dispatched Successfully", "success");
      
      try {
        if (typeof sosAudioChannel !== "undefined" && finalAudioBase64 && recordingTime <= 90) {
          sosAudioChannel.postMessage({
            id: "AUDIO_" + Date.now().toString(36),
            name: data.name,
            phone: data.phone,
            timestamp: new Date().toISOString(),
            locale: navigator.language || "Unknown",
            audioBase64: finalAudioBase64
          });
          showToast("Attached Emergency Audio Transmitted!", "success");
          
          finalAudioBase64 = null;
          recordingTime = 0;
          if (recordTimer) recordTimer.textContent = "00:00";
          if (sendAudioBtn) sendAudioBtn.style.opacity = "0.4";
        }
      } catch (err) {
        console.warn("Failed to broadcast attached audio", err);
      }
      
      form.reset();
    } else {
      const errData = await res.json().catch(() => ({}));
      showMsg(`❌ DISPATCH FAILED: ${errData.error || 'RETRY'}`, "var(--danger)");
      showToast(`Dispatch failed: ${errData.error || 'Server rejected request'}`, "error");
    }
  } catch (err) {
    console.error(err);
    showMsg("❌ CONNECTION ERROR", "var(--danger)");
    showToast("Connection Error - Make sure server is running", "error");
  } finally {
    submitBtn.classList.remove("btn-loading");
  }
});

// ==========================================
// 4. LIVE AUDIO BROADCAST SYSTEM
// ==========================================
const recordBtn = document.getElementById("recordBtn");
const stopRecordBtn = document.getElementById("stopRecordBtn");
const recordTimer = document.getElementById("recordTimer");
const sendAudioBtn = document.getElementById("sendAudioBtn");
const audioError = document.getElementById("audioError");

let mediaRecorder;
let audioChunks = [];
let recordingInterval;
let recordingTime = 0; // specified minimal logic inside interval
let finalAudioBase64 = null;
const sosAudioChannel = new BroadcastChannel("sos_audio");

recordBtn.addEventListener("click", async () => {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    audioError.style.display = "none";
    audioChunks = [];
    recordingTime = 0;
    
    mediaRecorder = new MediaRecorder(stream);
    mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunks.push(e.data); };
    
    mediaRecorder.onstop = () => {
      clearInterval(recordingInterval);
      const audioBlob = new Blob(audioChunks, { type: 'audio/webm' });
      const reader = new FileReader();
      reader.readAsDataURL(audioBlob);
      reader.onloadend = () => {
        finalAudioBase64 = reader.result;
      };
      
      recordBtn.style.display = "flex";
      stopRecordBtn.style.display = "none";
      
      if (recordingTime > 90) { // Enforce 90 second maximum limit
        audioError.textContent = "Audio must not exceed 1 min 30 sec (90s). Please try again.";
        audioError.style.display = "block";
        sendAudioBtn.style.opacity = "0.4";
        sendAudioBtn.style.pointerEvents = "none";
        recordTimer.style.color = "#ef4444";
      } else {
        audioError.style.display = "none";
        sendAudioBtn.style.opacity = "1";
        sendAudioBtn.style.pointerEvents = "auto";
        recordTimer.style.color = "#10b981";
      }
      
      stream.getTracks().forEach(track => track.stop());
    };
    
    mediaRecorder.start();
    
    recordBtn.style.display = "none";
    stopRecordBtn.style.display = "flex";
    sendAudioBtn.style.opacity = "0.4";
    sendAudioBtn.style.pointerEvents = "none";
    recordTimer.style.color = "#f8fafc";
    recordTimer.textContent = "00:00";
    
    recordingInterval = setInterval(() => {
      recordingTime++;
      const m = Math.floor(recordingTime / 60).toString().padStart(2, "0");
      const s = (recordingTime % 60).toString().padStart(2, "0");
      recordTimer.textContent = `${m}:${s}`;
    }, 1000);
    
  } catch (err) {
    audioError.textContent = "Microphone access denied or not supported.";
    audioError.style.display = "block";
  }
});

stopRecordBtn.addEventListener("click", () => {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
  }
});

sendAudioBtn.addEventListener("click", () => {
  if (finalAudioBase64 && recordingTime <= 90) {
    if (!sosAudioChannel) return;
    try {
      sosAudioChannel.postMessage({
        id: "AUDIO_" + Date.now().toString(36) + Math.random().toString(36).substr(2),
        name: document.getElementById("name").value.trim() || 'Anonymous',
        phone: document.getElementById("phone").value.trim() || 'N/A',
        timestamp: new Date().toISOString(),
        locale: navigator.language || "Unknown",
        audioBase64: finalAudioBase64
      });
      showToast("Audio broadcast transmitted live!", "success");
    } catch(e) {
      showToast("Audio transmission failed", "error");
    }
    
    // Reset UI natively
    finalAudioBase64 = null;
    recordingTime = 0;
    recordTimer.textContent = "00:00";
    recordTimer.style.color = "#f8fafc";
    sendAudioBtn.style.opacity = "0.4";
    sendAudioBtn.style.pointerEvents = "none";
  }
});
