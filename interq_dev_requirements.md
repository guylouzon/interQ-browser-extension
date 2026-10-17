# InterQ Chrome Extension - Development Requirements

## 🎯 Project Overview

Cloud-backed bookmark synchronization Chrome extension with user authentication, supporting both right-click context menu and popup UI bookmark saving.

---

## 📁 Project Structure

```
interq-chrome-extension/
├── manifest.json
├── background/
│   ├── background.js
│   └── service-worker.js
├── popup/
│   ├── popup.html
│   ├── popup.js
│   ├── popup.css
│   └── auth.js
├── content/
│   ├── content.js
│   └── content.css
├── api/
│   ├── api.js
│   └── config.js
├── utils/
│   ├── storage.js
│   ├── validation.js
│   └── constants.js
├── assets/
│   ├── icons/
│   │   ├── icon16.png
│   │   ├── icon48.png
│   │   └── icon128.png
│   └── styles/
│       └── common.css
└── tests/
    ├── unit/
    └── integration/
```

---

## 📋 Core Files Specifications

### 1. `manifest.json`
**Purpose**: Chrome extension configuration and permissions
**Dependencies**: None

```json
{
  "manifest_version": 3,
  "name": "InterQ Cloud Bookmarks",
  "version": "1.0.0",
  "description": "Cloud-backed bookmark synchronization with authentication",
  "permissions": [
    "bookmarks",
    "contextMenus",
    "storage",
    "activeTab",
    "identity",
    "scripting"
  ],
  "host_permissions": [
    "https://api.interq.com/*"
  ],
  "background": {
    "service_worker": "background/service-worker.js"
  },
  "action": {
    "default_popup": "popup/popup.html",
    "default_title": "InterQ Bookmarks",
    "default_icon": {
      "16": "assets/icons/icon16.png",
      "48": "assets/icons/icon48.png",
      "128": "assets/icons/icon128.png"
    }
  },
  "content_scripts": [
    {
      "matches": ["<all_urls>"],
      "js": ["content/content.js"],
      "css": ["content/content.css"],
      "run_at": "document_end"
    }
  ],
  "web_accessible_resources": [
    {
      "resources": ["assets/*"],
      "matches": ["<all_urls>"]
    }
  ]
}
```

---

### 2. `background/service-worker.js`
**Purpose**: Main background service worker, handles context menus, API sync, and cross-component communication
**Dependencies**: `api/api.js`, `utils/storage.js`, `utils/constants.js`

**Key Functions:**
- `initializeExtension()`: Set up context menus and listeners
- `createContextMenus()`: Create right-click bookmark options
- `handleContextMenuClick(info, tab)`: Process context menu bookmark saves
- `syncBookmarks()`: Periodic sync with cloud API
- `handleAuthStateChange()`: Manage authentication state changes
- `broadcastMessage(message)`: Send messages to popup/content scripts

**Event Listeners:**
- `chrome.runtime.onInstalled`
- `chrome.contextMenus.onClicked`
- `chrome.runtime.onMessage`
- `chrome.tabs.onUpdated`

---

### 3. `popup/popup.html`
**Purpose**: Extension popup UI structure
**Dependencies**: `popup.css`, `popup.js`, `auth.js`

**UI Components:**
- Authentication forms (login/signup)
- Bookmark saving interface
- Settings and sync controls
- User profile section

**HTML Structure:**
```html
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="popup.css">
  <link rel="stylesheet" href="../assets/styles/common.css">
</head>
<body>
  <div id="app">
    <!-- Auth Views -->
    <div id="auth-container" class="view">
      <div id="login-form"></div>
      <div id="signup-form"></div>
    </div>
    
    <!-- Main App View -->
    <div id="main-container" class="view hidden">
      <div id="bookmark-form"></div>
      <div id="sync-controls"></div>
      <div id="user-profile"></div>
    </div>
    
    <!-- Loading/Error States -->
    <div id="loading-spinner" class="hidden"></div>
    <div id="error-message" class="hidden"></div>
  </div>
  
  <script src="auth.js"></script>
  <script src="popup.js"></script>
</body>
</html>
```

---

### 4. `popup/popup.js`
**Purpose**: Main popup logic and UI interactions
**Dependencies**: `auth.js`, `../api/api.js`, `../utils/storage.js`, `../utils/validation.js`

