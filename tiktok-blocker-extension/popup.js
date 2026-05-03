const toggleBtn = document.getElementById('toggle');
const statusSpan = document.getElementById('status');
const userBlockToggle = document.getElementById('userBlockToggle');
const usernameInput = document.getElementById('usernameInput');
const addUserBtn = document.getElementById('addUser');
const userListDiv = document.getElementById('userList');
const blockNowBtn = document.getElementById('blockNowBtn');
const reportLiveBtn = document.getElementById('reportLiveBtn');
const blockAllBtn = document.getElementById('blockAllBtn');
const reasonSelect = document.getElementById('reasonSelect');
const backendUrlInput = document.getElementById('backendUrlInput');
const jwtTokenInput = document.getElementById('jwtTokenInput');
const saveSettingsBtn = document.getElementById('saveSettingsBtn');
const analyzeBtn = document.getElementById('analyzeBtn');
const analyzeUsernameInput = document.getElementById('analyzeUsernameInput');
const analysisSection = document.getElementById('analysisSection');
const analysisResult = document.getElementById('analysisResult');

let isBlocked = true;

chrome.runtime.sendMessage({ action: 'getBackendConfig' }, (response) => {
  if (response && response.success) {
    backendUrlInput.value = response.config.backendUrl || '';
    jwtTokenInput.value = response.config.jwtToken || '';
  }
});

chrome.runtime.sendMessage({ action: 'getBlockedUsers' }, (response) => {
  renderUserList(response.users);
});

chrome.runtime.sendMessage({ action: 'toggleBlock', blocked: isBlocked }, (response) => {
  updateStatus(response.status === 'blocked');
});

toggleBtn.addEventListener('click', () => {
  isBlocked = !isBlocked;
  chrome.runtime.sendMessage({ action: 'toggleBlock', blocked: isBlocked }, (response) => {
    updateStatus(response.status === 'blocked');
  });
});

userBlockToggle.addEventListener('change', () => {
  chrome.storage.local.set({ autoBlockEnabled: userBlockToggle.checked });
});

addUserBtn.addEventListener('click', () => {
  const username = usernameInput.value.trim();
  if (username) {
    chrome.runtime.sendMessage({ action: 'addBlockedUser', username }, (response) => {
      renderUserList(response.users);
      usernameInput.value = '';
    });
  }
});

usernameInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    addUserBtn.click();
  }
});

if (blockNowBtn) {
  blockNowBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
      blockNowBtn.textContent = 'Blocking...';
      blockNowBtn.disabled = true;

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tiktokTab = tabs.find(t => t.url && t.url.includes('tiktok.com'));
        if (tiktokTab) {
          chrome.tabs.sendMessage(tiktokTab.id, { action: 'blockUserNow', username: username.replace('@', '') }, (response) => {
            blockNowBtn.textContent = 'Block Now';
            blockNowBtn.disabled = false;
            if (response && response.success) {
              alert(`@${username} blocked!`);
            } else {
              alert(`Failed to block @${username}. Make sure you are on TikTok.`);
            }
          });
        } else {
          chrome.tabs.create({ url: `https://www.tiktok.com/@${username.replace('@', '')}` }, (tab) => {
            setTimeout(() => {
              chrome.tabs.sendMessage(tab.id, { action: 'blockUserNow', username: username.replace('@', '') }, (response) => {
                blockNowBtn.textContent = 'Block Now';
                blockNowBtn.disabled = false;
              });
            }, 5000);
          });
        }
      });
    }
  });
}

if (reportLiveBtn) {
  reportLiveBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
      const reason = reasonSelect ? reasonSelect.value : 'misinformation';
      reportLiveBtn.textContent = 'Reporting...';
      reportLiveBtn.disabled = true;

      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tiktokTab = tabs.find(t => t.url && t.url.includes('tiktok.com'));
        if (tiktokTab) {
          chrome.tabs.sendMessage(tiktokTab.id, { action: 'reportUserNow', username: username.replace('@', ''), reason }, (response) => {
            reportLiveBtn.textContent = 'Report Live';
            reportLiveBtn.disabled = false;
            if (response && response.success) {
              alert(`@${username} reported!`);
            } else {
              alert(`Failed to report @${username}. Make sure you are on TikTok.`);
            }
          });
        } else {
          chrome.tabs.create({ url: `https://www.tiktok.com/@${username.replace('@', '')}/live` }, (tab) => {
            setTimeout(() => {
              chrome.tabs.sendMessage(tab.id, { action: 'reportUserNow', username: username.replace('@', ''), reason }, (response) => {
                reportLiveBtn.textContent = 'Report Live';
                reportLiveBtn.disabled = false;
              });
            }, 5000);
          });
        }
      });
    }
  });
}

if (blockAllBtn) {
  blockAllBtn.addEventListener('click', () => {
    chrome.runtime.sendMessage({ action: 'getBlockedUsers' }, (response) => {
      if (response.users && response.users.length > 0) {
        blockAllBtn.textContent = 'Blocking All...';
        blockAllBtn.disabled = true;

        chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
          const tiktokTab = tabs.find(t => t.url && t.url.includes('tiktok.com'));
          if (tiktokTab) {
            chrome.tabs.sendMessage(tiktokTab.id, { action: 'blockAllUsers' }, (response) => {
              blockAllBtn.textContent = 'Block All Now';
              blockAllBtn.disabled = false;
              if (response && response.results) {
                const blocked = Object.values(response.results).filter(Boolean).length;
                alert(`Blocked ${blocked}/${response.users.length} users`);
              }
            });
          } else {
            chrome.tabs.create({ url: 'https://www.tiktok.com' }, (tab) => {
              setTimeout(() => {
                chrome.tabs.sendMessage(tab.id, { action: 'blockAllUsers' }, (response) => {
                  blockAllBtn.textContent = 'Block All Now';
                  blockAllBtn.disabled = false;
                });
              }, 5000);
            });
          }
        });
      }
    });
  });
}

