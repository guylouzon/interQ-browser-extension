# InterQ Chrome extension

Great! Here's an updated **product design** that includes **user authentication (login/signup)** for the online service and a **UI button to save bookmarks** in addition to the right-click menu.

---

## 📌 **Updated Product: Cloud-Backed Bookmark Sync (Chrome Extension with Auth)**

---

## 🔹 New Features Added

### 1. 🔐 **User Authentication**

- Users must log in to save and sync bookmarks.
- Credentials are securely stored using Chrome's `storage.sync` or OAuth token.
- Required for all API interactions.

### 🧾 Authentication Flow

- On first use:
    - Extension shows Login/Signup modal.
    - User submits email & password.
    - Token received and saved in extension storage.
- All future API calls include `Authorization: Bearer <token>` header.

### 2. 📥 **UI Button to Save Bookmarks**

- A persistent **popup UI** with a **“Save This Page”** button.
- Users can:
    - Add optional tags
    - Click “Save” → sends bookmark to API

---

## 🔹 Updated User Flows

### 🔸 🔐 Login / Signup Flow

1. User opens the extension popup.
2. If not logged in, sees Login or Signup screen.
3. On success, token saved locally, user is authenticated.
4. UI switches to bookmark saving mode.

### 🔸 ✅ Save Bookmark (Two Options)

### Option A: Right-click context menu

- User right-clicks a page or link → “Save to Cloud Bookmarks”
- Extension sends the data to backend (with token)

### Option B: Popup UI

- User opens extension popup
- Sees page title + URL
- Can add tags
- Clicks **“Save This Page”** → sends `POST /api/bookmarks`

---

## 🔹 Updated API Endpoints

### `POST /api/auth/signup`

```json
{
  "name":"name"
  "email": "user@example.com",
  "password": "secure123"
   "confirm": "secure123",
   "agree": 1
  
}

```

### `POST /api/auth/login`

```json
{
  "email": "user@example.com",
  "password": "secure123"
 }
```

- Returns: `{ "token": "<jwt_token>" }`

> All subsequent requests use Authorization: Bearer <token>
> 

---

## 🔹 Updated Extension UI

### 🔘 Popup UI Views:

- If not logged in:
    - Login/Signup Form
- If logged in:
    - Bookmark current page
        - Title (editable)
        - Tags (optional)
        - [Save This Page] button
        - [Sync Bookmarks] button

---

## 🔹 Chrome Extension Architecture (Updated)

| Component | Responsibility |
| --- | --- |
| **background.js** | Handles sync, API calls, auth token management |
| **popup.html/js** | Login form, Save UI, buttons |
| **content.js** | (Optional) Inject UI or fetch page metadata |
| **auth.js** | Manages login, signup, token storage |
| **api.js** | Centralized fetch calls with auth headers |

---

## 🔹 Updated Permissions

```json
"permissions": [
  "bookmarks",
  "contextMenus",
  "storage",
  "activeTab",
  "identity"
]

```

---

## 🔹 Future Enhancements

- 🔄 **Token Refresh** mechanism
- 📧 **Forgot Password**
- 👥 **Multi-device sessions**
- 🌍 Web dashboard for managing bookmarks

---

Would you like:

- A wireframe of the UI?
- The actual Chrome extension code structure (manifest + scripts)?
- Backend API scaffolding (e.g., Node.js or Flask)?