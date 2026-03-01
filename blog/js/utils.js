/**
 * Utility Functions Module
 * Contains helper functions for UUID generation, debouncing, and other utilities
 */

/**
 * Generate a UUID v4
 */
export function generateUUID() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
        const r = Math.random() * 16 | 0;
        const v = c === 'x' ? r : (r & 0x3 | 0x8);
        return v.toString(16);
    });
}

/**
 * Debounce function to limit function calls
 */
export function debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
        const later = () => {
            clearTimeout(timeout);
            func(...args);
        };
        clearTimeout(timeout);
        timeout = setTimeout(later, wait);
    };
}

/**
 * Format date to readable format
 */
export function formatDate(dateString) {
    const date = new Date(dateString);
    const options = { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    return date.toLocaleDateString('en-US', options);
}

/**
 * Format date to short format
 */
export function formatDateShort(dateString) {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
        return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
        return 'Yesterday';
    } else {
        const options = { month: 'short', day: 'numeric', year: date.getFullYear() !== today.getFullYear() ? 'numeric' : undefined };
        return date.toLocaleDateString('en-US', options);
    }
}

/**
 * Calculate read time based on word count
 */
export function calculateReadTime(content) {
    const wordsPerMinute = 200;
    const wordCount = content.trim().split(/\s+/).length;
    const readTime = Math.ceil(wordCount / wordsPerMinute);
    return readTime > 0 ? readTime : 1;
}

/**
 * Truncate text to specified length
 */
export function truncateText(text, length = 150) {
    if (text.length <= length) return text;
    return text.substring(0, length) + '...';
}

/**
 * Highlight text with HTML markup
 */
export function highlightText(text, searchTerm) {
    if (!searchTerm) return text;
    
    const regex = new RegExp(`(${searchTerm})`, 'gi');
    return text.replace(regex, '<span class="highlight">$1</span>');
}

/**
 * Validate email format
 */
export function validateEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

/**
 * Validate required fields
 */
export function validateRequired(...fields) {
    return fields.every(field => field && field.trim().length > 0);
}

/**
 * Convert file to Base64 string with file size check
 */
export function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (event) => {
            // Log file size warning if large
            if (file.size > 500000) {
                console.warn('Large image (' + Math.round(file.size/1024) + 'KB), consider optimizing');
            }
            resolve(event.target.result);
        };
        reader.onerror = (error) => {
            console.error('FileReader error:', error);
            reject(new Error('Failed to read file: ' + error));
        };
        reader.readAsDataURL(file);
    });
}

/**
 * Show notification message
 */
export function showNotification(message, type = 'success', duration = 3000) {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    notification.style.cssText = `
        position: fixed;
        top: 80px;
        right: 20px;
        padding: 1rem 1.5rem;
        background-color: ${type === 'success' ? '#27ae60' : type === 'error' ? '#e74c3c' : '#f39c12'};
        color: white;
        border-radius: 0.5rem;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 9999;
        animation: slideInRight 0.3s ease;
    `;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideInLeft 0.3s ease';
        setTimeout(() => notification.remove(), 300);
    }, duration);
}

/**
 * Get all unique categories from blogs
 */
export function getUniqueCategories(blogs) {
    const categories = new Set();
    blogs.forEach(blog => {
        if (blog.category) {
            categories.add(blog.category);
        }
    });
    return Array.from(categories).sort();
}

/**
 * Sort blogs based on criteria
 */
export function sortBlogs(blogs, criteria) {
    const blogsClone = [...blogs];

    switch (criteria) {
        case 'newest':
            return blogsClone.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        case 'oldest':
            return blogsClone.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        case 'mostliked':
            return blogsClone.sort((a, b) => b.likes.length - a.likes.length);
        case 'alphabetical':
            return blogsClone.sort((a, b) => a.title.localeCompare(b.title));
        default:
            return blogsClone;
    }
}

/**
 * Filter blogs by search term
 */
export function filterBlogsBySearch(blogs, searchTerm) {
    if (!searchTerm) return blogs;

    const lowerSearchTerm = searchTerm.toLowerCase();
    return blogs.filter(blog => {
        return (
            blog.title.toLowerCase().includes(lowerSearchTerm) ||
            blog.content.toLowerCase().includes(lowerSearchTerm) ||
            blog.category.toLowerCase().includes(lowerSearchTerm) ||
            blog.author.toLowerCase().includes(lowerSearchTerm)
        );
    });
}

/**
 * Filter blogs by category
 */
export function filterBlogsByCategory(blogs, category) {
    if (category === 'all') return blogs;
    return blogs.filter(blog => blog.category.toLowerCase() === category.toLowerCase());
}

/**
 * Paginate array
 */
export function paginate(array, pageNumber = 1, pageSize = 5) {
    const startIndex = (pageNumber - 1) * pageSize;
    const endIndex = startIndex + pageSize;
    return {
        data: array.slice(startIndex, endIndex),
        totalPages: Math.ceil(array.length / pageSize),
        currentPage: pageNumber,
        totalItems: array.length
    };
}

/**
 * Check if user can edit/delete blog
 */
export function canEditBlog(currentUser, blog) {
    if (!currentUser) return false;
    if (currentUser.role === 'admin') return true;
    // Allow edit if the blog author matches either the user's id or username
    return blog.author === currentUser.id || blog.author === currentUser.username;
}

/**
 * Escape HTML to prevent XSS attacks
 */
export function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

/**
 * Format number with commas
 */
export function formatNumber(num) {
    return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}
