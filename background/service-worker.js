// background.js - Service Worker for Chrome Extension

// API Configuration
const API_BASE_URL = 'https://your-api-domain.com/api';

// Initialize extension
chrome.runtime.onInstalled.addListener(() => {
  console.log('Cloud Bookmark Sync extension installed');
  createContextMenu();
});

// Create context menu
function createContextMenu() {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'saveToCloudBookmarksPage',
      title: 'Save Page to Cloud Bookmarks',
      contexts: ['page']
    });
    
    chrome.contextMenus.create({
      id: 'saveToCloudBookmarksLink',
      title: 'Save Link to Cloud Bookmarks',
      contexts: ['link']
    });
  });
}

// Handle context menu clicks
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const token = await getStoredToken();
  
  if (!token) {
    // User not authenticated, show popup
    chrome.action.openPopup();
    return;
  }
  
  try {
    let bookmarkData;
    
    if (info.menuItemId === 'saveToCloudBookmarksPage') {
      // Save current page
      bookmarkData = {
        title: tab.title || 'Untitled Page',
        url: tab.url,
        tags: [],
        favicon: tab.favIconUrl || '',
        created_at: new Date().toISOString()
      };
    } else if (info.menuItemId === 'saveToCloudBookmarksLink') {
      // Save linked page
      bookmarkData = {
        title: info.linkText || info.linkUrl || 'Untitled Link',
        url: info.linkUrl,
        tags: [],
        favicon: '',
        created_at: new Date().toISOString()
      };
    }
    
    if (bookmarkData) {
      const success = await saveBookmarkToAPI(bookmarkData, token);
      
      if (success) {
        // Show notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon-48.png',
          title: 'Bookmark Saved',
          message: `"${bookmarkData.title}" has been saved to your cloud bookmarks.`
        });
      } else {
        // Show error notification
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon-48.png',
          title: 'Save Failed',
          message: 'Failed to save bookmark. Please try again.'
        });
      }
    }
  } catch (error) {
    console.error('Context menu save error:', error);
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon-48.png',
      title: 'Save Failed',
      message: 'An error occurred while saving the bookmark.'
    });
  }
});

// Handle messages from popup and content scripts
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.action) {
    case 'syncBookmarks':
      handleSyncBookmarks()
        .then(result => sendResponse(result))
        .catch(error => {
          console.error('Sync error:', error);
          sendResponse({ success: false, error: error.message });
        });
      return true; // Keep message channel open for async response
      
    case 'bookmarkSaved':
      // Handle bookmark saved event from popup
      console.log('Bookmark saved:', message.bookmark);
      break;
      
    case 'getPageInfo':
      // Get current page information
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          sendResponse({
            title: tabs[0].title,
            url: tabs[0].url,
            favicon: tabs[0].favIconUrl
          });
        }
      });
      return true;
  }
});

// Sync bookmarks between local Chrome bookmarks and cloud
async function handleSyncBookmarks() {
  try {
    const token = await getStoredToken();
    if (!token) {
      throw new Error('User not authenticated');
    }
    
    // Get cloud bookmarks
    const cloudBookmarks = await getCloudBookmarks(token);
    
    // Get local Chrome bookmarks
    const localBookmarks = await getChromeBookmarks();
    
    // Create a sync folder if it doesn't exist
    let syncFolder = await findOrCreateSyncFolder();
    
    let syncCount = 0;
    
    // Add cloud bookmarks to local Chrome bookmarks
    for (const cloudBookmark of cloudBookmarks) {
      const exists = localBookmarks.some(local => local.url === cloudBookmark.url);
      
      if (!exists) {
        await chrome.bookmarks.create({
          parentId: syncFolder.id,
          title: cloudBookmark.title,
          url: cloudBookmark.url
        });
        syncCount++;
      }
    }
    
    // Upload local bookmarks that don't exist in cloud
    for (const localBookmark of localBookmarks) {
      if (localBookmark.url && !cloudBookmarks.some(cloud => cloud.url === localBookmark.url)) {
        const bookmarkData = {
          title: localBookmark.title,
          url: localBookmark.url,
          tags: [],
          favicon: '',
          created_at: new Date().toISOString()
        };
        
        const saved = await saveBookmarkToAPI(bookmarkData, token);
        if (saved) syncCount++;
      }
    }
    
    return { success: true, count: syncCount };
  } catch (error) {
    console.error('Sync error:', error);
    return { success: false, error: error.message };
  }
}

