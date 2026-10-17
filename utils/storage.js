// Wrapper for chrome.storage APIs using Promises
const Storage = {
    // Sync storage for auth tokens and user profile
    setSyncData: (data) => {
        return new Promise((resolve, reject) => {
            chrome.storage.sync.set(data, () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(true);
                }
            });
        });
    },
    getSyncData: (keys) => {
        return new Promise((resolve, reject) => {
            chrome.storage.sync.get(keys, (result) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(result);
                }
            });
        });
    },
    removeSyncData: (keys) => {
        return new Promise((resolve, reject) => {
            chrome.storage.sync.remove(keys, () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(true);
                }
            });
        });
    },
    // Local storage for bookmark cache and temporary data
    setLocalData: (data) => {
        return new Promise((resolve, reject) => {
            chrome.storage.local.set(data, () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(true);
                }
            });
        });
    },
    getLocalData: (keys) => {
        return new Promise((resolve, reject) => {
            chrome.storage.local.get(keys, (result) => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(result);
                }
            });
        });
    },
    removeLocalData: (keys) => {
        return new Promise((resolve, reject) => {
            chrome.storage.local.remove(keys, () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    resolve(true);
                }
            });
        });
    }
};

// Define storage keys; these can also be centralized in constants.js if preferred
const STORAGE_KEYS = {
    AUTH_TOKEN: 'interq_auth_token',
    USER_PROFILE: 'interq_user_profile',
    BOOKMARK_CACHE: 'interq_bookmarks_cache',
    LAST_SYNC: 'interq_last_sync'
};

const StorageAPI = {
    // Authentication Token Management
    async setAuthToken(token) {
        await Storage.setSyncData({ [STORAGE_KEYS.AUTH_TOKEN]: token });
    },
    async getAuthToken() {
        const data = await Storage.getSyncData(STORAGE_KEYS.AUTH_TOKEN);
        return data[STORAGE_KEYS.AUTH_TOKEN];
    },
    async clearAuthData() {
        await Storage.removeSyncData([STORAGE_KEYS.AUTH_TOKEN, STORAGE_KEYS.USER_PROFILE]);
    },

    // User Profile Management
    async setUserProfile(profile) {
        await Storage.setSyncData({ [STORAGE_KEYS.USER_PROFILE]: profile });
    },
    async getUserProfile() {
        const data = await Storage.getSyncData(STORAGE_KEYS.USER_PROFILE);
        return data[STORAGE_KEYS.USER_PROFILE];
    },

    // Bookmark Cache Management (using local storage)
    async setBookmarkCache(bookmarks) {
        await Storage.setLocalData({ [STORAGE_KEYS.BOOKMARK_CACHE]: bookmarks });
    },
    async getBookmarkCache() {
        const data = await Storage.getLocalData(STORAGE_KEYS.BOOKMARK_CACHE);
        return data[STORAGE_KEYS.BOOKMARK_CACHE];
    },

    // Sync Timestamp Management (using local storage)
    async setSyncTimestamp(timestamp) {
        await Storage.setLocalData({ [STORAGE_KEYS.LAST_SYNC]: timestamp });
    },
    async getSyncTimestamp() {
        const data = await Storage.getLocalData(STORAGE_KEYS.LAST_SYNC);
        return data[STORAGE_KEYS.LAST_SYNC];
    },

    // Clear all stored data from both sync and local storages
    async clearAllData() {
        await Storage.removeSyncData([STORAGE_KEYS.AUTH_TOKEN, STORAGE_KEYS.USER_PROFILE]);
        await Storage.removeLocalData([STORAGE_KEYS.BOOKMARK_CACHE, STORAGE_KEYS.LAST_SYNC]);
    }
};

// Exporting for module usage if applicable; otherwise, attach to window
if (typeof module !== 'undefined' && module.exports) {
    module.exports = StorageAPI;
} else {
    window.StorageAPI = StorageAPI;
}