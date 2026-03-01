/**
 * CRUD Operations Module
 * Handles detailed logging and tracking of all Create, Read, Update, Delete operations
 * This module provides visibility into all CRUD operations happening in the system
 */

class CRUDLogger {
    constructor() {
        this.operations = [];
        this.operationStats = {
            create: 0,
            read: 0,
            update: 0,
            delete: 0
        };
    }

    /**
     * Log a CREATE operation
     */
    logCreate(entityType, data) {
        const operation = {
            type: 'CREATE',
            entityType,
            timestamp: new Date().toISOString(),
            data: {
                id: data.id,
                title: data.title || data.username || 'N/A',
                author: data.author || 'System'
            }
        };

        this.operations.push(operation);
        this.operationStats.create++;

        console.log(`%c✅ CREATE ${entityType.toUpperCase()}`, 'color: #27ae60; font-weight: bold; font-size: 12px;', {
            id: data.id,
            title: data.title || data.username || 'N/A',
            timestamp: operation.timestamp
        });

        return operation;
    }

    /**
     * Log a READ operation
     */
    logRead(entityType, id, data) {
        const operation = {
            type: 'READ',
            entityType,
            timestamp: new Date().toISOString(),
            data: {
                id,
                title: data.title || data.username || 'N/A'
            }
        };

        this.operations.push(operation);
        this.operationStats.read++;

        console.log(`%c📖 READ ${entityType.toUpperCase()}`, 'color: #3498db; font-weight: bold; font-size: 12px;', {
            id,
            title: data.title || data.username || 'N/A',
            timestamp: operation.timestamp
        });

        return operation;
    }

    /**
     * Log an UPDATE operation
     */
    logUpdate(entityType, id, changes) {
        const operation = {
            type: 'UPDATE',
            entityType,
            timestamp: new Date().toISOString(),
            data: {
                id,
                changes: changes
            }
        };

        this.operations.push(operation);
        this.operationStats.update++;

        console.log(`%c🔧 UPDATE ${entityType.toUpperCase()}`, 'color: #f39c12; font-weight: bold; font-size: 12px;', {
            id,
            changedFields: Object.keys(changes),
            timestamp: operation.timestamp
        });

        return operation;
    }

    /**
     * Log a DELETE operation
     */
    logDelete(entityType, id, data) {
        const operation = {
            type: 'DELETE',
            entityType,
            timestamp: new Date().toISOString(),
            data: {
                id,
                title: data.title || data.username || 'N/A'
            }
        };

        this.operations.push(operation);
        this.operationStats.delete++;

        console.log(`%c🗑️ DELETE ${entityType.toUpperCase()}`, 'color: #e74c3c; font-weight: bold; font-size: 12px;', {
            id,
            title: data.title || data.username || 'N/A',
            timestamp: operation.timestamp
        });

        return operation;
    }

    /**
     * Get all operations
     */
    getAllOperations() {
        return this.operations;
    }

    /**
     * Get operations by type
     */
    getOperationsByType(type) {
        return this.operations.filter(op => op.type === type);
    }

    /**
     * Get operation statistics
     */
    getStats() {
        return {
            ...this.operationStats,
            total: this.operations.length,
            lastOperation: this.operations[this.operations.length - 1] || null
        };
    }

    /**
     * Get operation history for entity
     */
    getEntityHistory(entityType, id) {
        return this.operations.filter(op => op.entityType === entityType && op.data.id === id);
    }

    /**
     * Print summary to console
     */
    printSummary() {
        const stats = this.getStats();
        console.log('%c=== CRUD OPERATIONS SUMMARY ===', 'color: #2c3e50; font-weight: bold; font-size: 14px;');
        console.table({
            'Total Operations': stats.total,
            'Create': stats.create,
            'Read': stats.read,
            'Update': stats.update,
            'Delete': stats.delete
        });
        console.log('%c================================', 'color: #2c3e50; font-weight: bold; font-size: 14px;');
    }

    /**
     * Clear all operations
     */
    clear() {
        this.operations = [];
        this.operationStats = { create: 0, read: 0, update: 0, delete: 0 };
        console.log('%c🧹 CRUD Logger Cleared', 'color: #95a5a6; font-weight: bold; font-size: 12px;');
    }
}

// Create global logger instance
export const crudLogger = new CRUDLogger();

/**
 * CRUD Operations Tracker - Enhanced version with logging
 * This object wraps storage operations with logging
 */
