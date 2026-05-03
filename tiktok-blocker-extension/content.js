// TikTok Blocker - Content Script
// Radi direktno na tiktok.com kada si ulogiran

let blockedUsers = [];
let reportReason = "misinformation";
let autoBlockEnabled = true;
let autoReportEnabled = true;
let backendUrl = 'http://localhost:8000';
let jwtToken = null;

chrome.storage.local.get(['blockedUsers', 'autoBlockEnabled', 'autoReportEnabled', 'reportReason', 'backendUrl', 'jwtToken'], (result) => {
  blockedUsers = result.blockedUsers || [];
  autoBlockEnabled = result.autoBlockEnabled !== false;
  autoReportEnabled = result.autoReportEnabled !== false;
  reportReason = result.reportReason || "misinformation";
  backendUrl = (result.backendUrl || 'http://localhost:8000').replace(/\/+$/, '');
  jwtToken = result.jwtToken || null;
  if (blockedUsers.length > 0) {
    startMonitoring();
  }
});

chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === 'local') {
    if (changes.blockedUsers) {
      blockedUsers = changes.blockedUsers.newValue || [];
    }
    if (changes.autoBlockEnabled) {
      autoBlockEnabled = changes.autoBlockEnabled.newValue !== false;
    }
    if (changes.autoReportEnabled) {
      autoReportEnabled = changes.autoReportEnabled.newValue !== false;
    }
    if (changes.reportReason) {
      reportReason = changes.reportReason.newValue || "misinformation";
    }
    if (changes.backendUrl) {
      backendUrl = (changes.backendUrl.newValue || 'http://localhost:8000').replace(/\/+$/, '');
    }
    if (changes.jwtToken) {
      jwtToken = changes.jwtToken.newValue || null;
    }
  }
});

