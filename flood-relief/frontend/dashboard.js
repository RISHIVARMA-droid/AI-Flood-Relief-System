let allSOS = [];
let currentFilter = 'ALL';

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

  setTimeout(() => toast.classList.add("show"), 10);
  setTimeout(() => {
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}


function loadSOS() {
  fetch("http://localhost:3000/sos", {
    cache: "no-store"
  })
    .then(res => res.json())
    .then(data => {
      console.log("Fresh SOS data:", data);
      allSOS = data.filter(d => d.status !== 'RESOLVED');
      renderSOS(filterData(allSOS, currentFilter));
    })
    .catch(err => {
      console.error(err);
      if (allSOS.length === 0) showToast("Failed to load SOS requests", "error");
    });
}

function getTierDetails(score) {
  if (score >= 80) return { text: 'Tier 1 (Critical)', class: 'tier1' };
  if (score >= 50) return { text: 'Tier 2 (High)', class: 'tier2' };
  if (score >= 20) return { text: 'Tier 3 (Mod)', class: 'tier3' };
  return { text: 'Tier 4 (Std)', class: 'tier4' };
}

function parseLocation(location) {
  let lat, lng;
  if (!location) return null;
  if (location.includes(",")) {
    [lat, lng] = location.split(",").map(c => parseFloat(c.trim()));
  } else if (location.includes("google.com/maps")) {
    const coordsMatch = location.match(/q=([^&]+)/);
    if (coordsMatch) {
      const parts = coordsMatch[1].split(",");
      lat = parseFloat(parts[0]);
      lng = parseFloat(parts[1]);
    }
  }
  if (!isNaN(lat) && !isNaN(lng)) return { lat, lng };
  return null;
}

function haversine(lat1, lon1, lat2, lon2) {
  const R = 6371; // km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c; 
}

function renderSOS(data) {
  const container = document.getElementById("sos-container");
  const massRescuePanel = document.getElementById("mass-rescue-panel");
  container.innerHTML = "";
  if (massRescuePanel) massRescuePanel.innerHTML = "";

  if (!map) initMap();
  markerClusterGroup.clearLayers();
  
  const bounds = [];

  if (data.length === 0) {
    container.innerHTML = `
      <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--text-muted);">
        <p>No active SOS requests matching this filter.</p>
      </div>
    `;
    return;
  }

  // Clustering Logic (200m)
  const CLUSTER_DISTANCE = 0.2; 
  let clusters = [];

  data.forEach(sos => {
    const coords = parseLocation(sos.location);
    if (!coords) {
      clusters.push({ isCluster: false, item: sos });
      return;
    }

    const priorityScore = sos.dynamic_score || sos.priority_score || 0;
    const priority = getTierDetails(priorityScore);
    
    const markerHTML = `<div style="background-color:${priorityScore >= 80 ? '#ef4444' : priorityScore >= 50 ? '#f59e0b' : priorityScore >= 20 ? '#3b82f6' : '#10b981'}; width: 14px; height: 14px; border-radius: 50%; border: 2px solid white; box-shadow: 0 0 5px rgba(0,0,0,0.5);"></div>`;
    const markerIcon = L.divIcon({ className: 'custom-marker', html: markerHTML, iconSize: [18, 18], iconAnchor: [9, 9] });
    
    const marker = L.marker([coords.lat, coords.lng], { icon: markerIcon })
      .bindPopup(`<b>${sos.name}</b><br/>Score: ${Math.round(priorityScore)}<br/>${sos.message}`);
    
    markerClusterGroup.addLayer(marker);
    bounds.push([coords.lat, coords.lng]);

    let added = false;
    for (let c of clusters) {
      if (!c.isCluster && c.coords && sos.status === c.item.status) {
        if (haversine(coords.lat, coords.lng, c.coords.lat, c.coords.lng) <= CLUSTER_DISTANCE) {
          c.isCluster = true;
          c.items = [c.item, sos];
          c.item = null;
          c.totalPeople = parseInt(c.items[0].people_count || 1) + parseInt(sos.people_count || 1);
          c.highestScore = Math.max(c.items[0].urgency_score || 0, sos.urgency_score || 0);
          added = true;
          break;
        }
      } else if (c.isCluster && c.coords) {
        // Group by same resolution status mostly
        if (c.items[0].status === sos.status && haversine(coords.lat, coords.lng, c.coords.lat, c.coords.lng) <= CLUSTER_DISTANCE) {
          c.items.push(sos);
          c.totalPeople += parseInt(sos.people_count || 1);
          c.highestScore = Math.max(c.highestScore, sos.urgency_score || 0);
          added = true;
          break;
        }
      }
    }

    if (!added) {
      clusters.push({ isCluster: false, item: sos, coords: coords });
    }
  });

  clusters.forEach(c => {
    if (c.isCluster) {
      const isResolved = c.items.every(i => i.status === 'RESOLVED');
      const card = document.createElement("div");
      card.className = "sos-card" + (isResolved ? " resolved" : "");
      card.style.borderColor = isResolved ? "" : "var(--danger)";
      card.style.borderWidth = isResolved ? "1px" : "2px";
      
      card.innerHTML = `
        <div class="card-header">
          <h3>⚠️ MASS RESCUE ZONE</h3>
          <div style="display: flex; gap: 8px; align-items: center;">
            ${!isResolved ? `<span class="badge" style="background:var(--accent); color:white; border:none; padding:4px 8px; font-size: 0.7rem;">Zone Score: ${Math.round(c.highestScore)}</span>` : ''}
            <span class="badge ${isResolved ? 'rescued' : 'tier1'}">${isResolved ? 'Resolved Zone' : 'CRITICAL ZONE'}</span>
          </div>
        </div>
        <div class="card-body">
          <div class="info-item" style="color:var(--danger)">
            <span class="icon">🚨</span>
            <span class="label" style="width: auto; margin-right: 8px">Victims:</span>
            <span class="value" style="font-weight:bold">${c.items.length} requests (${c.totalPeople} people) within 200m!</span>
          </div>
          <div class="message-box" style="border: 1px solid rgba(239, 68, 68, 0.4); max-height:100px; overflow-y:auto; font-size:0.8rem;">
             ${c.items.map(i => `<b>${i.name}</b> (${i.phone}): ${i.message}`).join('<hr style="border-color: rgba(255,255,255,0.1); margin: 6px 0">')}
          </div>
        </div>
        <div class="card-footer">
          <button class="action-btn btn-location" onclick="viewLocation('${c.coords.lat},${c.coords.lng}')">
            📍 View Zone on Map
          </button>
          <button class="action-btn btn-rescue" 
                  onclick="markZoneAsRescued('${c.items.map(i => i.id).join(',')}')" 
                  ${isResolved ? 'disabled' : ''}>
            ${isResolved ? '✓ Zone Saved' : 'Mark Entire Zone as Rescued'}
          </button>
        </div>
      `;
      if (massRescuePanel) {
        massRescuePanel.appendChild(card);
      } else {
        container.appendChild(card);
      }
    } else {
      const sos = c.item;
    const priorityScore = sos.dynamic_score || sos.priority_score || 0;
    const priority = getTierDetails(priorityScore);
    const isResolved = sos.status === 'RESOLVED';

    const card = document.createElement("div");
    card.className = `sos-card ${isResolved ? 'resolved' : ''}`;

    card.innerHTML = `
      <div class="card-header">
        <h3>${sos.name}</h3>
        <div style="display: flex; gap: 8px; align-items: center;">
          ${!isResolved ? `<span class="badge" style="background:var(--accent); color:white; border:none; padding:4px 8px; font-size: 0.7rem;">Score: ${Math.round(priorityScore)}</span>` : ''}
          <span class="badge ${isResolved ? 'rescued' : priority.class}">
            ${isResolved ? 'Rescued' : priority.text}
          </span>
        </div>
      </div>

      <div class="card-body">
        <div class="info-item">
          <span class="icon">📞</span>
          <span class="label">Phone:</span>
          <span class="value"><a href="tel:${sos.phone}" style="color: var(--accent); text-decoration: none;">${sos.phone}</a></span>
        </div>
        <div class="info-item">
          <span class="icon">👥</span>
          <span class="label">Count:</span>
          <span class="value">${sos.people_count || 1} Person(s)</span>
        </div>
        <div class="info-item">
          <span class="icon">⏰</span>
          <span class="label">Time:</span>
          <span class="value">${new Date(sos.created_at).toLocaleString()}</span>
        </div>
        <div class="info-item">
          <span class="icon">📝</span>
          <span class="label">Message:</span>
        </div>
        <div class="message-box">${sos.message}</div>
      </div>

      <div class="card-footer">
        <button class="action-btn btn-location" onclick="viewLocation('${sos.location}')">
          📍 View on Map
        </button>
          <button class="action-btn btn-rescue" 
                  onclick="markAsRescued('${sos.id}')" 
                  ${isResolved ? 'disabled' : ''}>
            ${isResolved ? '✓ Saved' : 'Mark as Rescued'}
          </button>
        </div>
      `;

      container.appendChild(card);
    }
  });

  if (bounds.length > 0) {
    const latLngBounds = L.latLngBounds(bounds);
    map.fitBounds(latLngBounds, { padding: [50, 50], maxZoom: 16 });
  }
}

// Initialize Map
let map;
let markerClusterGroup;

function initMap() {
  if (map) return;
  map = L.map('map').setView([20.5937, 78.9629], 5);

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution: '© OpenStreetMap contributors'
  }).addTo(map);

  markerClusterGroup = L.markerClusterGroup({
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    zoomToBoundsOnClick: true
  });
  map.addLayer(markerClusterGroup);
}

