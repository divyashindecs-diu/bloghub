/**
 * Blog Reader Module
 * Handles blog display in Word-document style format
 */

import { BlogStorage, SessionManager } from './storage.js';

class BlogReader {
    constructor() {
        this.currentBlog = null;
        this.currentUser = null;
        this.init();
    }

    debug(message) {
        console.log('[BlogReader]', message);
        const debugOutput = document.getElementById('debugOutput');
        if (debugOutput) {
            debugOutput.innerHTML += `<div>${message}</div>`;
            debugOutput.scrollTop = debugOutput.scrollHeight;
        }
    }

    init() {
        this.loadUserInfo();
        this.loadBlogFromURL();
        this.setupEventListeners();
        this.setupTheme();
    }

    loadUserInfo() {
        try {
            this.currentUser = SessionManager.getCurrentUser() || null;
            const userInfoEl = document.getElementById('userInfo');
            if (this.currentUser) {
                userInfoEl.textContent = `Welcome, ${this.currentUser.username}`;
            }
        } catch (e) {
            console.error('Error loading user info:', e);
        }
    }

    loadBlogFromURL() {
        const params = new URLSearchParams(window.location.search);
        const blogId = params.get('blog');
        
        this.debug('Blog ID: ' + (blogId || 'NONE'));
        
        if (!blogId) {
            this.debug('ERROR: No blog ID provided');
            window.location.href = 'index.html';
            return;
        }

        try {
            this.debug('Fetching from storage...');
            this.currentBlog = BlogStorage.getBlogById(blogId);
            
            if (this.currentBlog) {
                this.debug('Blog found, image size: ' + (this.currentBlog.image ? this.currentBlog.image.length + 'b' : '0b'));
            }
            
            if (!this.currentBlog) {
                this.debug('ERROR: Blog not found');
                alert('Blog not found!');
                window.location.href = 'index.html';
                return;
            }

            this.renderBlog();
            this.generateTableOfContents();
            this.handleViewCount();
            this.updateSEO();
            this.debug('Blog rendered');
        } catch (e) {
            console.error('Error loading blog:', e);
            alert('Error loading blog. Please try again.');
            window.location.href = 'index.html';
        }
    }

    renderBlog() {
        const blog = this.currentBlog;

        // Title
        document.getElementById('blogTitle').textContent = blog.title;
        document.title = `${blog.title} - BlogHub`;

        // Image with fallback
        const imgElement = document.getElementById('blogImage');
        this.debug('Setting image (size: ' + (blog.image ? Math.round(blog.image.length/1024) + 'KB' : '0KB') + ')');
        
        if (blog.image) {
            imgElement.src = blog.image;
            imgElement.style.display = 'block';
            imgElement.onerror = () => {
                this.debug('Image load failed, using placeholder');
                imgElement.src = 'https://via.placeholder.com/800x400?text=' + encodeURIComponent(blog.title.substring(0, 20));
            };
        } else {
            this.debug('No image in blog data, using placeholder');
            imgElement.src = 'https://via.placeholder.com/800x400?text=' + encodeURIComponent(blog.title.substring(0, 20));
        }
        imgElement.alt = blog.title;

        // Metadata
        document.getElementById('blogAuthor').textContent = blog.author;
        document.getElementById('blogDate').textContent = this.formatDate(blog.publishDate || blog.createdAt);
        document.getElementById('blogCategory').textContent = blog.category;
        
        const readTime = this.calculateReadTime(blog.content);
        document.getElementById('readTime').textContent = `${readTime} min`;

        // Tags
        if (blog.tags && blog.tags.length > 0) {
            const tagsList = document.getElementById('tagsList');
            tagsList.innerHTML = blog.tags.map(tag => 
                `<span class="tag-badge">#${this.escapeHtml(tag)}</span>`
            ).join('');
            document.getElementById('tagsContainer').style.display = 'block';
        }

        // Meta Description
        if (blog.metaDescription) {
            document.getElementById('metaDescription').textContent = blog.metaDescription;
            document.getElementById('metaDescContainer').style.display = 'block';
        }

        // Content
        const contentContainer = document.getElementById('contentContainer');
        contentContainer.innerHTML = blog.content;

        // Gallery
        if (blog.galleryImages && blog.galleryImages.length > 0) {
            const galleryContainer = document.getElementById('galleryContainer');
            galleryContainer.innerHTML = blog.galleryImages.map((img, idx) => 
                `<div class="gallery-item" onclick="this.querySelector('img').click();" style="cursor: pointer;">
                    <img src="${img.data}" alt="Gallery ${idx + 1}" style="width: 100%; height: 100%; object-fit: cover;">
                </div>`
            ).join('');
            document.getElementById('gallerySection').style.display = 'block';
        }

        // Videos
        if (blog.videos && blog.videos.length > 0) {
            const videosContainer = document.getElementById('videosContainer');
            videosContainer.innerHTML = blog.videos.map((video, idx) => {
                const videoUrl = video.url || video;
                const displayUrl = this.escapeHtml(videoUrl);
                return `<div class="video-card">
                    <a href="${this.getProperVideoLink(videoUrl)}" target="_blank" class="video-link" title="Open video">
                        ▶ Video ${idx + 1}
                    </a>
                    <p style="margin: 0.5rem 0 0 0; color: var(--text-light); font-size: 0.85rem; word-break: break-all;">
                        ${displayUrl}
                    </p>
                </div>`;
            }).join('');
            document.getElementById('videosSection').style.display = 'block';
        }

        // Advertisement
        if (blog.advertisement && blog.advertisement.enabled && blog.advertisement.code) {
            document.getElementById('adContent').innerHTML = blog.advertisement.code;
            document.getElementById('adSection').style.display = 'block';
        }

        // Like/Bookmark Status
        this.updateLikeBookmarkStatus();

        // Comments
        this.renderComments();
        this.setupCommentForm();
    }