**Key Functions:**
- `initializePopup()`: Initialize popup UI based on auth state
- `renderBookmarkForm()`: Display current page bookmark form
- `handleBookmarkSave(formData)`: Process bookmark save from UI
- `toggleView(viewName)`: Switch between auth and main views
- `displayError(message)`: Show error messages to user
- `displaySuccess(message)`: Show success notifications
- `getCurrentPageInfo()`: Extract current tab URL and title
- `renderTagInput()`: Dynamic tag input functionality
- `handleSyncTrigger()`: Manual sync trigger

**Event Handlers:**
- Form submissions
- Button clicks
- Input validation
- Tab communication

---

### 5. `popup/auth.js`
**Purpose**: Authentication logic and UI management
**Dependencies**: `../api/api.js`, `../utils/storage.js`, `../utils/validation.js`

**Key Functions:**
- `renderLoginForm()`: Display login interface
- `renderSignupForm()`: Display registration interface
- `handleLogin(credentials)`: Process login attempt
- `handleSignup(userData)`: Process registration attempt
- `handleLogout()`: Clear auth state and tokens
- `validateAuthForm(formData)`: Client-side form validation
- `checkAuthState()`: Verify current authentication status
- `refreshToken()`: Handle token refresh logic
- `showAuthError(error)`: Display authentication errors

**Form Validation Rules:**
- Email format validation
- Password strength requirements
- Confirm password matching
- Terms agreement checkbox

---

### 6. `content/content.js`
**Purpose**: Page content interaction and metadata extraction
**Dependencies**: `../utils/constants.js`

**Key Functions:**
- `extractPageMetadata()`: Get page title, URL, description, keywords
- `highlightSelectedText()`: Handle text selection for bookmarks
- `injectBookmarkButton()`: Add floating bookmark button (optional feature)
- `handlePageLoad()`: Initialize content script functionality
- `communicateWithBackground()`: Send page data to background script
- `detectPageChanges()`: Monitor for SPA navigation changes

**Metadata Extraction:**
- Page title from `<title>` tag
- Meta description
- Meta keywords
- Open Graph tags
- Selected text content
- Page favicon URL

---

### 7. `api/api.js`
**Purpose**: Centralized API communication layer
**Dependencies**: `config.js`, `../utils/storage.js`

**Key Functions:**
- `makeAuthenticatedRequest(endpoint, options)`: Base API request with auth
- `login(credentials)`: POST `/api/auth/login`
- `signup(userData)`: POST `/api/auth/signup`
- `refreshToken()`: POST `/api/auth/refresh`
- `saveBookmark(bookmarkData)`: POST `/api/bookmarks`
- `getBookmarks(filters)`: GET `/api/bookmarks`
- `updateBookmark(id, data)`: PUT `/api/bookmarks/:id`
- `deleteBookmark(id)`: DELETE `/api/bookmarks/:id`
- `syncBookmarks()`: GET/POST bookmark synchronization

**Error Handling:**
- Network error recovery
- Token expiration handling
- Rate limiting responses
- API error code mapping

---

### 8. `api/config.js`
**Purpose**: API configuration and environment settings
**Dependencies**: None

**Configuration Options:**
```javascript
const API_CONFIG = {
  BASE_URL: 'https://api.interq.com',
  ENDPOINTS: {
    AUTH: {
      LOGIN: '/api/auth/login',
      SIGNUP: '/api/auth/signup',
      REFRESH: '/api/auth/refresh',
      LOGOUT: '/api/auth/logout'
    },
    BOOKMARKS: {
      BASE: '/api/bookmarks',
      SYNC: '/api/bookmarks/sync'
    }
  },
  TIMEOUTS: {
    REQUEST: 10000,
    RETRY: 3000
  },
  RETRY_ATTEMPTS: 3
};
```

---

### 9. `utils/storage.js`
**Purpose**: Chrome storage API wrapper and data management
**Dependencies**: `constants.js`

**Key Functions:**
- `setAuthToken(token)`: Store authentication token securely
- `getAuthToken()`: Retrieve stored auth token
- `clearAuthData()`: Remove all authentication data
- `setUserProfile(profile)`: Store user profile information
- `getUserProfile()`: Get stored user profile
- `setBookmarkCache(bookmarks)`: Cache bookmarks locally
- `getBookmarkCache()`: Retrieve cached bookmarks
- `setSyncTimestamp(timestamp)`: Store last sync time
- `getSyncTimestamp()`: Get last sync timestamp
- `clearAllData()`: Complete data cleanup

**Storage Areas:**
- `chrome.storage.sync`: User preferences, auth tokens
- `chrome.storage.local`: Bookmark cache, temporary data

---

### 10. `utils/validation.js`
**Purpose**: Data validation utilities
**Dependencies**: `constants.js`