function viewLocation(location) {
  if (!map) initMap();

  const coords = parseLocation(location);

  if (coords) {
    map.setView([coords.lat, coords.lng], 16);
    L.popup()
      .setLatLng([coords.lat, coords.lng])
      .setContent("<b>Selected Location</b>")
      .openOn(map);
  } else {
    showToast("Could not parse location coordinates.", "error");
  }

  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function markAsRescued(id) {
  try {
    const res = await fetch(`http://localhost:3000/sos/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "RESOLVED" })
    });

    if (res.ok) {
      // Optimistic update or reload
      loadSOS();
      showToast("Status updated successfully", "success");
    } else {
      showToast("Failed to update status", "error");
    }
  } catch (err) {
    console.error(err);
    showToast("Connectivity error", "error");
  }
}

async function markZoneAsRescued(idsStr) {
  const ids = idsStr.split(',');
  showToast(`Marking ${ids.length} requests as rescued...`, "info");
  
  let successCount = 0;
  for (let id of ids) {
    try {
      const res = await fetch(`http://localhost:3000/sos/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "RESOLVED" })
      });
      if (res.ok) successCount++;
    } catch(err) {
      console.error(err);
    }
  }
  
  if (successCount > 0) {
    showToast(`Successfully rescued ${successCount} victims!`, "success");
    loadSOS();
  } else {
    showToast("Failed to rescue zone", "error");
  }
}

