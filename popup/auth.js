// auth.js - Authentication module for managing user sessions

class AuthManager {
  constructor() {
    this.apiBaseUrl = 'https://your-api-domain.com/api';
    this.tokenKey = 'authToken';
    this.userKey = 'userEmail';
    this.refreshTokenKey = 'refreshToken';
  }
  
  // Authenticate user with email and password
  async login(email, password) {
    try {
      const response = await fetch(`${this.apiBaseUrl}/auth/login`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.token) {
        // Store authentication data
        await this.storeAuthData({
          token: data.token,
          refreshToken: data.refreshToken,
          email: email,
          expiresAt: data.expiresAt
        });
        
        return { success: true, user: { email } };
      } else {
        return { 
          success: false, 
          error: data.message || 'Login failed. Please check your credentials.' 
        };
      }
    } catch (error) {
      console.error('Login error:', error);
      return { 
        success: false, 
        error: 'Network error. Please check your internet connection.' 
      };
    }
  }
  
  // Register new user
  async signup(userData) {
    try {
      const { name, email, password, confirmPassword } = userData;
      
      // Validation
      if (!name || !email || !password || !confirmPassword) {
        return { success: false, error: 'Please fill in all fields' };
      }
      
      if (password !== confirmPassword) {
        return { success: false, error: 'Passwords do not match' };
      }
      
      if (password.length < 6) {
        return { success: false, error: 'Password must be at least 6 characters long' };
      }
      
      if (!this.isValidEmail(email)) {
        return { success: false, error: 'Please enter a valid email address' };
      }
      
      const response = await fetch(`${this.apiBaseUrl}/auth/signup`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name,
          email,
          password,
          confirm: confirmPassword,
          agree: 1
        }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.token) {
        // Store authentication data
        await this.storeAuthData({
          token: data.token,
          refreshToken: data.refreshToken,
          email: email,
          expiresAt: data.expiresAt
        });
        
        return { success: true, user: { email, name } };
      } else {
        return { 
          success: false, 
          error: data.message || 'Signup failed. Please try again.' 
        };
      }
    } catch (error) {
      console.error('Signup error:', error);
      return { 
        success: false, 
        error: 'Network error. Please check your internet connection.' 
      };
    }
  }
  
  // Logout user
  async logout() {
    try {
      const token = await this.getToken();
      
      if (token) {
        // Notify server about logout
        try {
          await fetch(`${this.apiBaseUrl}/auth/logout`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'application/json'
            }
          });
        } catch (error) {
          console.error('Server logout error:', error);
          // Continue with local logout even if server request fails
        }
      }
      
      // Clear local storage
      await chrome.storage.sync.remove([
        this.tokenKey, 
        this.userKey, 
        this.refreshTokenKey,
        'tokenExpiresAt'
      ]);
      
      return { success: true };
    } catch (error) {
      console.error('Logout error:', error);
      return { success: false, error: 'Logout failed' };
    }
  }
  
  // Check if user is authenticated
  async isAuthenticated() {
    try {
      const token = await this.getToken();
      if (!token) return false;
      
      // Check if token is expired
      const expiresAt = await this.getTokenExpiration();
      if (expiresAt && new Date() >= new Date(expiresAt)) {
        // Try to refresh token
        const refreshed = await this.refreshToken();
        return refreshed;
      }
      
      return true;
    } catch (error) {
      console.error('Auth check error:', error);
      return false;
    }
  }
  
  // Get stored authentication token
  async getToken() {
    try {
      const result = await chrome.storage.sync.get(this.tokenKey);
      return result[this.tokenKey];
    } catch (error) {
      console.error('Get token error:', error);
      return null;
    }
  }
  
  // Get user information
  async getUser() {
    try {
      const result = await chrome.storage.sync.get([this.userKey]);
      return result[this.userKey] ? { email: result[this.userKey] } : null;
    } catch (error) {
      console.error('Get user error:', error);
      return null;
    }
  }
  
  // Refresh authentication token
  async refreshToken() {
    try {
      const refreshToken = await this.getRefreshToken();
      if (!refreshToken) return false;
      
      const response = await fetch(`${this.apiBaseUrl}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      });
      
      const data = await response.json();
      
      if (response.ok && data.token) {
        // Update stored token
        await chrome.storage.sync.set({
          [this.tokenKey]: data.token,
          tokenExpiresAt: data.expiresAt
        });
        
        return true;
      } else {
        // Refresh failed, user needs to login again
        await this.logout();
        return false;
      }
    } catch (error) {
      console.error('Token refresh error:', error);
      return false;
    }
  }
  
  // Make authenticated API request
  async makeAuthenticatedRequest(url, options = {}) {
    try {
      const token = await this.getToken();
      if (!token) {
        throw new Error('No authentication token available');
      }
      
      const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`,
        ...options.headers
      };
      
      const response = await fetch(url, {
        ...options,
        headers
      });
      
      // Handle token expiration
      if (response.status === 401) {
        const refreshed = await this.refreshToken();
        if (refreshed) {
          // Retry request with new token
          const newToken = await this.getToken();
          headers['Authorization'] = `Bearer ${newToken}`;
          
          return await fetch(url, {
            ...options,
            headers
          });
        } else {
          throw new Error('Authentication required');
        }
      }
      
      return response;
    } catch (error) {
      console.error('Authenticated request error:', error);
      throw error;
    }
  }
  
  // Private helper methods
  async storeAuthData(data) {
    try {
      await chrome.storage.sync.set({
        [this.tokenKey]: data.token,
        [this.userKey]: data.email,
        [this.refreshTokenKey]: data.refreshToken,
        tokenExpiresAt: data.expiresAt
      });
    } catch (error) {
      console.error('Store auth data error:', error);
      throw error;
    }
  }
  
  async getRefreshToken() {
    try {
      const result = await chrome.storage.sync.get(this.refreshTokenKey);
      return result[this.refreshTokenKey];
    } catch (error) {
      console.error('Get refresh token error:', error);
      return null;
    }
  }
  
  async getTokenExpiration() {
    try {
      const result = await chrome.storage.sync.get('tokenExpiresAt');
      return result.tokenExpiresAt;
    } catch (error) {
      console.error('Get token expiration error:', error);
      return null;
    }
  }
  
  isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }
  
  // Event handlers for auth state changes
  onAuthStateChanged(callback) {
    // Listen for storage changes to detect auth state changes
    chrome.storage.onChanged.addListener((changes, namespace) => {
      if (namespace === 'sync' && changes[this.tokenKey]) {
        const newToken = changes[this.tokenKey].newValue;
        const oldToken = changes[this.tokenKey].oldValue;
        
        if (newToken && !oldToken) {
          // User logged in
          callback('login');
        } else if (!newToken && oldToken) {
          // User logged out
          callback('logout');
        }
      }
    });
  }
}

// Export singleton instance
const authManager = new AuthManager();

// Make available globally for other scripts
if (typeof window !== 'undefined') {
  window.authManager = authManager;
}

// For use in service worker/background script
if (typeof self !== 'undefined') {
  self.authManager = authManager;
}