**Validation Functions:**
- `validateEmail(email)`: Email format validation
- `validatePassword(password)`: Password strength checking
- `validateBookmarkData(data)`: Bookmark object validation
- `validateTags(tags)`: Tag format and length validation
- `sanitizeInput(input)`: XSS prevention and input cleaning
- `validateURL(url)`: URL format validation

**Validation Rules:**
- Email: RFC 5322 compliant
- Password: Min 8 chars, uppercase, lowercase, number
- Tags: Max 50 chars each, alphanumeric + spaces
- URLs: Valid HTTP/HTTPS format

---

### 11. `utils/constants.js`
**Purpose**: Application constants and configuration
**Dependencies**: None

**Constants Include:**
```javascript
const CONSTANTS = {
  STORAGE_KEYS: {
    AUTH_TOKEN: 'interq_auth_token',
    USER_PROFILE: 'interq_user_profile',
    BOOKMARK_CACHE: 'interq_bookmarks_cache',
    LAST_SYNC: 'interq_last_sync'
  },
  API_ENDPOINTS: { /* imported from api/config.js */ },
  UI_STATES: {
    LOADING: 'loading',
    ERROR: 'error',
    SUCCESS: 'success',
    IDLE: 'idle'
  },
  VALIDATION_RULES: {
    EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    PASSWORD_MIN_LENGTH: 8,
    TAG_MAX_LENGTH: 50,
    MAX_TAGS_PER_BOOKMARK: 10
  }
};
```

---

## 🔄 Component Relationships

### Authentication Flow
```
popup/auth.js → api/api.js → utils/storage.js
     ↓
popup/popup.js → background/service-worker.js
```

### Bookmark Save Flow
```
popup/popup.js → background/service-worker.js → api/api.js
     ↓
content/content.js → utils/storage.js
```

### Context Menu Flow
```
background/service-worker.js → api/api.js → utils/storage.js
```

### Sync Flow
```
background/service-worker.js → api/api.js → utils/storage.js → popup/popup.js
```

---

## 🧪 Testing Requirements

### Unit Tests
- **api/api.js**: Mock API responses, error handling
- **utils/validation.js**: Input validation edge cases
- **utils/storage.js**: Chrome storage API mocking
- **popup/auth.js**: Authentication state management

### Integration Tests
- **Authentication Flow**: Complete login/signup process
- **Bookmark Save**: End-to-end bookmark creation
- **Sync Process**: Multi-device synchronization
- **Context Menu**: Right-click bookmark functionality

### Manual Testing Scenarios
1. First-time user registration
2. Returning user login
3. Bookmark save from popup
4. Bookmark save from context menu
5. Offline/online sync behavior
6. Token expiration handling
7. Network error recovery

---

## 🔒 Security Requirements

### Data Protection
- All API communications over HTTPS
- JWT tokens stored in `chrome.storage.sync` (encrypted)
- Input sanitization for XSS prevention
- CSRF protection for API endpoints

### Authentication Security
- Password hashing on backend (bcrypt)
- JWT token expiration (15 minutes)
- Refresh token rotation
- Rate limiting on auth endpoints

### Privacy Considerations
- Minimal data collection
- Clear data retention policies
- User data deletion capabilities
- GDPR compliance ready

---

## 📊 Performance Requirements

### Response Times
- Popup open: < 200ms
- Bookmark save: < 1s
- Sync operation: < 5s
- Context menu: < 100ms

### Resource Usage
- Memory footprint: < 50MB
- Network requests: Batched when possible
- Storage: Efficient data structures
- CPU: Non-blocking operations

---

## 🚀 Deployment Checklist

### Pre-Release
- [ ] All unit tests passing
- [ ] Integration tests complete
- [ ] Security audit passed
- [ ] Performance benchmarks met
- [ ] Cross-browser compatibility verified
- [ ] API endpoints stable and documented

### Chrome Web Store
- [ ] Extension icons (16x16, 48x48, 128x128)
- [ ] Screenshots and promotional images
- [ ] Privacy policy updated
- [ ] Terms of service finalized
- [ ] Store listing optimized

### Backend Dependencies
- [ ] Authentication API deployed
- [ ] Bookmark API endpoints live
- [ ] Database migrations complete
- [ ] SSL certificates configured
- [ ] Rate limiting configured
- [ ] Monitoring and logging setup

---

## 📈 Future Enhancement Considerations

### Technical Debt Prevention
- Modular architecture for easy feature additions
- Comprehensive error logging
- Performance monitoring hooks
- A/B testing framework ready

### Scalability Preparations
- Database indexing strategy
- CDN integration points
- Caching layer architecture
- API versioning strategy