function filterSOS(level, btn) {
  currentFilter = level;

  // Update active button state
  document.querySelectorAll("#filters button").forEach(b => b.classList.remove("active"));
  if (btn) btn.classList.add("active");

  renderSOS(filterData(allSOS, currentFilter));
}

function filterData(data, filter) {
  if (filter === "ALL") return data;
  
  return data.filter(sos => {
    const score = sos.dynamic_score || sos.priority_score || 0;
    if (filter === "TIER1") return score >= 80;
    if (filter === "TIER2") return score >= 50 && score < 80;
    if (filter === "TIER3") return score >= 20 && score < 50;
    if (filter === "TIER4") return score < 20;
    return false;
  });
}

// ==========================================
// PROACTIVE PREDICTIVE RISK HEATMAP
// ==========================================
let heatLayer = null;

async function toggleHeatmap() {
  const btn = document.getElementById("btn-heatmap");
  
  if (heatLayer) {
    map.removeLayer(heatLayer);
    heatLayer = null;
    showToast("Predictive Risk Overlay Disabled", "info");
    btn.style.boxShadow = "none";
    return;
  }
  
  try {
    const mapContainer = document.getElementById("map-container");
    if(mapContainer.style.display === "none" || mapContainer.style.display === "") {
        mapContainer.style.display = "block";
    }
    
    if (!map) initMap();
    setTimeout(() => map.invalidateSize(), 150);
    
    showToast("Computing IMD Rainfall + USGS Elevation Risk Vectors...", "warning");
    btn.style.boxShadow = "0 0 15px rgba(239, 68, 68, 0.8)";
    
    const res = await fetch("http://localhost:3000/api/predict-risk");
    if(!res.ok) throw new Error("API Limit or Disconnect");
    const data = await res.json();
    
    const heatData = data.points.map(p => [p.lat, p.lng, p.intensity]);
    
    heatLayer = L.heatLayer(heatData, {
      radius: 35,
      blur: 20,
      maxZoom: 10,
      gradient: {0.4: '#3b82f6', 0.6: '#10b981', 0.8: '#f59e0b', 1.0: '#ef4444'}
    }).addTo(map);
    
    showToast("AI Prediction Model Active - Danger Zones Highlighted", "success");
    
    if (map.getZoom() > 8) {
       map.setView([20.5937, 78.9629], 5, {animate: true});
    }
  } catch (err) {
    console.error(err);
    showToast("Failed to compile external danger models", "error");
    btn.style.boxShadow = "none";
  }
}

