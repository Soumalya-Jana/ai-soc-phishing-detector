const API_BASE_URL = "http://127.0.0.1:8000";

document.addEventListener("DOMContentLoaded", async () => {
  const urlDisplay = document.getElementById("tab-url");
  const riskScoreText = document.getElementById("risk-score");
  const statusText = document.getElementById("status-text");
  const statusDot = document.getElementById("status-dot");
  const scoreFill = document.getElementById("score-fill");
  const reasonsCard = document.getElementById("reasons-card");
  const reasonsList = document.getElementById("reasons-list");
  const scanTypeBadge = document.getElementById("scan-type-badge");
  
  const manualUrlInput = document.getElementById("manual-url");
  const scanBtn = document.getElementById("scan-btn");
  const errorMsg = document.getElementById("error-msg");
  const dashboardBtn = document.getElementById("dashboard-btn");

  // Open SOC Dashboard tab
  dashboardBtn.addEventListener("click", () => {
    chrome.tabs.create({ url: "http://localhost:5173" });
  });

  // Get active tab URL and fetch scan results
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    
    if (tab && tab.url) {
      urlDisplay.textContent = tab.url;
      urlDisplay.title = tab.url;
      
      if (!tab.url.startsWith("http")) {
        // System page (chrome://, file:// etc)
        displaySafeSystemPage(tab.url);
        return;
      }
      
      // Look up cached result from background script storage
      chrome.storage.local.get(["last_scan_" + tab.id], (result) => {
        const cachedScan = result["last_scan_" + tab.id];
        if (cachedScan && !cachedScan.error) {
          updateUI(cachedScan);
        } else {
          // Trigger scan request on demand
          triggerTabScan();
        }
      });
    } else {
      urlDisplay.textContent = "Unable to read current tab.";
    }
  } catch (err) {
    console.error("Error reading tab info: ", err);
    urlDisplay.textContent = "Error initializing scanner.";
  }

  // Handle manual scanning
  scanBtn.addEventListener("click", performManualScan);
  manualUrlInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") performManualScan();
  });

  async function triggerTabScan() {
    statusText.textContent = "SCANNING...";
    statusDot.style.backgroundColor = "#94a3b8";
    
    chrome.runtime.sendMessage({ action: "scanCurrentTab" }, (response) => {
      if (chrome.runtime.lastError || !response || response.error) {
        displayError("Backend scanner connection failed.");
      } else {
        updateUI(response);
      }
    });
  }

  async function performManualScan() {
    const urlToScan = manualUrlInput.value.trim();
    if (!urlToScan) {
      showInputError("Please enter a URL to scan.");
      return;
    }
    
    clearInputError();
    scanBtn.textContent = "SCANNING";
    scanBtn.disabled = true;
    scanTypeBadge.textContent = "ON-DEMAND";
    scanTypeBadge.style.borderColor = "#a855f7";
    scanTypeBadge.style.color = "#c084fc";
    urlDisplay.textContent = urlToScan;
    urlDisplay.title = urlToScan;

    try {
      const res = await fetch(`${API_BASE_URL}/scan-url`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ url: urlToScan })
      });

      if (!res.ok) {
        throw new Error(`Server returned status code: ${res.status}`);
      }

      const data = await res.json();
      updateUI(data);
    } catch (err) {
      console.error(err);
      displayError("Scan failed. Ensure backend API is online.");
    } finally {
      scanBtn.textContent = "SCAN";
      scanBtn.disabled = false;
    }
  }

  function updateUI(scanResult) {
    const score = scanResult.score;
    const result = scanResult.result; // 'SAFE', 'SUSPICIOUS', 'PHISHING'
    const reasons = scanResult.reasons || [];
    
    // Update Score Circle Gauge
    riskScoreText.textContent = `${Math.round(score)}%`;
    
    // Gauge stroke-dasharray is 251.2 (2 * pi * r; r=40)
    const dashoffset = 251.2 - (251.2 * score) / 100;
    scoreFill.style.strokeDashoffset = dashoffset;
    
    // Choose status colors and texts
    let themeColor = "";
    let statusLabel = "";
    
    if (result === "PHISHING") {
      themeColor = "#ef4444"; // Red
      statusLabel = "PHISHING DETECTED";
      statusText.style.color = "#ef4444";
      riskScoreText.style.color = "#ef4444";
    } else if (result === "SUSPICIOUS") {
      themeColor = "#f59e0b"; // Amber
      statusLabel = "SUSPICIOUS THREAT";
      statusText.style.color = "#f59e0b";
      riskScoreText.style.color = "#f59e0b";
    } else {
      themeColor = "#10b981"; // Emerald
      statusLabel = "SECURE / SAFE";
      statusText.style.color = "#10b981";
      riskScoreText.style.color = "#10b981";
    }
    
    scoreFill.style.stroke = themeColor;
    statusText.textContent = statusLabel;
    statusDot.style.backgroundColor = themeColor;
    
    // Render Reasons
    reasonsList.innerHTML = "";
    if (reasons.length > 0 && result !== "SAFE") {
      reasonsCard.classList.remove("hidden");
      reasons.forEach(reason => {
        const li = document.createElement("li");
        li.textContent = reason;
        reasonsList.appendChild(li);
      });
      // Style reasons list dots based on threats
      const listColor = result === "PHISHING" ? "#ef4444" : "#f59e0b";
      reasonsCard.style.borderColor = listColor;
      reasonsCard.querySelector("h4").style.color = listColor;
    } else {
      reasonsCard.classList.add("hidden");
    }
  }

  function displaySafeSystemPage(url) {
    urlDisplay.textContent = url;
    riskScoreText.textContent = "0%";
    scoreFill.style.strokeDashoffset = 251.2;
    scoreFill.style.stroke = "#10b981";
    statusText.textContent = "SAFE SYSTEM PAGE";
    statusText.style.color = "#10b981";
    statusDot.style.backgroundColor = "#10b981";
    reasonsCard.classList.add("hidden");
    scanTypeBadge.textContent = "SYSTEM";
  }

  function displayError(msg) {
    riskScoreText.textContent = "ERR";
    scoreFill.style.strokeDashoffset = 251.2;
    scoreFill.style.stroke = "#64748b";
    statusText.textContent = "DISCONNECTED";
    statusText.style.color = "#94a3b8";
    statusDot.style.backgroundColor = "#64748b";
    reasonsCard.classList.add("hidden");
    showInputError(msg);
  }

  function showInputError(msg) {
    errorMsg.textContent = msg;
    errorMsg.classList.remove("hidden");
  }

  function clearInputError() {
    errorMsg.textContent = "";
    errorMsg.classList.add("hidden");
  }
});
