let isBlocked = true;

const DEFAULT_BACKEND_URL = 'http://localhost:8000';

const tiktokUrls = [
  '*://www.tiktok.com/*',
  '*://m.tiktok.com/*',
  '*://tiktok.com/*'
];

chrome.webNavigation.onBeforeNavigate.addListener((details) => {
  const isTiktok = tiktokUrls.some(pattern => details.url.includes(pattern));

  if (isTiktok && isBlocked) {
    chrome.tabs.update(details.tabId, {
      url: chrome.runtime.getURL('redirect.html')
    });
  }
}, { urls: tiktokUrls });

async function getBackendConfig() {
  return new Promise((resolve) => {
    chrome.storage.local.get(['backendUrl', 'jwtToken'], (result) => {
      resolve({
        backendUrl: (result.backendUrl || DEFAULT_BACKEND_URL).replace(/\/+$/, ''),
        jwtToken: result.jwtToken || null
      });
    });
  });
}

async function apiCall(endpoint, options = {}) {
  try {
    const { backendUrl, jwtToken } = await getBackendConfig();
    const url = `${backendUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(jwtToken ? { 'Authorization': `Bearer ${jwtToken}` } : {}),
      ...options.headers
    };
    const response = await fetch(url, { ...options, headers });
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return await response.json();
  } catch (e) {
    console.warn('[TikTok Blocker] Backend API call failed:', e.message);
    return null;
  }
}

async function analyzeUser(username) {
  const cleanUsername = username.replace('@', '').toLowerCase();
  return await apiCall(`/api/v1/profiles/analyze/${cleanUsername}`);
}

async function checkUserBlocked(username) {
  const cleanUsername = username.replace('@', '').toLowerCase();
  return await apiCall(`/api/v1/profiles/check/${cleanUsername}`);
}

async function syncBlockedUsers(users) {
  return await apiCall('/api/v1/profiles/sync', {
    method: 'POST',
    body: JSON.stringify({ blocked_users: users })
  });
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'toggleBlock') {
    isBlocked = request.blocked;
    sendResponse({ status: isBlocked ? 'blocked' : 'unblocked' });
  } else if (request.action === 'addBlockedUser') {
    chrome.storage.local.get(['blockedUsers'], (result) => {
      let users = result.blockedUsers || [];
      const username = request.username.replace('@', '').toLowerCase();
      if (!users.includes(username)) {
        users.push(username);
        chrome.storage.local.set({ blockedUsers: users }, () => {
          syncBlockedUsers(users);
        });
      }
      sendResponse({ success: true, users });
    });
    return true;
  } else if (request.action === 'removeBlockedUser') {
    chrome.storage.local.get(['blockedUsers'], (result) => {
      let users = result.blockedUsers || [];
      const username = request.username.replace('@', '').toLowerCase();
      users = users.filter(u => u !== username);
      chrome.storage.local.set({ blockedUsers: users }, () => {
        syncBlockedUsers(users);
      });
      sendResponse({ success: true, users });
    });
    return true;
  } else if (request.action === 'getBlockedUsers') {
    chrome.storage.local.get(['blockedUsers'], (result) => {
      sendResponse({ users: result.blockedUsers || [] });
    });
    return true;
  } else if (request.action === 'toggleUserBlock') {
    chrome.storage.local.set({ blockEnabled: request.enabled });
    sendResponse({ success: true, enabled: request.enabled });
  } else if (request.action === 'analyzeUser') {
    analyzeUser(request.username).then(result => {
      sendResponse({ success: true, data: result });
    }).catch(e => {
      sendResponse({ success: false, error: e.message });
    });
    return true;
  } else if (request.action === 'checkUserBlocked') {
    checkUserBlocked(request.username).then(result => {
      sendResponse({ success: true, data: result });
    }).catch(e => {
      sendResponse({ success: false, error: e.message });
    });
    return true;
  } else if (request.action === 'setBackendUrl') {
    chrome.storage.local.set({ backendUrl: request.url }, () => {
      sendResponse({ success: true });
    });
    return true;
  } else if (request.action === 'setJwtToken') {
    chrome.storage.local.set({ jwtToken: request.token }, () => {
      sendResponse({ success: true });
    });
    return true;
  } else if (request.action === 'getBackendConfig') {
    getBackendConfig().then(config => {
      sendResponse({ success: true, config });
    });
    return true;
  }
  return true;
});

chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    isBlocked: true,
    blockedUrls: tiktokUrls,
    blockedUsers: [],
    blockEnabled: true,
    backendUrl: DEFAULT_BACKEND_URL,
    jwtToken: ''
  });
});
