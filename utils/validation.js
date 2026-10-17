// Import constants if using modules; otherwise, assume CONSTANTS is available globally
// For example:
// import CONSTANTS from './constants.js';

const Validation = {
  validateEmail(email) {
    // Use regex from constants if available, else default one
    const emailRegex = CONSTANTS && CONSTANTS.VALIDATION_RULES && CONSTANTS.VALIDATION_RULES.EMAIL_REGEX 
      ? CONSTANTS.VALIDATION_RULES.EMAIL_REGEX 
      : /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  },

  validatePassword(password) {
    // Password must be at least the MIN_LENGTH, contain one uppercase, one lowercase and one number.
    const minLength = CONSTANTS && CONSTANTS.VALIDATION_RULES && CONSTANTS.VALIDATION_RULES.PASSWORD_MIN_LENGTH
      ? CONSTANTS.VALIDATION_RULES.PASSWORD_MIN_LENGTH
      : 8;
    const hasMinLength = password.length >= minLength;
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumber = /\d/.test(password);
    // Optionally add special-character check: const hasSpecialChar = /[!@#$%^&*]/.test(password);
    return hasMinLength && hasUpperCase && hasLowerCase && hasNumber;
  },

  validateURL(url) {
    // Use the URL constructor for validation
    try {
      new URL(url);
      return true;
    } catch (e) {
      return false;
    }
  },

  validateBookmarkData(data) {
    // Ensure mandatory fields exist: title and url
    // Additional fields are optional.
    if (!data) return false;
    if (!data.title || typeof data.title !== 'string') return false;
    if (!data.url || !this.validateURL(data.url)) return false;
    // Validate tags if provided
    if (data.tags && !this.validateTags(data.tags)) return false;
    return true;
  },

  validateTags(tags) {
    // Expect an array of strings. Each tag should be alphanumeric with spaces, within max length.
    if (!Array.isArray(tags)) return false;
    const maxLength = CONSTANTS && CONSTANTS.VALIDATION_RULES && CONSTANTS.VALIDATION_RULES.TAG_MAX_LENGTH
      ? CONSTANTS.VALIDATION_RULES.TAG_MAX_LENGTH : 50;
    const maxTags = CONSTANTS && CONSTANTS.VALIDATION_RULES && CONSTANTS.VALIDATION_RULES.MAX_TAGS_PER_BOOKMARK
      ? CONSTANTS.VALIDATION_RULES.MAX_TAGS_PER_BOOKMARK : 10;
    if (tags.length > maxTags) return false;
    const tagRegex = /^[a-zA-Z0-9 ]+$/;
    for (let tag of tags) {
      if (typeof tag !== 'string' || tag.length > maxLength || !tagRegex.test(tag)) {
        return false;
      }
    }
    return true;
  },

  sanitizeInput(input) {
    // Basic sanitization to escape HTML characters
    if (typeof input !== 'string') return input;
    return input
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }
};

// Export the validation module for module systems or attach to window
if (typeof module !== 'undefined' && module.exports) {
  module.exports = Validation;
} else {
  window.Validation = Validation;
}