    updateLikeBookmarkStatus() {
        const blog = this.currentBlog;
        const likeBtn = document.getElementById('likeBtn');
        const bookmarkBtn = document.getElementById('bookmarkBtn');
        const likesCount = document.getElementById('likesCount');

        likesCount.textContent = (blog.likes || []).length;

        if (this.currentUser && (blog.likes || []).includes(this.currentUser.id)) {
            likeBtn.classList.add('active');
            document.getElementById('likeIcon').textContent = '❤️';
        }

        if (this.currentUser && (blog.bookmarks || []).includes(this.currentUser.id)) {
            bookmarkBtn.classList.add('active');
        }

        // Show edit button for author
        const editBtn = document.getElementById('editBtn');
        if (this.currentUser && blog.author === this.currentUser.name) {
            editBtn.style.display = 'inline-flex';
        }
    }

    renderComments() {
        const blog = this.currentBlog;
        const commentsList = document.getElementById('commentsList');
        if (!commentsList) return;
        
        const commentsCount = document.getElementById('commentsCount');

        commentsCount.textContent = (blog.comments || []).length;

        if (!blog.comments || blog.comments.length === 0) {
            commentsList.innerHTML = '<div class="no-comments">No comments yet. Be the first to comment!</div>';
            return;
        }

        commentsList.innerHTML = (blog.comments || []).map(comment => `
            <div class="comment-item">
                <div class="comment-header">
                    <strong class="comment-author">${this.escapeHtml(comment.author || comment.user || 'Anonymous')}</strong>
                    <span class="comment-date">${this.formatDate(comment.createdAt)}</span>
                </div>
                <p class="comment-text">${this.escapeHtml(comment.text)}</p>
            </div>
        `).join('');
    }

    setupCommentForm() {
        const commentForm = document.getElementById('commentForm');
        const guestNotice = document.getElementById('guestNotice');

        if (this.currentUser) {
            commentForm.style.display = 'block';
            guestNotice.style.display = 'none';
        } else {
            commentForm.style.display = 'none';
            guestNotice.style.display = 'block';
        }
    }