async function apiCall(endpoint, options = {}) {
  try {
    const url = `${backendUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      ...(jwtToken ? { 'Authorization': `Bearer ${jwtToken}` } : {}),
      ...options.headers
    };
    const response = await fetch(url, { ...options, headers, signal: AbortSignal.timeout(5000) });
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }
    return await response.json();
  } catch (e) {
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

function injectRiskBadge(username, riskData) {
  removeExistingBadge();

  const badge = document.createElement('div');
  badge.id = 'tiktok-blocker-risk-badge';
  badge.style.cssText = `
    position: fixed;
    top: 80px;
    right: 20px;
    z-index: 10000;
    padding: 10px 16px;
    border-radius: 8px;
    font-family: Arial, sans-serif;
    font-size: 14px;
    font-weight: bold;
    box-shadow: 0 2px 8px rgba(0,0,0,0.3);
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 280px;
  `;

  const score = riskData?.risk_score ?? riskData?.riskScore ?? null;
  const level = riskData?.risk_level ?? riskData?.riskLevel ?? null;
  const isBlocked = riskData?.is_blocked ?? riskData?.isBlocked ?? false;

  let color, bgColor, text;

  if (isBlocked) {
    color = '#fff';
    bgColor = '#000';
    text = `@${username} — BLOCKED`;
  } else if (score !== null) {
    if (score >= 70) {
      color = '#fff';
      bgColor = '#dc2626';
      text = `@${username} — HIGH RISK (${score}%)`;
    } else if (score >= 40) {
      color = '#000';
      bgColor = '#f59e0b';
      text = `@${username} — MEDIUM RISK (${score}%)`;
    } else {
      color = '#000';
      bgColor = '#22c55e';
      text = `@${username} — LOW RISK (${score}%)`;
    }
  } else if (level) {
    const lvl = level.toLowerCase();
    if (lvl.includes('high')) {
      color = '#fff';
      bgColor = '#dc2626';
      text = `@${username} — HIGH RISK`;
    } else if (lvl.includes('medium') || lvl.includes('med')) {
      color = '#000';
      bgColor = '#f59e0b';
      text = `@${username} — MEDIUM RISK`;
    } else {
      color = '#000';
      bgColor = '#22c55e';
      text = `@${username} — LOW RISK`;
    }
  } else {
    color = '#000';
    bgColor = '#e5e7eb';
    text = `@${username} — NO DATA`;
  }

  badge.style.color = color;
  badge.style.backgroundColor = bgColor;
  badge.textContent = text;

  const closeBtn = document.createElement('span');
  closeBtn.textContent = '×';
  closeBtn.style.cssText = `
    cursor: pointer;
    margin-left: 8px;
    font-size: 18px;
    line-height: 1;
    opacity: 0.8;
  `;
  closeBtn.addEventListener('click', () => badge.remove());
  badge.appendChild(closeBtn);

  document.body.appendChild(badge);
}

function removeExistingBadge() {
  const existing = document.getElementById('tiktok-blocker-risk-badge');
  if (existing) existing.remove();
}

function startMonitoring() {
  const observer = new MutationObserver((mutations) => {
    if (blockedUsers.length === 0) return;

    for (const mutation of mutations) {
      if (mutation.addedNodes.length > 0) {
        processNewElements(mutation.addedNodes);
      }
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });

  processExistingElements();
  setInterval(processExistingElements, 3000);
}

function processNewElements(nodes) {
  nodes.forEach(node => {
    if (node.nodeType === Node.ELEMENT_NODE) {
      checkAndBlockElement(node);
      if (node.querySelectorAll) {
        node.querySelectorAll('[data-e2e="user-avatar"], a[href^="/@"], [data-e2e="user-name"]').forEach(el => {
          checkAndBlockElement(el);
        });
      }
    }
  });
}

function processExistingElements() {
  if (blockedUsers.length === 0) return;

  const selectors = [
    'a[href^="/@"]',
    '[data-e2e="user-name"]',
    '[data-e2e="user-post-item"]',
    'article',
    'div[data-e2e="feed-item"]',
    'div[data-e2e="user-post-item-desc"]',
    'span[class*="user"]',
    'h1[class*="username"]',
    'div[class*="author"]',
  ];

  selectors.forEach(selector => {
    document.querySelectorAll(selector).forEach(el => {
      checkAndBlockElement(el);
    });
  });

  if (window.location.pathname.startsWith('/@') && window.location.pathname.includes('/live')) {
    checkAndReportLive();
  }

  checkProfilePage();
}

async function checkProfilePage() {
  if (!window.location.pathname.startsWith('/@')) return;

  const match = window.location.pathname.match(/\/@([^/?]+)/);
  if (!match) return;

  const username = match[1].toLowerCase();

  const alreadyBlocked = blockedUsers.some(u => u.toLowerCase() === username);
  if (alreadyBlocked) {
    injectRiskBadge(username, { is_blocked: true });
    return;
  }

  const localCheck = await checkUserBlocked(username);
  if (localCheck?.is_blocked) {
    injectRiskBadge(username, localCheck);
    return;
  }

  const analysis = await analyzeUser(username);
  if (analysis) {
    injectRiskBadge(username, analysis);
  }
}

function checkAndBlockElement(el) {
  if (!autoBlockEnabled) return;

  const text = (el.textContent || '').toLowerCase();
  const href = (el.getAttribute('href') || '').toLowerCase();

  for (const username of blockedUsers) {
    const normalizedUsername = username.toLowerCase().replace('@', '');

    const isMatch =
      text.includes(`@${normalizedUsername}`) ||
      text.includes(normalizedUsername) ||
      href.includes(`/@${normalizedUsername}`) ||
      href.includes(`/${normalizedUsername}`);

    if (isMatch) {
      const target = el.closest(
        '[data-e2e="user-post-item"], article, div[data-e2e="feed-item"], div[class*="item"], div[class*="video"], li[class*="item"]'
      ) || el;

      if (target && target.style.display !== 'none') {
        target.style.display = 'none';
        target.style.visibility = 'hidden';
        target.style.height = '0';
        target.style.overflow = 'hidden';
        target.innerHTML = '';
      }
    }
  }
}

async function checkAndReportLive() {
  if (!autoReportEnabled) return;

  const currentPath = window.location.pathname;
  const usernameMatch = currentPath.match(/\/@([^/]+)/);
  if (!usernameMatch) return;

  const username = usernameMatch[1];

  if (!blockedUsers.some(u => u.toLowerCase() === username.toLowerCase())) return;

  if (window.lastReported === username) return;

  const liveIndicator = document.querySelector('[data-e2e="live-container"], [class*="live"]');
  if (!liveIndicator) return;

  window.lastReported = username;
  await reportUser(username);
}

async function reportUser(username) {
  if (!autoReportEnabled) return;

  try {
    const shareButton = document.querySelector('[data-e2e="share-icon"], button[aria-label="Share"]');
    if (shareButton) {
      shareButton.click();
      await sleep(1000);

      const reportButton = Array.from(document.querySelectorAll('div, span, button')).find(
        el => el.textContent.trim().toLowerCase() === 'report'
      );
      if (reportButton) {
        reportButton.click();
        await sleep(1000);

        const reasons = {
          "misinformation": ["misinformation", "false information", "fake news"],
          "harassment": ["harassment", "bullying", "hate speech"],
          "spam": ["spam", "fake engagement"],
          "dangerous": ["dangerous", "harmful"]
        };

        const reasonTexts = reasons[reportReason] || reasons["misinformation"];
        for (const reasonText of reasonTexts) {
          const reasonOption = Array.from(document.querySelectorAll('div, span, button')).find(
            el => el.textContent.toLowerCase().includes(reasonText)
          );
          if (reasonOption) {
            reasonOption.click();
            await sleep(1000);
            break;
          }
        }

        const submitButton = Array.from(document.querySelectorAll('button')).find(
          btn => btn.textContent.toLowerCase().includes('submit') || btn.textContent.toLowerCase().includes('report')
        );
        if (submitButton) {
          submitButton.click();
          console.log(`[TikTok Blocker] Reported @${username}`);
        }
      }
    }
  } catch (e) {
    console.error(`[TikTok Blocker] Failed to report @${username}:`, e);
  }
}

async function blockUserOnTikTok(username) {
  try {
    console.log(`[TikTok Blocker] Blocking @${username}...`);

    const userId = await getUserId(username);
    if (!userId) {
      console.error(`[TikTok Blocker] Could not get user ID for @${username}`);
      return false;
    }

    const response = await fetch('https://www.tiktok.com/passport/web/block/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: `block_user_id=${userId}&block_user_sec_uid=${userId}`,
      credentials: 'include'
    });

    if (response.ok) {
      const data = await response.json();
      if (data.status_code === 0 || (data.data && data.data.status_code === 0)) {
        console.log(`[TikTok Blocker] Successfully blocked @${username}`);
        return true;
      }
    }

    console.warn(`[TikTok Blocker] Block failed for @${username}, trying UI method...`);
    return await blockUserViaUI(username);
  } catch (e) {
    console.error(`[TikTok Blocker] Block error for @${username}:`, e);
    return await blockUserViaUI(username);
  }
}

async function getUserId(username) {
  try {
    const response = await fetch(`https://www.tiktok.com/@${username}`, {
      credentials: 'include'
    });
    const html = await response.text();

    const match = html.match(/"userId":"(\d+)"/) || html.match(/"secUid":"([^"]+)"/);
    if (match) return match[1];

    const scriptMatch = html.match(/<script id="SIGI_STATE"[^>]*>([\s\S]*?)<\/script>/);
    if (scriptMatch) {
      const data = JSON.parse(scriptMatch[1]);
      return data?.UserModule?.users?.[username]?.id ||
             data?.UserModule?.users?.[username]?.secUid;
    }
  } catch (e) {
    console.error(`[TikTok Blocker] GetUserId error:`, e);
  }
  return null;
}