export const CRUDOperations = {
    /**
     * CREATE: Add a new blog
     */
    createBlog(blog) {
        try {
            console.log('%c--- CREATE BLOG OPERATION START ---', 'background: #27ae60; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logCreate('BLOG', blog);
            console.log('  📝 Blog Title:', blog.title || 'N/A');
            console.log('  👤 Author:', blog.author || 'N/A');
            console.log('  🏷️ Category:', blog.category || 'N/A');
            console.log('  📄 Content Length:', (blog.content && blog.content.length) ? blog.content.length : 0, 'characters');
            console.log('  🆔 Blog ID:', blog.id || 'N/A');
            
            console.log('%c--- CREATE BLOG OPERATION END ---', 'background: #27ae60; color: white; padding: 2px 5px; border-radius: 2px;');
            return true;
        } catch (error) {
            console.warn('⚠️ CREATE BLOG LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * READ: Get a blog by ID
     */
    readBlog(blogId, blog) {
        try {
            console.log('%c--- READ BLOG OPERATION ---', 'background: #3498db; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logRead('BLOG', blogId, blog);
            console.log('  📝 Blog Title:', blog.title || 'N/A');
            console.log('  👤 Author:', blog.author || 'N/A');
            console.log('  ❤️ Likes:', (blog.likes && blog.likes.length) ? blog.likes.length : 0);
            console.log('  💬 Comments:', (blog.comments && blog.comments.length) ? blog.comments.length : 0);
            console.log('  📌 Bookmarks:', (blog.bookmarks && blog.bookmarks.length) ? blog.bookmarks.length : 0);
            
            return true;
        } catch (error) {
            console.warn('⚠️ READ BLOG LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * UPDATE: Modify a blog
     */
    updateBlog(blogId, updates) {
        try {
            console.log('%c--- UPDATE BLOG OPERATION START ---', 'background: #f39c12; color: white; padding: 2px 5px; border-radius: 2px;');
            
            const changedFields = Object.keys(updates || {});
            crudLogger.logUpdate('BLOG', blogId, updates);
            
            console.log('  🔧 Updated Fields:', changedFields);
            if (updates.title) console.log('    ✏️ New Title:', updates.title);
            if (updates.category) console.log('    🏷️ New Category:', updates.category);
            if (updates.content) console.log('    📄 New Content Length:', updates.content.length, 'characters');
            
            console.log('%c--- UPDATE BLOG OPERATION END ---', 'background: #f39c12; color: white; padding: 2px 5px; border-radius: 2px;');
            return true;
        } catch (error) {
            console.warn('⚠️ UPDATE BLOG LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * DELETE: Remove a blog
     */
    deleteBlog(blogId, blog) {
        try {
            console.log('%c--- DELETE BLOG OPERATION START ---', 'background: #e74c3c; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logDelete('BLOG', blogId, blog);
            console.log('  📝 Deleted Blog Title:', blog.title || 'N/A');
            console.log('  👤 Author:', blog.author || 'N/A');
            console.log('  ⏰ Created At:', blog.createdAt || 'N/A');
            console.log('  ❤️ Had', (blog.likes && blog.likes.length) ? blog.likes.length : 0, 'likes');
            console.log('  💬 Had', (blog.comments && blog.comments.length) ? blog.comments.length : 0, 'comments');
            
            console.log('%c--- DELETE BLOG OPERATION END ---', 'background: #e74c3c; color: white; padding: 2px 5px; border-radius: 2px;');
            return true;
        } catch (error) {
            console.warn('⚠️ DELETE BLOG LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * CREATE: Add a comment
     */
    createComment(blogId, comment) {
        try {
            console.log('%c--- CREATE COMMENT OPERATION ---', 'background: #1abc9c; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logCreate('COMMENT', comment);
            console.log('  💬 Comment by:', comment.user || 'N/A');
            console.log('  📝 Comment Text:', comment.text || 'N/A');
            console.log('  📋 On Blog ID:', blogId || 'N/A');
            
            return true;
        } catch (error) {
            console.warn('⚠️ CREATE COMMENT LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * DELETE: Remove a comment
     */
    deleteComment(blogId, commentId, comment) {
        try {
            console.log('%c--- DELETE COMMENT OPERATION ---', 'background: #c0392b; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logDelete('COMMENT', commentId, comment || {});
            console.log('  💬 Comment by:', (comment && comment.user) ? comment.user : 'N/A');
            console.log('  📝 Comment Text:', (comment && comment.text) ? comment.text : 'N/A');
            console.log('  📋 From Blog ID:', blogId || 'N/A');
            
            return true;
        } catch (error) {
            console.warn('⚠️ DELETE COMMENT LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * UPDATE: Like a blog
     */
    likeBlog(blogId, userId, totalLikes) {
        try {
            console.log('%c--- LIKE BLOG OPERATION ---', 'background: #e74c3c; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logUpdate('BLOG_LIKE', blogId, { action: 'like', userId });
            console.log('  ❤️ User:', userId || 'N/A');
            console.log('  📝 Blog ID:', blogId || 'N/A');
            console.log('  📊 Total Likes Now:', totalLikes || 0);
            
            return true;
        } catch (error) {
            console.warn('⚠️ LIKE BLOG LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * UPDATE: Bookmark a blog
     */
    bookmarkBlog(blogId, userId) {
        try {
            console.log('%c--- BOOKMARK BLOG OPERATION ---', 'background: #16a085; color: white; padding: 2px 5px; border-radius: 2px;');
            
            crudLogger.logUpdate('BLOG_BOOKMARK', blogId, { action: 'bookmark', userId });
            console.log('  📌 User:', userId || 'N/A');
            console.log('  📝 Blog ID:', blogId || 'N/A');
            
            return true;
        } catch (error) {
            console.warn('⚠️ BOOKMARK BLOG LOGGING ERROR:', error);
            return true;
        }
    },

    /**
     * Get CRUD logger
     */
    getLogger() {
        return crudLogger;
    }
};

// Make logger available globally for console access
window.CRUDLogger = crudLogger;
window.CRUDStats = () => crudLogger.printSummary();

// Log initialization
console.log('%c🚀 CRUD Logger Initialized', 'color: #2ecc71; font-weight: bold; font-size: 14px;');
console.log('%cType "CRUDStats()" in console to see CRUD operations summary', 'color: #3498db; font-style: italic;');
console.log('%cType "CRUDLogger.getAllOperations()" to see all operations', 'color: #3498db; font-style: italic;');
