// content.js - Content script for enhanced page interaction

// Inject page metadata collection
(function() {
  'use strict';
  
  // Listen for messages from popup or background script
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    switch (message.action) {
      case 'getPageMetadata':
        sendResponse(getPageMetadata());
        break;
      case 'getPageContent':
        sendResponse(getPageContent());
        break;
      case 'highlightBookmarkedLinks':
        highlightBookmarkedLinks(message.bookmarkedUrls);
        break;
    }
  });
  
  // Extract comprehensive page metadata
  function getPageMetadata() {
    const metadata = {
      title: document.title,
      url: window.location.href,
      description: getMetaContent('description') || getMetaContent('og:description'),
      keywords: getMetaContent('keywords'),
      author: getMetaContent('author'),
      image: getMetaContent('og:image') || getMetaContent('twitter:image'),
      siteName: getMetaContent('og:site_name'),
      type: getMetaContent('og:type'),
      publishDate: getMetaContent('article:published_time') || getMetaContent('datePublished'),
      modifiedDate: getMetaContent('article:modified_time') || getMetaContent('dateModified'),
      canonical: getCanonicalUrl(),
      favicon: getFaviconUrl(),
      language: document.documentElement.lang || getMetaContent('language'),
      readingTime: estimateReadingTime(),
      wordCount: getWordCount(),
      selection: getSelectedText(),
      timestamp: new Date().toISOString()
    };
    
    return metadata;
  }
  
  // Get meta tag content
  function getMetaContent(name) {
    const meta = document.querySelector(`meta[name="${name}"], meta[property="${name}"]`);
    return meta ? meta.getAttribute('content') : null;
  }
  
  // Get canonical URL
  function getCanonicalUrl() {
    const canonical = document.querySelector('link[rel="canonical"]');
    return canonical ? canonical.getAttribute('href') : window.location.href;
  }
  
  // Get favicon URL
  function getFaviconUrl() {
    const favicon = document.querySelector('link[rel="icon"], link[rel="shortcut icon"]') ||
                   document.querySelector('link[rel="apple-touch-icon"]');
    
    if (favicon) {
      const href = favicon.getAttribute('href');
      return href.startsWith('http') ? href : new URL(href, window.location.origin).href;
    }
    
    return `${window.location.origin}/favicon.ico`;
  }
  
  // Estimate reading time
  function estimateReadingTime() {
    const text = document.body.innerText || '';
    const wordsPerMinute = 200;
    const wordCount = text.trim().split(/\s+/).length;
    const readingTime = Math.ceil(wordCount / wordsPerMinute);
    return readingTime;
  }
  
  // Get word count
  function getWordCount() {
    const text = document.body.innerText || '';
    return text.trim().split(/\s+/).filter(word => word.length > 0).length;
  }
  
  // Get selected text
  function getSelectedText() {
    const selection = window.getSelection();
    return selection.toString().trim();
  }
  
  // Get page content for summarization
  function getPageContent() {
    // Extract main content, avoiding nav, footer, sidebar elements
    const contentSelectors = [
      'main',
      'article',
      '[role="main"]',
      '.content',
      '.post-content',
      '.entry-content',
      '.article-content'
    ];
    
    let mainContent = null;
    
    for (const selector of contentSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        mainContent = element;
        break;
      }
    }
    
    // Fallback to body if no main content found
    if (!mainContent) {
      mainContent = document.body;
    }
    
    // Clean up the content
    const content = cleanContent(mainContent.cloneNode(true));
    
    return {
      text: content.innerText || '',
      html: content.innerHTML || '',
      length: (content.innerText || '').length,
      paragraphs: (content.innerText || '').split('\n\n').filter(p => p.trim().length > 0).length
    };
  }
  
  // Clean content by removing unwanted elements
  function cleanContent(element) {
    const unwantedSelectors = [
      'script',
      'style',
      'nav',
      'header',
      'footer',
      '.advertisement',
      '.ads',
      '.social-share',
      '.comments',
      '.sidebar',
      '.related-posts',
      '[role="navigation"]',
      '[role="banner"]',
      '[role="contentinfo"]'
    ];
    
    unwantedSelectors.forEach(selector => {
      const elements = element.querySelectorAll(selector);
      elements.forEach(el => el.remove());
    });
    
    return element;
  }
  
  // Highlight bookmarked links on the page
  function highlightBookmarkedLinks(bookmarkedUrls) {
    if (!bookmarkedUrls || bookmarkedUrls.length === 0) return;
    
    const links = document.querySelectorAll('a[href]');
    
    links.forEach(link => {
      const href = link.getAttribute('href');
      const fullUrl = href.startsWith('http') ? href : new URL(href, window.location.origin).href;
      
      if (bookmarkedUrls.includes(fullUrl)) {
        // Add visual indicator for bookmarked links
        link.style.position = 'relative';
        
        if (!link.querySelector('.bookmark-indicator')) {
          const indicator = document.createElement('span');
          indicator.className = 'bookmark-indicator';
          indicator.innerHTML = '📑';
          indicator.style.cssText = `
            position: absolute;
            top: -5px;
            right: -15px;
            font-size: 12px;
            background: #007bff;
            color: white;
            border-radius: 50%;
            width: 16px;
            height: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            pointer-events: none;
          `;
          
          link.appendChild(indicator);
        }
      }
    });
  }
  
  // Create floating bookmark button for easy access
  function createFloatingBookmarkButton() {
    // Only create if not already exists
    if (document.getElementById('cloud-bookmark-float-btn')) {
      return;
    }
    
    const button = document.createElement('div');
    button.id = 'cloud-bookmark-float-btn';
    button.innerHTML = '📑';
    button.title = 'Save to Cloud Bookmarks';
    
    button.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      width: 50px;
      height: 50px;
      background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
      color: white;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 10000;
      transition: all 0.3s ease;
      user-select: none;
    `;
    
    // Hover effects
    button.addEventListener('mouseenter', () => {
      button.style.transform = 'scale(1.1)';
      button.style.boxShadow = '0 6px 20px rgba(0,0,0,0.4)';
    });
    
    button.addEventListener('mouseleave', () => {
      button.style.transform = 'scale(1)';
      button.style.boxShadow = '0 4px 12px rgba(0,0,0,0.3)';
    });
    
    // Click handler
    button.addEventListener('click', async () => {
      // Animate click
      button.style.transform = 'scale(0.95)';
      setTimeout(() => {
        button.style.transform = 'scale(1)';
      }, 150);
      
      // Send message to background script to save bookmark
      try {
        const metadata = getPageMetadata();
        const response = await chrome.runtime.sendMessage({
          action: 'saveCurrentPage',
          metadata: metadata
        });
        
        if (response && response.success) {
          showToast('Bookmark saved successfully!', 'success');
        } else {
          showToast('Failed to save bookmark', 'error');
        }
      } catch (error) {
        console.error('Error saving bookmark:', error);
        showToast('Error saving bookmark', 'error');
      }
    });
    
    document.body.appendChild(button);
  }
  
  // Show toast notification
  function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `cloud-bookmark-toast ${type}`;
    toast.textContent = message;
    
    const bgColor = type === 'success' ? '#28a745' : 
                   type === 'error' ? '#dc3545' : '#007bff';
    
    toast.style.cssText = `
      position: fixed;
      top: 20px;
      right: 20px;
      background: ${bgColor};
      color: white;
      padding: 12px 20px;
      border-radius: 6px;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
      z-index: 10001;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 14px;
      font-weight: 500;
      max-width: 300px;
      opacity: 0;
      transform: translateX(100%);
      transition: all 0.3s ease;
    `;
    
    document.body.appendChild(toast);
    
    // Animate in
    setTimeout(() => {
      toast.style.opacity = '1';
      toast.style.transform = 'translateX(0)';
    }, 100);
    
    // Remove after 3 seconds
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(100%)';
      
      setTimeout(() => {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 300);
    }, 3000);
  }
  
  // Initialize floating button on page load
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', createFloatingBookmarkButton);
  } else {
    createFloatingBookmarkButton();
  }
  
  // Auto-hide floating button on scroll (optional)
  let scrollTimeout;
  let isScrolling = false;
  
  window.addEventListener('scroll', () => {
    const button = document.getElementById('cloud-bookmark-float-btn');
    if (!button) return;
    
    if (!isScrolling) {
      button.style.opacity = '0.7';
      isScrolling = true;
    }
    
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      button.style.opacity = '1';
      isScrolling = false;
    }, 150);
  });
  
})();