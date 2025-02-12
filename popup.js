document.addEventListener('DOMContentLoaded', function() {
  const refreshButton = document.getElementById('refreshButton');
  const lastUpdateSpan = document.getElementById('lastUpdate');
  const folder1Status = document.getElementById('folder1Status');
  const folder2Status = document.getElementById('folder2Status');
  
  // Update status on popup open
  updateStatus();
  
  refreshButton.addEventListener('click', async function() {
    refreshButton.disabled = true;
    refreshButton.textContent = 'Updating...';
    
    try {
      // Send message to background script to update bookmarks
      await chrome.runtime.sendMessage({ action: 'updateBookmarks' });
      updateStatus();
    } catch (error) {
      console.error('Error updating bookmarks:', error);
    } finally {
      refreshButton.disabled = false;
      refreshButton.textContent = 'Refresh Now';
    }
  });
  
  async function updateStatus() {
    try {
      const bookmarkBar = await chrome.bookmarks.getChildren('1');
      
      // Update status for each folder
      updateFolderStatus('API Bookmarks 1', folder1Status, bookmarkBar);
      updateFolderStatus('API Bookmarks 2', folder2Status, bookmarkBar);
      
      // Update last update time
      const now = new Date().toLocaleString();
      lastUpdateSpan.textContent = now;
    } catch (error) {
      console.error('Error updating status:', error);
    }
  }
  
  async function updateFolderStatus(folderName, statusElement, bookmarkBar) {
    const folder = bookmarkBar.find(b => b.title === folderName);
    if (folder) {
      const bookmarks = await chrome.bookmarks.getChildren(folder.id);
      statusElement.textContent = `${bookmarks.length} bookmarks`;
    } else {
      statusElement.textContent = 'Folder not found';
    }
  }
});