if (saveSettingsBtn) {
  saveSettingsBtn.addEventListener('click', () => {
    const backendUrl = backendUrlInput.value.trim();
    const jwtToken = jwtTokenInput.value.trim();

    if (backendUrl) {
      chrome.runtime.sendMessage({ action: 'setBackendUrl', url: backendUrl }, () => {});
    }
    chrome.runtime.sendMessage({ action: 'setJwtToken', token: jwtToken }, () => {});

    saveSettingsBtn.textContent = 'Saved!';
    saveSettingsBtn.disabled = true;
    setTimeout(() => {
      saveSettingsBtn.textContent = 'Save Settings';
      saveSettingsBtn.disabled = false;
    }, 1500);
  });
}

if (analyzeBtn) {
  analyzeBtn.addEventListener('click', () => {
    const username = analyzeUsernameInput.value.trim();
    if (!username) return;

    analyzeBtn.textContent = 'Analyzing...';
    analyzeBtn.disabled = true;
    analysisSection.classList.add('visible');
    analysisResult.innerHTML = '<div style="color:#666;font-size:12px;">Analyzing...</div>';

    chrome.runtime.sendMessage({ action: 'analyzeUser', username }, (response) => {
      analyzeBtn.textContent = 'Analyze';
      analyzeBtn.disabled = false;

      if (response && response.success && response.data) {
        renderAnalysisResult(username, response.data);
      } else {
        analysisResult.innerHTML = `
          <div class="risk-badge risk-none">No backend data available</div>
          <div class="analysis-details">
            <div>Backend may be offline or unreachable.</div>
            <div>Check your backend URL and connection.</div>
          </div>
        `;
      }
    });
  });
}

analyzeUsernameInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    analyzeBtn.click();
  }
});

function renderAnalysisResult(username, data) {
  const score = data.risk_score ?? data.riskScore ?? null;
  const level = data.risk_level ?? data.riskLevel ?? null;
  const isBlocked = data.is_blocked ?? data.isBlocked ?? false;
  const flags = data.flags ?? data.flags ?? [];
  const details = data.details ?? data.details ?? null;

  let riskClass = 'risk-none';
  let riskText = 'NO DATA';

  if (isBlocked) {
    riskClass = 'risk-none';
    riskText = 'BLOCKED';
  } else if (score !== null) {
    if (score >= 70) {
      riskClass = 'risk-high';
      riskText = `HIGH RISK (${score}%)`;
    } else if (score >= 40) {
      riskClass = 'risk-medium';
      riskText = `MEDIUM RISK (${score}%)`;
    } else {
      riskClass = 'risk-low';
      riskText = `LOW RISK (${score}%)`;
    }
  } else if (level) {
    const lvl = level.toLowerCase();
    if (lvl.includes('high')) {
      riskClass = 'risk-high';
      riskText = `HIGH RISK`;
    } else if (lvl.includes('medium') || lvl.includes('med')) {
      riskClass = 'risk-medium';
      riskText = `MEDIUM RISK`;
    } else {
      riskClass = 'risk-low';
      riskText = `LOW RISK`;
    }
  }

  let html = `<div class="risk-badge ${riskClass}">@${username} — ${riskText}</div>`;
  html += '<div class="analysis-details">';

  if (flags && flags.length > 0) {
    html += '<div><strong>Flags:</strong></div>';
    flags.forEach(flag => {
      html += `<div>&bull; ${flag}</div>`;
    });
  }

  if (details) {
    if (details.follower_ratio !== undefined) {
      html += `<div>Follower ratio: ${details.follower_ratio}</div>`;
    }
    if (details.account_age_days !== undefined) {
      html += `<div>Account age: ${details.account_age_days} days</div>`;
    }
    if (details.verification_status !== undefined) {
      html += `<div>Verified: ${details.verification_status}</div>`;
    }
  }

  if (isBlocked) {
    html += '<div style="color:#dc2626;font-weight:bold;margin-top:6px;">This user is in your blocked list.</div>';
  }

  html += '</div>';
  analysisResult.innerHTML = html;
}

function updateStatus(blocked) {
  statusSpan.textContent = blocked ? 'Blocked' : 'Unblocked';
  toggleBtn.textContent = blocked ? 'Unblock TikTok' : 'Block TikTok';
}

function renderUserList(users) {
  userListDiv.innerHTML = '';
  users.forEach(username => {
    const userItem = document.createElement('div');
    userItem.className = 'user-item';

    const usernameSpan = document.createElement('span');
    usernameSpan.textContent = `@${username}`;

    const removeBtn = document.createElement('button');
    removeBtn.textContent = 'Remove';
    removeBtn.addEventListener('click', () => {
      chrome.runtime.sendMessage({ action: 'removeBlockedUser', username }, (response) => {
        renderUserList(response.users);
      });
    });

    userItem.appendChild(usernameSpan);
    userItem.appendChild(removeBtn);
    userListDiv.appendChild(userItem);
  });
}

chrome.runtime.sendMessage({ action: 'toggleBlock', blocked: isBlocked }, (response) => {
  updateStatus(response.status === 'blocked');
});