// Initial Load
loadSOS();
setInterval(loadSOS, 15000); // refresh every 15 sec

// ==========================================
// 5. LIVE AUDIO BROADCAST RECEIVER
// ==========================================
let sosAudioChannel;
try {
  sosAudioChannel = new BroadcastChannel("sos_audio");
} catch (e) {
  console.warn("BroadcastChannel not supported uniquely on this protocol", e);
  sosAudioChannel = { onmessage: null };
}
const audioBroadcastPanel = document.getElementById("audio-broadcast-panel");

sosAudioChannel.onmessage = (event) => {
  const data = event.data;
  if (!data || !data.audioBase64) return;

  if (audioBroadcastPanel.querySelector("div[style*='text-align: center']")) {
    audioBroadcastPanel.innerHTML = "";
  }

  showToast("New Emergency Audio Received!", "warning");

  const card = document.createElement("div");
  card.className = "sos-card";
  card.style.borderColor = "#10b981"; 
  
  card.innerHTML = `
    <div class="card-header">
      <h3 style="display: flex; align-items: center; gap: 8px; margin: 0;">
        <span style="color: #ef4444; font-size: 0.8em;">🔴</span> Live Audio
      </h3>
      <span class="badge" style="background: rgba(16, 185, 129, 0.2); color: #10b981; border: 1px solid #10b981;">
        Vocal Broadcast
      </span>
    </div>
    <div class="card-body">
       <div class="info-item">
         <span class="icon">👤</span>
         <span class="label">Person:</span>
         <span class="value" style="font-weight: 500">${data.name ? `${data.name} (${data.phone})` : 'Anonymous'}</span>
       </div>
       <div class="info-item">
         <span class="icon">🌐</span>
         <span class="label">Locale:</span>
         <span class="value">${data.locale || 'Unknown'}</span>
       </div>
       <div class="info-item">
         <span class="icon">⏰</span>
         <span class="label">Time:</span>
         <span class="value">${new Date(data.timestamp).toLocaleTimeString()}</span>
       </div>
       <div style="margin-top: 10px;">
         <audio controls src="${data.audioBase64}" style="width: 100%; height: 40px; border-radius: 8px; outline: none;"></audio>
       </div>
    </div>
  `;

  audioBroadcastPanel.prepend(card);
  
  // Create a pulse effect on the container to draw attention
  card.animate([
    { boxShadow: '0 0 0 0 rgba(16, 185, 129, 0.7)' },
    { boxShadow: '0 0 0 20px rgba(16, 185, 129, 0)' }
  ], {
    duration: 1500,
    iterations: 2
  });
};