async function blockUserViaUI(username) {
  try {
    window.location.href = `https://www.tiktok.com/@${username}`;
    await sleep(3000);

    const moreButton = document.querySelector('button[aria-label="More"]') ||
                       document.querySelector('[data-e2e="share-icon"]') ||
                       Array.from(document.querySelectorAll('button')).find(b =>
                         b.querySelector('svg') && !b.textContent.trim()
                       );

    if (moreButton) {
      moreButton.click();
      await sleep(1500);

      const blockButton = Array.from(document.querySelectorAll('div, span, button')).find(
        el => el.textContent.trim().toLowerCase() === 'block'
      );

      if (blockButton) {
        blockButton.click();
        await sleep(1000);

        const confirmButton = Array.from(document.querySelectorAll('button')).find(
          btn => btn.textContent.toLowerCase().includes('block')
        );

        if (confirmButton) {
          confirmButton.click();
          console.log(`[TikTok Blocker] Blocked @${username} via UI`);
          return true;
        }
      }
    }
  } catch (e) {
    console.error(`[TikTok Blocker] UI block error:`, e);
  }
  return false;
}

async function blockAllUsers() {
  const results = {};
  for (const username of blockedUsers) {
    results[username] = await blockUserOnTikTok(username);
    await sleep(2000);
  }
  return results;
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'blockUserNow') {
    blockUserOnTikTok(request.username).then(success => {
      sendResponse({ success, username: request.username });
    });
    return true;
  }
  if (request.action === 'blockAllUsers') {
    blockAllUsers().then(results => {
      sendResponse({ results });
    });
    return true;
  }
  if (request.action === 'reportUserNow') {
    reportReason = request.reason || 'misinformation';
    reportUser(request.username).then(() => {
      sendResponse({ success: true, username: request.username });
    });
    return true;
  }
  if (request.action === 'analyzeUser') {
    analyzeUser(request.username).then(result => {
      sendResponse({ success: true, data: result });
    }).catch(e => {
      sendResponse({ success: false, error: e.message });
    });
    return true;
  }
  if (request.action === 'checkUserBlocked') {
    checkUserBlocked(request.username).then(result => {
      sendResponse({ success: true, data: result });
    }).catch(e => {
      sendResponse({ success: false, error: e.message });
    });
    return true;
  }
});

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

console.log('[TikTok Blocker] Content script loaded');
