const API_BASE_URL = "http://127.0.0.1:8000";

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "scanCurrentTab") {
    scanActiveTabUrl().then(sendResponse);
    return true; // Keep message channel open for async response
  }
});

// Listen for tab updates (URL change)
chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (changeInfo.status === "complete" && tab.url && tab.url.startsWith("http")) {
    scanUrlRealtime(tab.url, tabId);
  }
});

// Listen for tab activation
chrome.tabs.onActivated.addListener((activeInfo) => {
  chrome.tabs.get(activeInfo.tabId, (tab) => {
    if (tab && tab.url && tab.url.startsWith("http")) {
      scanUrlRealtime(tab.url, tab.id);
    } else {
      // Clear badge for non-http tabs (like chrome://)
      chrome.action.setBadgeText({ text: "", tabId: activeInfo.tabId });
    }
  });
});

async function scanActiveTabUrl() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab || !tab.url || !tab.url.startsWith("http")) {
    return { error: "No active HTTP/HTTPS tab found" };
  }
  return await scanUrlRealtime(tab.url, tab.id);
}

async function scanUrlRealtime(url, tabId) {
  try {
    const response = await fetch(`${API_BASE_URL}/scan-url`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ url: url })
    });

    if (!response.ok) {
      throw new Error(`API returned error: ${response.status}`);
    }

    const scanResult = await response.json();
    
    // Save latest scan result to local storage for the popup
    chrome.storage.local.set({ ["last_scan_" + tabId]: scanResult });
    
    // Update badge based on scan results
    updateBadge(scanResult.result, tabId);

    // If phishing, display a chrome system notification
    if (scanResult.result === "PHISHING") {
      chrome.notifications.create({
        type: "basic",
        iconUrl: "icons/icon128.png",
        title: "⚠️ Phishing Threat Blocked",
        message: `CyberSec AI detected a phishing attempt: ${url}. Close this tab immediately.`,
        priority: 2
      });
    }

    return scanResult;
  } catch (error) {
    console.error("Error scanning URL in background worker:", error);
    // Display error indicator on badge
    chrome.action.setBadgeText({ text: "ERR", tabId: tabId });
    chrome.action.setBadgeBackgroundColor({ color: "#7f8c8d", tabId: tabId });
    return { error: error.message };
  }
}

function updateBadge(result, tabId) {
  let badgeText = "";
  let badgeColor = "";

  switch (result) {
    case "PHISHING":
      badgeText = "ALERT";
      badgeColor = "#ef4444"; // Red
      break;
    case "SUSPICIOUS":
      badgeText = "WARN";
      badgeColor = "#f59e0b"; // Amber
      break;
    case "SAFE":
      badgeText = "SAFE";
      badgeColor = "#10b981"; // Emerald
      break;
    default:
      badgeText = "";
      badgeColor = "#6b7280"; // Gray
  }

  chrome.action.setBadgeText({ text: badgeText, tabId: tabId });
  chrome.action.setBadgeBackgroundColor({ color: badgeColor, tabId: tabId });
}