    generateTableOfContents() {
        const contentContainer = document.getElementById('contentContainer');
        const headings = contentContainer.querySelectorAll('h1, h2, h3');
        const toc = document.getElementById('tableOfContents');

        if (headings.length === 0) {
            toc.innerHTML = '<p style="color: var(--text-light); font-size: 0.9rem;">No headings found</p>';
            return;
        }

        let tocHTML = '';
        headings.forEach((heading, idx) => {
            const id = `heading-${idx}`;
            heading.id = id;
            const level = parseInt(heading.tagName[1]);
            const indent = (level - 1) * 10;
            tocHTML += `<a href="#${id}" style="margin-left: ${indent}px;">${heading.textContent}</a>`;
        });

        toc.innerHTML = tocHTML;
    }

    setupEventListeners() {
        // Like Button
        document.getElementById('likeBtn').addEventListener('click', () => this.toggleLike());

        // Bookmark Button
        document.getElementById('bookmarkBtn').addEventListener('click', () => this.toggleBookmark());

        // Share Button
        document.getElementById('shareBtn').addEventListener('click', () => {
            document.getElementById('shareModal').classList.add('show');
        });

        // Close Share Modal
        document.getElementById('closeShare').addEventListener('click', () => {
            document.getElementById('shareModal').classList.remove('show');
        });

        // Edit Button
        document.getElementById('editBtn').addEventListener('click', () => this.editBlog());

        // Comment Submit
        document.getElementById('submitCommentBtn').addEventListener('click', () => this.submitComment());
        document.getElementById('cancelCommentBtn').addEventListener('click', () => {
            document.getElementById('commentText').value = '';
        });

        // Print Button
        document.getElementById('printBtn').addEventListener('click', () => window.print());

        // Back Link
        document.getElementById('backLink').addEventListener('click', (e) => {
            e.preventDefault();
            window.history.back();
        });

        // Share Modal Close
        document.getElementById('shareModal').addEventListener('click', (e) => {
            if (e.target.id === 'shareModal') {
                document.getElementById('shareModal').classList.remove('show');
            }
        });
    }

    toggleLike() {
        if (!this.currentUser) {
            alert('Please log in to like blogs');
            window.location.href = 'login.html';
            return;
        }

        const blog = this.currentBlog;
        const likes = blog.likes || [];
        const userId = this.currentUser.id;

        if (likes.includes(userId)) {
            blog.likes = likes.filter(id => id !== userId);
        } else {
            blog.likes.push(userId);
        }

        BlogStorage.updateBlog(blog);
        this.updateLikeBookmarkStatus();
    }

    toggleBookmark() {
        if (!this.currentUser) {
            alert('Please log in to bookmark blogs');
            window.location.href = 'login.html';
            return;
        }

        const blog = this.currentBlog;
        const bookmarks = blog.bookmarks || [];
        const userId = this.currentUser.id;

        if (bookmarks.includes(userId)) {
            blog.bookmarks = bookmarks.filter(id => id !== userId);
        } else {
            blog.bookmarks.push(userId);
        }

        BlogStorage.updateBlog(blog);
        this.updateLikeBookmarkStatus();
        alert('Bookmark updated!');
    }

    submitComment() {
        if (!this.currentUser) {
            alert('Please log in to comment');
            window.location.href = 'login.html';
            return;
        }

        const commentText = document.getElementById('commentText').value.trim();
        if (!commentText) {
            alert('Please write a comment');
            return;
        }

        const comment = {
            id: Date.now(),
            author: this.currentUser.name,
            text: commentText,
            createdAt: new Date().toISOString()
        };

        this.currentBlog.comments = this.currentBlog.comments || [];
        this.currentBlog.comments.push(comment);
        BlogStorage.updateBlog(this.currentBlog);

        document.getElementById('commentText').value = '';
        this.renderComments();
        alert('Comment posted successfully!');
    }

    editBlog() {
        // Store current blog in session to pre-fill edit form
        sessionStorage.setItem('editBlogId', this.currentBlog.id);
        window.location.href = `index.html?edit=${this.currentBlog.id}`;
    }

    handleViewCount() {
        try {
            const blog = this.currentBlog;
            blog.views = (blog.views || 0) + 1;
            BlogStorage.updateBlog(blog);
        } catch (e) {
            console.error('Error updating view count:', e);
        }
    }

