/**
 * Storage Management Module
 * Handles all LocalStorage operations for users and blogs
 */

const STORAGE_KEYS = {
    USERS: 'blog_users',
    BLOGS: 'blog_blogs',
    CURRENT_USER: 'blog_current_user',
    THEME: 'blog_theme'
};

/**
 * User Storage Operations
 */
export const UserStorage = {
    /**
     * Get all users from LocalStorage
     */
    getAllUsers() {
        const data = localStorage.getItem(STORAGE_KEYS.USERS);
        return data ? JSON.parse(data) : [];
    },

    /**
     * Add a new user
     */
    addUser(user) {
        const users = this.getAllUsers();
        users.push(user);
        localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
        return user;
    },

    /**
     * Find user by email
     */
    findByEmail(email) {
        const users = this.getAllUsers();
        return users.find(user => user.email === email);
    },

    /**
     * Find user by username
     */
    findByUsername(username) {
        const users = this.getAllUsers();
        return users.find(user => user.username === username);
    },

    /**
     * Get user by ID
     */
    getUserById(id) {
        const users = this.getAllUsers();
        return users.find(user => user.id === id);
    },

    /**
     * Verify user credentials
     */
    verifyCredentials(email, password) {
        const user = this.findByEmail(email);
        return user && user.password === password ? user : null;
    }
};

/**
 * Blog Storage Operations
 */
export const BlogStorage = {
    /**
     * Get all blogs from LocalStorage
     */
    getAllBlogs() {
        const data = localStorage.getItem(STORAGE_KEYS.BLOGS);
        return data ? JSON.parse(data) : [];
    },

    /**
     * Add a new blog
     */
    addBlog(blog) {
        const blogs = this.getAllBlogs();
        blogs.push(blog);
        localStorage.setItem(STORAGE_KEYS.BLOGS, JSON.stringify(blogs));
        return blog;
    },

    /**
     * Get blog by ID
     */
    getBlogById(id) {
        const blogs = this.getAllBlogs();
        return blogs.find(blog => blog.id === id);
    },

    /**
     * Update a blog
     */
    updateBlog(id, updates) {
        const blogs = this.getAllBlogs();
        const index = blogs.findIndex(blog => blog.id === id);
        if (index !== -1) {
            blogs[index] = { ...blogs[index], ...updates };
            localStorage.setItem(STORAGE_KEYS.BLOGS, JSON.stringify(blogs));
            return blogs[index];
        }
        return null;
    },

    /**
     * Delete a blog
     */
    deleteBlog(id) {
        const blogs = this.getAllBlogs();
        const filtered = blogs.filter(blog => blog.id !== id);
        localStorage.setItem(STORAGE_KEYS.BLOGS, JSON.stringify(filtered));
        return true;
    },

    /**
     * Get blogs by author
     */
    getBlogsByAuthor(authorId) {
        const blogs = this.getAllBlogs();
        return blogs.filter(blog => blog.author === authorId);
    },

    /**
     * Get blogs by category
     */
    getBlogsByCategory(category) {
        const blogs = this.getAllBlogs();
        return blogs.filter(blog => blog.category.toLowerCase() === category.toLowerCase());
    },

    /**
     * Get published blogs only (excludes drafts and scheduled)
     */
    getPublishedBlogs() {
        const blogs = this.getAllBlogs();
        const now = new Date().toISOString();
        return blogs.filter(blog => {
            if (!blog.status || blog.status === 'published') {
                // Check if scheduled post's publish time has arrived
                if (blog.scheduledPublishTime && blog.scheduledPublishTime > now) {
                    return false; // Still scheduled
                }
                return true;
            }
            return false;
        });
    },

    /**
     * Get draft blogs by author
     */
    getDraftBlogs(authorName) {
        const blogs = this.getAllBlogs();
        return blogs.filter(blog => blog.status === 'draft' && blog.author === authorName);
    },

    /**
     * Get scheduled blogs by author
     */
    getScheduledBlogs(authorName) {
        const blogs = this.getAllBlogs();
        const now = new Date().toISOString();
        return blogs.filter(blog => 
            blog.status === 'scheduled' && 
            blog.author === authorName &&
            blog.scheduledPublishTime &&
            blog.scheduledPublishTime > now
        );
    },

    /**
     * Get blogs by status
     */
    getBlogsByStatus(status, authorName = null) {
        const blogs = this.getAllBlogs();
        return blogs.filter(blog => {
            const matches = (blog.status || 'published') === status;
            if (authorName) {
                return matches && blog.author === authorName;
            }
            return matches;
        });
    },

    /**
     * Update blog status
     */
    updateBlogStatus(blogId, status, scheduledPublishTime = null) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            const updates = { status };
            if (scheduledPublishTime) {
                updates.scheduledPublishTime = scheduledPublishTime;
            }
            return this.updateBlog(blogId, updates);
        }
        return null;
    },

    /**
     * Add like to a blog
     */
    likeBlog(blogId, userId) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            if (!blog.likes.includes(userId)) {
                blog.likes.push(userId);
                return this.updateBlog(blogId, { likes: blog.likes });
            }
        }
        return null;
    },

    /**
     * Remove like from a blog
     */
    unlikeBlog(blogId, userId) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            const index = blog.likes.indexOf(userId);
            if (index !== -1) {
                blog.likes.splice(index, 1);
                return this.updateBlog(blogId, { likes: blog.likes });
            }
        }
        return null;
    },

    /**
     * Add bookmark to a blog
     */
    bookmarkBlog(blogId, userId) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            if (!blog.bookmarks.includes(userId)) {
                blog.bookmarks.push(userId);
                return this.updateBlog(blogId, { bookmarks: blog.bookmarks });
            }
        }
        return null;
    },

    /**
     * Remove bookmark from a blog
     */
    removeBookmark(blogId, userId) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            const index = blog.bookmarks.indexOf(userId);
            if (index !== -1) {
                blog.bookmarks.splice(index, 1);
                return this.updateBlog(blogId, { bookmarks: blog.bookmarks });
            }
        }
        return null;
    },

    /**
     * Add comment to a blog
     */
    addComment(blogId, comment) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            blog.comments.push(comment);
            return this.updateBlog(blogId, { comments: blog.comments });
        }
        return null;
    },

    /**
     * Delete comment from a blog
     */
    deleteComment(blogId, commentId) {
        const blog = this.getBlogById(blogId);
        if (blog) {
            blog.comments = blog.comments.filter(comment => comment.id !== commentId);
            return this.updateBlog(blogId, { comments: blog.comments });
        }
        return null;
    }
};

