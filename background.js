// Configuration for bookmark folders
const FOLDER_NAMES = ['News Feed 1', 'News Feed 2'];
const API_URL = 'https://newsscroller.midrehov.com/42/6x7.php?v=json&channel=58';
const UPDATE_INTERVAL = 60; // minutes

// Initialize bookmark folders
chrome.runtime.onInstalled.addListener(async () => {
  await initializeBookmarkFolders();
  // Set up alarm for periodic updates
  chrome.alarms.create('updateBookmarks', {
    periodInMinutes: UPDATE_INTERVAL
  });
});

// Listen for alarm to update bookmarks
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === 'updateBookmarks') {
    updateAllBookmarks();
  }
});

async function initializeBookmarkFolders() {
  const bookmarkBar = await chrome.bookmarks.getChildren('1');
  
  for (const folderName of FOLDER_NAMES) {
    const existingFolder = bookmarkBar.find(b => b.title === folderName);
    if (!existingFolder) {
      await chrome.bookmarks.create({
        parentId: '1',
        title: folderName
      });
    }
  }
  
  // Initial update of bookmarks
  await updateAllBookmarks();
}

async function updateAllBookmarks() {
  try {
    const response = await fetch(API_URL);
    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    
    // Get the items array from the response
    const items = data.items || [];
    
    // Split the news items between the two folders
    const totalItems = items.length;
    const halfPoint = Math.ceil(totalItems / 2);
    
    const folderData = {
      [FOLDER_NAMES[0]]: items.slice(0, halfPoint),
      [FOLDER_NAMES[1]]: items.slice(halfPoint)
    };
    
    // Update each folder with the API data
    for (const folderName of FOLDER_NAMES) {
      await updateFolderBookmarks(folderName, folderData);
    }
  } catch (error) {
    console.error('Error updating bookmarks:', error);
  }
}

async function updateFolderBookmarks(folderName, data) {
  const bookmarkBar = await chrome.bookmarks.getChildren('1');
  const folder = bookmarkBar.find(b => b.title === folderName);
  
  if (!folder) {
    console.error(`Folder ${folderName} not found`);
    return;
  }
  
  // Remove existing bookmarks
  const existingBookmarks = await chrome.bookmarks.getChildren(folder.id);
  for (const bookmark of existingBookmarks) {
    await chrome.bookmarks.remove(bookmark.id);
  }
  
  // Add new bookmarks from API data
  const bookmarks = data[folderName] || [];
  for (const item of bookmarks) {
    // Clean up the link URL by removing the redirect wrapper if present
    let cleanUrl = item.link;
    try {
      const url = new URL(item.link);
      const actualLink = url.searchParams.get('link');
      if (actualLink) {
        cleanUrl = actualLink;
      }
    } catch (e) {
      console.error('Error parsing URL:', e);
    }

    await chrome.bookmarks.create({
      parentId: folder.id,
      title: item.title || item.description || 'No Title',
      url: cleanUrl
    });
  }
}