    updateSEO() {
        const blog = this.currentBlog;
        
        // Update meta tags
        document.title = `${blog.title} - BlogHub`;
        
        let descMeta = document.querySelector('meta[name="description"]');
        if (!descMeta) {
            descMeta = document.createElement('meta');
            descMeta.name = 'description';
            document.head.appendChild(descMeta);
        }
        descMeta.content = blog.metaDescription || blog.content.substring(0, 160);

        // Open Graph meta tags
        const ogTags = [
            { property: 'og:title', content: blog.title },
            { property: 'og:description', content: blog.metaDescription || blog.content.substring(0, 160) },
            { property: 'og:image', content: blog.image },
            { property: 'og:url', content: window.location.href },
            { property: 'og:type', content: 'article' }
        ];

        ogTags.forEach(tag => {
            let el = document.querySelector(`meta[property="${tag.property}"]`);
            if (!el) {
                el = document.createElement('meta');
                el.setAttribute('property', tag.property);
                document.head.appendChild(el);
            }
            el.content = tag.content;
        });
    }

    calculateReadTime(html) {
        const text = html.replace(/<[^>]*>/g, '');
        const words = text.split(/\s+/).length;
        return Math.ceil(words / 200);
    }

    formatDate(dateString) {
        const date = new Date(dateString);
        const options = { year: 'numeric', month: 'long', day: 'numeric' };
        return date.toLocaleDateString('en-US', options);
    }

    escapeHtml(text) {
        if (!text) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    getProperVideoLink(url) {
        if (!url) return '#';
        url = url.trim();
        
        // YouTube URL extraction
        const youtubeRegex = /(?:youtube\.com\/watch\?v=|youtu\.be\/)([a-zA-Z0-9_-]+)/;
        const youtubeMatch = url.match(youtubeRegex);
        if (youtubeMatch && youtubeMatch[1]) {
            return `https://www.youtube.com/watch?v=${youtubeMatch[1]}`;
        }
        
        // Vimeo URL extraction
        const vimeoRegex = /vimeo\.com\/(\d+)/;
        const vimeoMatch = url.match(vimeoRegex);
        if (vimeoMatch && vimeoMatch[1]) {
            return `https://vimeo.com/${vimeoMatch[1]}`;
        }
        
        // If it's already a proper URL, return as is
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }
        
        // Add https:// if missing
        return 'https://' + url;
    }

    setupTheme() {
        const themeToggle = document.getElementById('themeToggle');
        const savedTheme = localStorage.getItem('theme') || 'light';
        
        if (savedTheme === 'dark') {
            document.body.classList.add('dark-mode');
        }

        themeToggle.addEventListener('click', () => {
            document.body.classList.toggle('dark-mode');
            const isDarkMode = document.body.classList.contains('dark-mode');
            localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
        });
    }
}

// Share Functions
function shareFacebook() {
    const url = window.location.href;
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    window.open(facebookUrl, '_blank');
    document.getElementById('shareModal').classList.remove('show');
}

function shareTwitter() {
    const url = window.location.href;
    const text = document.getElementById('blogTitle').textContent;
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text + ' - BlogHub')}`;
    window.open(twitterUrl, '_blank');
    document.getElementById('shareModal').classList.remove('show');
}

function shareLinkedIn() {
    const url = window.location.href;
    const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    window.open(linkedinUrl, '_blank');
    document.getElementById('shareModal').classList.remove('show');
}

function shareWhatsApp() {
    const url = window.location.href;
    const text = document.getElementById('blogTitle').textContent;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text + ' ' + url)}`;
    window.open(whatsappUrl, '_blank');
    document.getElementById('shareModal').classList.remove('show');
}

function shareEmail() {
    const subject = document.getElementById('blogTitle').textContent;
    const body = `Check out this blog: ${window.location.href}`;
    const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;
    document.getElementById('shareModal').classList.remove('show');
}

function copyLink() {
    const url = window.location.href;
    navigator.clipboard.writeText(url).then(() => {
        alert('Link copied to clipboard!');
        document.getElementById('shareModal').classList.remove('show');
    }).catch(() => {
        alert('Failed to copy link');
    });
}

// Initialize reader when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new BlogReader();
});