// API Functions
async function saveBookmarkToAPI(bookmarkData, token) {
  try {
    const response = await fetch(`${API_BASE_URL}/bookmarks`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(bookmarkData)
    });
    
    return response.ok;
  } catch (error) {
    console.error('API save error:', error);
    return false;
  }
}

async function getCloudBookmarks(token) {
  try {
    const response = await fetch(`${API_BASE_URL}/bookmarks`, {
      headers: {
        'Authorization': `Bearer ${token}`
      }
    });
    
    if (response.ok) {
      const data = await response.json();
      return data.bookmarks || [];
    }
    
    return [];
  } catch (error) {
    console.error('API get bookmarks error:', error);
    return [];
  }
}

// Chrome Bookmarks Functions
async function getChromeBookmarks() {
  try {
    const bookmarkTree = await chrome.bookmarks.getTree();
    const allBookmarks = [];
    
    function extractBookmarks(nodes) {
      for (const node of nodes) {
        if (node.url) {
          allBookmarks.push(node);
        }
        if (node.children) {
          extractBookmarks(node.children);
        }
      }
    }
    
    extractBookmarks(bookmarkTree);
    return allBookmarks;
  } catch (error) {
    console.error('Error getting Chrome bookmarks:', error);
    return [];
  }
}

async function findOrCreateSyncFolder() {
  try {
    // First, try to find existing sync folder
    const bookmarkTree = await chrome.bookmarks.getTree();
    let syncFolder = null;
    
    function findSyncFolder(nodes) {
      for (const node of nodes) {
        if (node.title === 'Cloud Bookmarks Sync' && !node.url) {
          syncFolder = node;
          return;
        }
        if (node.children) {
          findSyncFolder(node.children);
        }
      }
    }
    
    findSyncFolder(bookmarkTree);
    
    // If not found, create it in the bookmarks bar
    if (!syncFolder) {
      // Get bookmarks bar
      const bookmarksBar = await chrome.bookmarks.getChildren('1'); // '1' is usually bookmarks bar
      
      syncFolder = await chrome.bookmarks.create({
        parentId: '1',
        title: 'Cloud Bookmarks Sync'
      });
    }
    
    return syncFolder;
  } catch (error) {
    console.error('Error with sync folder:', error);
    // Fallback to bookmarks bar root
    return { id: '1' };
  }
}

// Utility Functions
async function getStoredToken() {
  try {
    const result = await chrome.storage.sync.get('authToken');
    return result.authToken;
  } catch (error) {
    console.error('Error getting stored token:', error);
    return null;
  }
}

// Periodic sync (every 30 minutes)
chrome.alarms.create('syncBookmarks', { periodInMinutes: 30 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'syncBookmarks') {
    const token = await getStoredToken();
    if (token) {
      try {
        await handleSyncBookmarks();
        console.log('Automatic sync completed');
      } catch (error) {
        console.error('Automatic sync failed:', error);
      }
    }
  }
});

// Handle token expiration
async function handleTokenExpiration() {
  try {
    await chrome.storage.sync.remove(['authToken', 'userEmail']);
    chrome.notifications.create({
      type: 'basic',
      iconUrl: 'icons/icon-48.png',
      title: 'Session Expired',
      message: 'Please log in again to continue syncing bookmarks.'
    });
  } catch (error) {
    console.error('Error handling token expiration:', error);
  }
}

// Check for network connectivity
async function checkNetworkStatus() {
  try {
    const response = await fetch(`${API_BASE_URL}/health`, {
      method: 'GET',
      timeout: 5000
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

