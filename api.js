// api.js - Centralized API service for bookmark operations

class BookmarkAPI {
  constructor() {
    this.baseUrl = 'https://your-api-domain.com/api';
    this.endpoints = {
      bookmarks: '/bookmarks',
      sync: '/bookmarks/sync',
      search: '/bookmarks/search',
      tags: '/bookmarks/tags',
      export: '/bookmarks/export',
      import: '/bookmarks/import'
    };
  }
  
  // Get authentication token
  async getAuthToken() {
    try {
      const result = await chrome.storage.sync.get('authToken');
      return result.authToken;
    } catch (error) {
      console.error('Error getting auth token:', error);
      return null;
    }
  }
  
  // Make authenticated request
  async makeRequest(endpoint, options = {}) {
    const token = await this.getAuthToken();
    if (!token) {
      throw new Error('No authentication token available');
    }
    
    const url = `${this.baseUrl}${endpoint}`;
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      ...options.headers
    };
    
    try {
      const response = await fetch(url, {
        ...options,
        headers
      });
      
      // Handle different response statuses
      if (response.status === 401) {
        // Token expired or invalid
        await this.handleAuthError();
        throw new Error('Authentication required');
      }
      
      if (response.status === 403) {
        throw new Error('Access forbidden');
      }
      
      if (response.status === 429) {
        throw new Error('Rate limit exceeded. Please try again later.');
      }
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Request failed with status ${response.status}`);
      }
      
      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      } else {
        return await response.text();
      }
    } catch (error) {
      console.error(`API request failed for ${endpoint}:`, error);
      throw error;
    }
  }
  
  // Handle authentication errors
  async handleAuthError() {
    try {
      // Clear stored auth data
      await chrome.storage.sync.remove(['authToken', 'userEmail', 'refreshToken']);
      
      // Notify user
      if (chrome.notifications) {
        chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon-48.png',
          title: 'Session Expired',
          message: 'Please log in again to continue using Cloud Bookmarks.'
        });
      }
    } catch (error) {
      console.error('Error handling auth error:', error);
    }
  }
  
  // Create a new bookmark
  async createBookmark(bookmarkData) {
    try {
      const bookmark = {
        title: bookmarkData.title,
        url: bookmarkData.url,
        description: bookmarkData.description || '',
        tags: bookmarkData.tags || [],
        favicon: bookmarkData.favicon || '',
        folder: bookmarkData.folder || 'default',
        created_at: bookmarkData.created_at || new Date().toISOString(),
        metadata: bookmarkData.metadata || {}
      };
      
      const response = await this.makeRequest(this.endpoints.bookmarks, {
        method: 'POST',
        body: JSON.stringify(bookmark)
      });
      
      return { success: true, bookmark: response };
    } catch (error) {
      console.error('Error creating bookmark:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Get all bookmarks
  async getBookmarks(options = {}) {
    try {
      const queryParams = new URLSearchParams();
      
      if (options.limit) queryParams.append('limit', options.limit);
      if (options.offset) queryParams.append('offset', options.offset);
      if (options.tag) queryParams.append('tag', options.tag);
      if (options.folder) queryParams.append('folder', options.folder);
      if (options.search) queryParams.append('search', options.search);
      if (options.sortBy) queryParams.append('sortBy', options.sortBy);
      if (options.sortOrder) queryParams.append('sortOrder', options.sortOrder);
      
      const endpoint = `${this.endpoints.bookmarks}?${queryParams.toString()}`;
      const response = await this.makeRequest(endpoint);
      return { success: true, bookmarks: response.bookmarks || response };
    } catch (error) {
      console.error('Error getting bookmarks:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Update an existing bookmark
  async updateBookmark(bookmarkId, updateData) {
    try {
      const endpoint = `${this.endpoints.bookmarks}/${bookmarkId}`;
      const response = await this.makeRequest(endpoint, {
        method: 'PUT',
        body: JSON.stringify(updateData)
      });
      return { success: true, bookmark: response };
    } catch (error) {
      console.error('Error updating bookmark:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Delete a bookmark
  async deleteBookmark(bookmarkId) {
    try {
      const endpoint = `${this.endpoints.bookmarks}/${bookmarkId}`;
      await this.makeRequest(endpoint, {
        method: 'DELETE'
      });
      return { success: true };
    } catch (error) {
      console.error('Error deleting bookmark:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Sync bookmarks with the cloud
  async syncBookmarks(bookmarks) {
    try {
      const response = await this.makeRequest(this.endpoints.sync, {
        method: 'POST',
        body: JSON.stringify({ bookmarks })
      });
      return { success: true, result: response };
    } catch (error) {
      console.error('Error syncing bookmarks:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Search bookmarks
  async searchBookmarks(query) {
    try {
      const endpoint = `${this.endpoints.search}?q=${encodeURIComponent(query)}`;
      const response = await this.makeRequest(endpoint);
      return { success: true, bookmarks: response.bookmarks || response };
    } catch (error) {
      console.error('Error searching bookmarks:', error);
      return { success: false, error: error.message };
    }
  }
  
  // Get all tags
  async getTags() {
    try {
      const response = await this.makeRequest(this.endpoints.tags);
      return { success: true, tags: response.tags || response };
    } catch (error) {
      console.error('Error getting tags:', error);
      return { success: false, error: error.message };
    }
  }
}

// If needed, export BookmarkAPI (for example, when using modules)
// export default BookmarkAPI;