/**
 * Session Management
 */
export const SessionManager = {
    /**
     * Get the currently logged-in user
     */
    getCurrentUser() {
        const data = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
        return data ? JSON.parse(data) : null;
    },

    /**
     * Set the current user
     */
    setCurrentUser(user) {
        if (user) {
            localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
        } else {
            localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
    },

    /**
     * Check if user is authenticated
     */
    isAuthenticated() {
        return this.getCurrentUser() !== null;
    },

    /**
     * Logout current user
     */
    logout() {
        this.setCurrentUser(null);
    }
};

/**
 * Theme Management
 */
export const ThemeManager = {
    /**
     * Get current theme
     */
    getTheme() {
        return localStorage.getItem(STORAGE_KEYS.THEME) || 'light';
    },

    /**
     * Set theme
     */
    setTheme(theme) {
        localStorage.setItem(STORAGE_KEYS.THEME, theme);
        this.applyTheme(theme);
    },

    /**
     * Toggle theme
     */
    toggleTheme() {
        const currentTheme = this.getTheme();
        const newTheme = currentTheme === 'light' ? 'dark' : 'light';
        this.setTheme(newTheme);
        return newTheme;
    },

    /**
     * Apply theme to DOM
     */
    applyTheme(theme) {
        if (theme === 'dark') {
            document.body.classList.add('dark-mode');
        } else {
            document.body.classList.remove('dark-mode');
        }
    }
};

/**
 * Initialize storage and theme on page load
 */
export function initializeStorage() {
    // Apply saved theme
    const theme = ThemeManager.getTheme();
    ThemeManager.applyTheme(theme);

    // Initialize sample data if empty
    if (UserStorage.getAllUsers().length === 0) {
        initializeSampleData();
    }
}

/**
 * Initialize sample data for demo purposes
 */
function initializeSampleData() {
    // Sample users
    const sampleUsers = [
        {
            id: 'user-1',
            username: 'john_admin',
            email: 'admin@blog.com',
            password: 'admin123',
            role: 'admin'
        },
        {
            id: 'user-2',
            username: 'jane_user',
            email: 'user@blog.com',
            password: 'user123',
            role: 'user'
        }
    ];

    sampleUsers.forEach(user => UserStorage.addUser(user));
}
