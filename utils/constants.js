const CONSTANTS = {
    STORAGE_KEYS: {
        AUTH_TOKEN: 'interq_auth_token',
        USER_PROFILE: 'interq_user_profile',
        BOOKMARK_CACHE: 'interq_bookmarks_cache',
        LAST_SYNC: 'interq_last_sync'
    },
    API_ENDPOINTS: {
        BASE: 'https://api.interq.com',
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

// Export for module systems or attach to window if running in browser
if (typeof module !== 'undefined' && module.exports) {
    module.exports = CONSTANTS;
} else {
    window.CONSTANTS = CONSTANTS;
}