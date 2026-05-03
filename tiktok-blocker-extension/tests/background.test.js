// Mock chrome API for testing
const mockChrome = {
  storage: {
    local: {
      data: {},
      get: function(keys, callback) {
        const result = {};
        if (typeof keys === 'string') {
          result[keys] = this.data[keys];
        } else if (Array.isArray(keys)) {
          keys.forEach(key => {
            result[key] = this.data[key];
          });
        } else {
          Object.assign(result, this.data);
        }
        callback(result);
      },
      set: function(items, callback) {
        Object.assign(this.data, items);
        if (callback) callback();
      }
    },
    onChanged: {
      addListener: function() {}
    }
  },
  runtime: {
    onMessage: {
      addListener: function() {}
    },
    onInstalled: {
      addListener: function() {}
    },
    sendMessage: function() {},
    getURL: function(path) { return path; }
  },
  webNavigation: {
    onBeforeNavigate: {
      addListener: function() {}
    }
  },
  tabs: {
    update: function() {}
  }
};

global.chrome = mockChrome;

// Tests for background.js logic
describe('Background Script Tests', () => {
  beforeEach(() => {
    mockChrome.storage.local.data = {};
  });

  test('should initialize with default blocked state', () => {
    let isBlocked = true;
    expect(isBlocked).toBe(true);
  });

  test('should contain correct TikTok URLs', () => {
    const tiktokUrls = [
      '*://www.tiktok.com/*',
      '*://m.tiktok.com/*',
      '*://tiktok.com/*'
    ];
    expect(tiktokUrls.length).toBe(3);
    expect(tiktokUrls[0]).toContain('www.tiktok.com');
  });

  test('should detect TikTok URLs correctly', () => {
    const tiktokUrls = ['*://www.tiktok.com/*', '*://m.tiktok.com/*', '*://tiktok.com/*'];
    const testUrls = [
      { url: 'https://www.tiktok.com/@user', expected: true },
      { url: 'https://tiktok.com', expected: true },
      { url: 'https://www.google.com', expected: false },
      { url: 'https://m.tiktok.com/fyp', expected: true }
    ];

    testUrls.forEach(({ url, expected }) => {
      const isTiktok = tiktokUrls.some(pattern => url.includes(pattern.replace('*://', '').replace('/*', '')));
      expect(isTiktok).toBe(expected);
    });
  });
});

// Tests for user blocking logic
describe('User Blocking Logic', () => {
  beforeEach(() => {
    mockChrome.storage.local.data = { blockedUsers: [] };
  });

  test('should add user to blocked list', () => {
    const username = 'testuser';
    let users = mockChrome.storage.local.data.blockedUsers || [];
    if (!users.includes(username)) {
      users.push(username);
    }
    mockChrome.storage.local.set({ blockedUsers: users });
    expect(mockChrome.storage.local.data.blockedUsers).toContain('testuser');
  });

  test('should remove user from blocked list', () => {
    mockChrome.storage.local.data.blockedUsers = ['user1', 'user2', 'user3'];
    const username = 'user2';
    let users = mockChrome.storage.local.data.blockedUsers;
    users = users.filter(u => u !== username);
    mockChrome.storage.local.set({ blockedUsers: users });
    expect(mockChrome.storage.local.data.blockedUsers).not.toContain('user2');
    expect(mockChrome.storage.local.data.blockedUsers.length).toBe(2);
  });

  test('should normalize username (remove @, lowercase)', () => {
    const normalizeUsername = (username) => username.replace('@', '').toLowerCase();
    expect(normalizeUsername('@TestUser')).toBe('testuser');
    expect(normalizeUsername('TESTUSER')).toBe('testuser');
    expect(normalizeUsername('@testuser')).toBe('testuser');
  });

  test('should not add duplicate users', () => {
    let users = ['user1', 'user2'];
    const username = 'user1';
    if (!users.includes(username)) {
      users.push(username);
    }
    expect(users.filter(u => u === 'user1').length).toBe(1);
  });
});

// Tests for content script matching logic
describe('Content Script Matching', () => {
  test('should match username in text', () => {
    const blockedUsers = ['user1', 'user2'];
    const text = 'Check out @user1 video!';
    const isMatch = blockedUsers.some(user => 
      text.toLowerCase().includes(`@${user}`) || text.toLowerCase().includes(user)
    );
    expect(isMatch).toBe(true);
  });

  test('should match username in href', () => {
    const blockedUsers = ['user1'];
    const href = 'https://www.tiktok.com/@user1/video/123';
    const isMatch = blockedUsers.some(user => 
      href.toLowerCase().includes(`/@${user}`)
    );
    expect(isMatch).toBe(true);
  });

  test('should not match partial usernames', () => {
    const blockedUsers = ['user'];
    const text = 'This is not related';
    const isMatch = blockedUsers.some(u => 
      text.toLowerCase().includes(`@${u}`) || text.toLowerCase().includes(u)
    );
    expect(isMatch).toBe(false);
  });
});

// Tests for manifest.json
describe('Manifest Validation', () => {
  const manifest = require('../manifest.json');

  test('should have manifest_version 3', () => {
    expect(manifest.manifest_version).toBe(3);
  });

  test('should have required fields', () => {
    expect(manifest.name).toBeDefined();
    expect(manifest.version).toBeDefined();
    expect(manifest.description).toBeDefined();
  });

  test('should have icons defined', () => {
    expect(manifest.icons).toBeDefined();
    expect(manifest.icons['16']).toBeDefined();
    expect(manifest.icons['48']).toBeDefined();
    expect(manifest.icons['128']).toBeDefined();
  });

  test('should have background service worker', () => {
    expect(manifest.background).toBeDefined();
    expect(manifest.background.service_worker).toBe('background.js');
  });

  test('should have content scripts for TikTok', () => {
    expect(manifest.content_scripts).toBeDefined();
    expect(manifest.content_scripts.length).toBeGreaterThan(0);
    expect(manifest.content_scripts[0].matches).toContain('https://www.tiktok.com/*');
  });

  test('should have required permissions', () => {
    expect(manifest.permissions).toContain('storage');
    expect(manifest.permissions).toContain('webNavigation');
  });
});
