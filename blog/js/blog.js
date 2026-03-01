/**
 * Blog Management Module
 * Handles CRUD operations, likes, bookmarks, and comments
 */

import { BlogStorage, SessionManager } from './storage.js';
import { CRUDOperations } from './crud.js';
import { initializeImageEditor, getGalleryImages, setGalleryImages, clearGallery } from './imageEditor.js';
import { RichTextEditor } from './richEditor.js';
import {
    generateUUID,
    debounce,
    formatDate,
    formatDateShort,
    calculateReadTime,
    truncateText,
    highlightText,
    fileToBase64,
    showNotification,
    getUniqueCategories,
    sortBlogs,
    filterBlogsBySearch,
    filterBlogsByCategory,
    paginate,
    canEditBlog,
    escapeHtml
} from './utils.js';

// ----------------------------------------
// SEO & URL helpers
// ----------------------------------------

function updateMetaTag(name, content, isProperty = false) {
    let selector = isProperty ? `meta[property="${name}"]` : `meta[name="${name}"]`;
    let tag = document.querySelector(selector);
    if (!tag) {
        tag = document.createElement('meta');
        if (isProperty) tag.setAttribute('property', name);
        else tag.setAttribute('name', name);
        document.head.appendChild(tag);
    }
    tag.setAttribute('content', content);
}

function stripHtml(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return tmp.textContent || tmp.innerText || '';
}

function updateSEOForBlog(blog) {
    document.title = `${blog.title} - BlogHub`;
    updateMetaTag('description', blog.metaDescription || truncateText(stripHtml(blog.content), 150));
    updateMetaTag('keywords', blog.tags ? blog.tags.join(', ') : '');
    updateMetaTag('og:title', blog.title, true);
    updateMetaTag('og:description', blog.metaDescription || truncateText(stripHtml(blog.content), 150), true);
    updateMetaTag('og:url', window.location.href, true);

    // canonical link
    let link = document.querySelector('link[rel="canonical"]');
    if (!link) {
        link = document.createElement('link');
        link.rel = 'canonical';
        document.head.appendChild(link);
    }
    link.href = window.location.href;

    addStructuredData(blog);
}

function addStructuredData(blog) {
    // remove old JSON-LD if present
    const old = document.getElementById('ld-json');
    if (old) old.remove();

    const ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.id = 'ld-json';
    const data = {
        "@context": "https://schema.org",
        "@type": "BlogPosting",
        headline: blog.title,
        author: { "@type": "Person", name: blog.author },
        datePublished: blog.publishDate || blog.createdAt,
        image: blog.image,
        articleBody: stripHtml(blog.content).slice(0, 1000)
    };
    ld.textContent = JSON.stringify(data);
    document.head.appendChild(ld);
}

function handleUrlParams() {
    const params = new URLSearchParams(window.location.search);
    const blogId = params.get('blog');
    if (blogId) {
        window.viewBlog(blogId);
    } else {
        // if no blog query parameter, close any open modal and restore metadata
        const openModal = document.querySelector('.modal.show');
        if (openModal) {
            closeBlogView();
        }
    }
}

function closeBlogView(event) {
    // remove the modal
    const modal = event ? event.target.closest('.modal') : document.querySelector('.modal.show');
    if (modal) modal.remove();
    // revert metadata back to generic home values
    document.title = 'Blog Management System';
    updateMetaTag('description','A simple blog management system built with HTML, CSS and JavaScript.');
    updateMetaTag('keywords','');
    history.replaceState({}, '', 'index.html');
}


window.addEventListener('popstate', () => {
    handleUrlParams();
});


let currentPage = 1;
const BLOGS_PER_PAGE = 5;
let allBlogs = [];
let filteredBlogs = [];
let currentSearchTerm = '';
let currentCategory = 'all';
let currentSort = 'newest';
let editingBlogId = null;
let richEditor = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeBlogPage();
    handleUrlParams();
});

/**
 * Initialize blog page
 */
function initializeBlogPage() {
    if (!document.getElementById('blogsContainer')) return;

    currentPage = 1;
    // Load only published blogs for main display
    const currentUser = SessionManager.getCurrentUser();
    allBlogs = BlogStorage.getPublishedBlogs();

    // Show/hide draft and scheduled links if user is logged in
    const draftsLink = document.getElementById('draftsLink');
    const scheduledLink = document.getElementById('scheduledLink');
    if (draftsLink) {
        draftsLink.style.display = currentUser ? 'block' : 'none';
    }
    if (scheduledLink) {
        scheduledLink.style.display = currentUser ? 'block' : 'none';
    }

    // Initialize rich text editor
    richEditor = new RichTextEditor();

    setupEventListeners();
    initializeImageEditor();
    loadCategories();
    loadAndDisplayBlogs();
}

/**
 * Setup all event listeners
 */
function setupEventListeners() {
    // Create blog button
    const createBtn = document.getElementById('createBlogBtn');
    if (createBtn) {
        createBtn.addEventListener('click', openCreateBlogModal);
    }

    // Modal close buttons
    const closeBtn = document.querySelector('.close');
    if (closeBtn) {
        closeBtn.addEventListener('click', closeBlogModal);
    }

    const cancelBtn = document.getElementById('cancelBtn');
    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeBlogModal);
    }

    // Blog form submit
    const blogForm = document.getElementById('blogForm');
    if (blogForm) {
        blogForm.addEventListener('submit', handleBlogFormSubmit);
    }

    // Image preview
    const imageInput = document.getElementById('blogImage');
    if (imageInput) {
        imageInput.addEventListener('change', handleImagePreview);
    }

    // Video URL toggle
    const enableVideoCheckbox = document.getElementById('enableVideo');
    const videoSection = document.getElementById('videoSection');
    if (enableVideoCheckbox && videoSection) {
        enableVideoCheckbox.addEventListener('change', (e) => {
            videoSection.style.display = e.target.checked ? 'block' : 'none';
        });
    }

    // Search with debounce
    const searchInput = document.getElementById('searchInput');
    if (searchInput) {
        searchInput.addEventListener('input', debounce((e) => {
            currentSearchTerm = e.target.value;
            currentPage = 1;
            loadAndDisplayBlogs();
        }, 300));
    }

    // Category filter
    const categoryFilter = document.getElementById('categoryFilter');
    if (categoryFilter) {
        categoryFilter.addEventListener('change', handleCategoryFilter);
    }

    // Sort select
    const sortSelect = document.getElementById('sortBy');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            currentSort = e.target.value;
            currentPage = 1;
            loadAndDisplayBlogs();
        });
    }

    // Pagination
    const prevBtn = document.getElementById('prevBtn');
    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (currentPage > 1) {
                currentPage--;
                loadAndDisplayBlogs();
                window.scrollTo(0, 0);
            }
        });
    }

    const nextBtn = document.getElementById('nextBtn');
    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            const totalPages = Math.ceil(filteredBlogs.length / BLOGS_PER_PAGE);
            if (currentPage < totalPages) {
                currentPage++;
                loadAndDisplayBlogs();
                window.scrollTo(0, 0);
            }
        });
    }

    // Delete modal
    const deleteModal = document.getElementById('deleteModal');
    if (deleteModal) {
        const cancelDeleteBtn = document.getElementById('cancelDelete');
        if (cancelDeleteBtn) {
            cancelDeleteBtn.addEventListener('click', () => {
                deleteModal.classList.remove('show');
            });
        }

        const confirmDeleteBtn = document.getElementById('confirmDelete');
        if (confirmDeleteBtn) {
            confirmDeleteBtn.addEventListener('click', confirmDeleteBlog);
        }
    }

    // Saved blogs
    const savedBlogsLink = document.getElementById('savedBlogsLink');
    if (savedBlogsLink) {
        savedBlogsLink.addEventListener('click', (e) => {
            e.preventDefault();
            showSavedBlogs();
        });
    }

    const closeSavedModal = document.getElementById('closeSavedModal');
    if (closeSavedModal) {
        closeSavedModal.addEventListener('click', closeSavedBlogsModal);
    }

    // Draft and Scheduled posts
    const blogStatusSelect = document.getElementById('blogStatus');
    if (blogStatusSelect) {
        blogStatusSelect.addEventListener('change', (e) => {
            const scheduleGroup = document.getElementById('scheduleGroup');
            const submitBtn = document.getElementById('blogFormSubmitBtn');
            
            if (e.target.value === 'scheduled') {
                scheduleGroup.style.display = 'block';
                submitBtn.textContent = 'Schedule Post';
            } else if (e.target.value === 'draft') {
                scheduleGroup.style.display = 'none';
                submitBtn.textContent = 'Save as Draft';
            } else {
                scheduleGroup.style.display = 'none';
                submitBtn.textContent = 'Publish Now';
            }
        });
    }

    const draftsLink = document.getElementById('draftsLink');
    if (draftsLink) {
        const link = draftsLink.querySelector('a');
        if (link) {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                showDrafts();
            });
        }
    }

    const closeDraftsModal = document.getElementById('closeDraftsModal');
    if (closeDraftsModal) {
        closeDraftsModal.addEventListener('click', () => {
            document.getElementById('draftsModal').classList.remove('show');
        });
    }

    const scheduledLink = document.getElementById('scheduledLink');
    if (scheduledLink) {
        const link = scheduledLink.querySelector('a');
        if (link) {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                showScheduledPosts();
            });
        }
    }

    const closeScheduledModal = document.getElementById('closeScheduledModal');
    if (closeScheduledModal) {
        closeScheduledModal.addEventListener('click', () => {
            document.getElementById('scheduledModal').classList.remove('show');
        });
    }
}

/**
 * Load categories into filter
 */
function loadCategories() {
    const categoryFilter = document.getElementById('categoryFilter');
    if (!categoryFilter) return;

    const categories = getUniqueCategories(allBlogs);

    let categoryHTML = `
        <label class="filter-option">
            <input type="checkbox" value="all" checked>
            <span>All Categories</span>
        </label>
    `;

    categories.forEach(category => {
        categoryHTML += `
            <label class="filter-option">
                <input type="checkbox" value="${category}">
                <span>${category}</span>
            </label>
        `;
    });

    categoryFilter.innerHTML = categoryHTML;

    // Add change listeners to all checkboxes
    const checkboxes = categoryFilter.querySelectorAll('input[type="checkbox"]');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', handleCategoryFilter);
    });
}

/**
 * Handle category filter change
 */
function handleCategoryFilter() {
    const categoryFilter = document.getElementById('categoryFilter');
    const allCheckbox = categoryFilter.querySelector('input[value="all"]');
    const otherCheckboxes = categoryFilter.querySelectorAll('input[value!="all"]');

    if (allCheckbox.checked) {
        otherCheckboxes.forEach(cb => cb.checked = false);
        currentCategory = 'all';
    } else {
        allCheckbox.checked = false;
        const selectedCategories = Array.from(otherCheckboxes)
            .filter(cb => cb.checked)
            .map(cb => cb.value);

        currentCategory = selectedCategories.length === 0 ? 'all' : selectedCategories[0];
    }

    currentPage = 1;
    loadAndDisplayBlogs();
}

/**
 * Load and display blogs
 */
function loadAndDisplayBlogs() {
    // Filter blogs by search and category
    let blogs = allBlogs;

    // Apply search filter
    if (currentSearchTerm) {
        blogs = filterBlogsBySearch(blogs, currentSearchTerm);
    }

    // Apply category filter
    if (currentCategory !== 'all') {
        blogs = filterBlogsByCategory(blogs, currentCategory);
    }

    filteredBlogs = blogs;

    // Apply sorting
    filteredBlogs = sortBlogs(filteredBlogs, currentSort);

    // Paginate
    const paginationData = paginate(filteredBlogs, currentPage, BLOGS_PER_PAGE);

    // Display blogs
    displayBlogs(paginationData.data);

    // Update pagination
    updatePagination(paginationData);

    // Show/hide no blogs message
    const noBlogsMsg = document.getElementById('noBlogsMessage');
    if (noBlogsMsg) {
        noBlogsMsg.style.display = paginationData.totalItems === 0 ? 'block' : 'none';
    }
}

/**
 * Display blogs in the grid
 */
function displayBlogs(blogs) {
    const container = document.getElementById('blogsContainer');
    if (!container) return;

    const currentUser = SessionManager.getCurrentUser();

    if (blogs.length === 0) {
        container.innerHTML = '';
        return;
    }

    container.innerHTML = blogs.map(blog => {
        const readTime = calculateReadTime(blog.content);
        const excerpt = truncateText(blog.content, 150);
        const isLiked = currentUser && blog.likes.includes(currentUser.id);
        const isBookmarked = currentUser && blog.bookmarks.includes(currentUser.id);
        const canEdit = canEditBlog(currentUser, blog);
        const tagsDisplay = (blog.tags && blog.tags.length) ? blog.tags.map(tag => `<span class="blog-tag">#${escapeHtml(tag)}</span>`).join('') : '';
        const publishedDate = blog.publishDate ? formatDateShort(blog.publishDate) : formatDateShort(blog.createdAt);

        let blogHTML = `
            <div class="blog-card">
                <img src="${blog.image}" alt="${escapeHtml(blog.title)}" class="blog-image">
                <div class="blog-content">
                    <div class="blog-header">
                        <h3 class="blog-title">${escapeHtml(blog.title)}</h3>
                        <span class="blog-category">${escapeHtml(blog.category)}</span>
                    </div>
                    <div class="blog-meta">
                        <span>${escapeHtml(blog.author)}</span>
                        <span>${publishedDate}</span>
                        <span>⌛ ${readTime} min read</span>
                    </div>
                    ${tagsDisplay ? `<div class="blog-tags-container">${tagsDisplay}</div>` : ''}
                    <p class="blog-description">${highlightText(escapeHtml(excerpt), currentSearchTerm)}</p>
                    <div class="blog-stats">
                        <span class="blog-stat">♥ ${blog.likes.length}</span>
                        <span class="blog-stat">≡ ${blog.comments.length}</span>
                        <span class="blog-stat">◇ ${blog.bookmarks.length}</span>
                    </div>
                    <div class="blog-actions">
                        <button class="btn btn-primary btn-read" onclick="viewBlog('${blog.id}')">Read Blog</button>
        `;

        if (currentUser) {
            blogHTML += `
                        <button class="icon-btn ${isLiked ? 'active' : ''}" onclick="toggleLike('${blog.id}')" title="Like">♥</button>
                        <button class="icon-btn ${isBookmarked ? 'active' : ''}" onclick="toggleBookmark('${blog.id}')" title="Bookmark">◇</button>
            `;
        }

        if (canEdit) {
            blogHTML += `
                        <button class="btn btn-secondary" onclick="editBlog('${blog.id}')">Edit</button>
                        <button class="btn btn-danger" onclick="deleteBlog('${blog.id}')">Delete</button>
            `;
        }

        blogHTML += `
                    </div>
                </div>
            </div>
        `;

        return blogHTML;
    }).join('');
}

/**
 * Update pagination buttons and page numbers
 */
function updatePagination(paginationData) {
    const prevBtn = document.getElementById('prevBtn');
    const nextBtn = document.getElementById('nextBtn');
    const pageNumbers = document.getElementById('pageNumbers');

    if (prevBtn) prevBtn.disabled = paginationData.currentPage === 1;
    if (nextBtn) nextBtn.disabled = paginationData.currentPage === paginationData.totalPages;

    // Generate page numbers
    let pageHTML = '';
    for (let i = 1; i <= paginationData.totalPages; i++) {
        const isActive = i === paginationData.currentPage ? 'active' : '';
        pageHTML += `<button class="page-btn ${isActive}" onclick="goToPage(${i})">${i}</button>`;
    }

    if (pageNumbers) {
        pageNumbers.innerHTML = pageHTML;
    }
}

/**
 * Go to specific page
 */
window.goToPage = function(pageNum) {
    currentPage = pageNum;
    loadAndDisplayBlogs();
    window.scrollTo(0, 0);
};

/**
 * Open create blog modal
 */
function openCreateBlogModal() {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to create a blog', 'error');
        return;
    }

    editingBlogId = null;
    document.getElementById('modalTitle').textContent = 'Create New Blog';
    document.getElementById('blogForm').reset();
    richEditor.reset();
    document.getElementById('metaCount').textContent = '0';
    document.getElementById('publishDate').valueAsDate = new Date();
    document.getElementById('blogStatus').value = 'published';
    document.getElementById('scheduleGroup').style.display = 'none';
    document.getElementById('blogFormSubmitBtn').textContent = 'Publish Now';
    clearGallery();
    
    // Reset video URL section
    const enableVideoCheckbox = document.getElementById('enableVideo');
    const videoSection = document.getElementById('videoSection');
    if (enableVideoCheckbox && videoSection) {
        enableVideoCheckbox.checked = false;
        videoSection.style.display = 'none';
    }
    
    document.getElementById('blogModal').classList.add('show');
    
    // Add character counter for meta description
    const metaDesc = document.getElementById('metaDescription');
    if (metaDesc) {
        metaDesc.addEventListener('input', (e) => {
            document.getElementById('metaCount').textContent = e.target.value.length;
        });
    }
}

/**
 * Close blog modal
 */
function closeBlogModal() {
    document.getElementById('blogModal').classList.remove('show');
    editingBlogId = null;
}

/**
 * Handle blog form submit
 */
async function handleBlogFormSubmit(e) {
    e.preventDefault();

    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to create a blog', 'error');
        return;
    }

    const title = document.getElementById('blogTitle').value.trim();
    const category = document.getElementById('blogCategory').value.trim();
    const content = richEditor.getContent().trim();
    const focusKeyword = document.getElementById('focusKeyword').value.trim();
    const metaDescription = document.getElementById('metaDescription').value.trim();
    const tagsInput = document.getElementById('blogTags').value.trim();
    const publishDate = document.getElementById('publishDate').value;
    const blogImageInput = document.getElementById('blogImage');
    
    // Get videos only if checkbox is enabled
    const enableVideoCheckbox = document.getElementById('enableVideo');
    const videoUrlsInput = (enableVideoCheckbox && enableVideoCheckbox.checked) ? document.getElementById('videoUrls').value.trim() : '';
    
    const blogStatus = document.getElementById('blogStatus').value;
    const scheduleDateTime = document.getElementById('scheduleDateTime').value;

    // Get advertisement data
    const advertisementData = richEditor.getAdvertisementData();

    // Get gallery images
    const galleryImages = getGalleryImages();

    // Parse tags and video URLs
    const tags = tagsInput ? tagsInput.split(',').map(tag => tag.trim()).filter(tag => tag) : [];
    const videos = videoUrlsInput ? videoUrlsInput.split(',').map(url => url.trim()).filter(url => url) : [];

    // Validation
    if (!title || !category || !content) {
        showNotification('Please fill all required fields', 'error');
        return;
    }

    // Validate scheduled post
    if (blogStatus === 'scheduled') {
        if (!scheduleDateTime) {
            showNotification('Please select a schedule time', 'error');
            return;
        }
        const scheduledTime = new Date(scheduleDateTime);
        const now = new Date();
        if (scheduledTime <= now) {
            showNotification('Schedule time must be in the future', 'error');
            return;
        }
    }

    try {
        let imageBase64 = '';

        if (editingBlogId) {
            // ===== UPDATE OPERATION (CRUD) =====
            const existingBlog = BlogStorage.getBlogById(editingBlogId);
            // Use new image if provided, otherwise keep existing
            if (blogImageInput && blogImageInput.files.length > 0) {
                imageBase64 = await fileToBase64(blogImageInput.files[0]);
            } else {
                imageBase64 = existingBlog.image || 'https://via.placeholder.com/800x400?text=Blog';
            }

            const updates = {
                title,
                category,
                content,
                image: imageBase64,
                focusKeyword,
                metaDescription,
                tags,
                publishDate: publishDate || existingBlog.publishDate,
                videos,
                galleryImages: galleryImages,
                advertisement: advertisementData,
                status: blogStatus,
                scheduledPublishTime: blogStatus === 'scheduled' ? new Date(scheduleDateTime).toISOString() : null,
                updatedAt: new Date().toISOString()
            };

            BlogStorage.updateBlog(editingBlogId, updates);

            // Log CRUD UPDATE operation (with error handling)
            try {
                CRUDOperations.updateBlog(editingBlogId, updates);
            } catch (crudError) {
                console.warn('CRUD logging error (non-critical):', crudError);
            }

            const statusMsg = blogStatus === 'draft' ? 'saved as draft' : blogStatus === 'scheduled' ? 'scheduled for later' : 'published';
            showNotification(`Blog ${statusMsg} successfully`, 'success');
        } else {
            // ===== CREATE OPERATION (CRUD) =====
            // Get featured image from file input
            if (blogImageInput && blogImageInput.files.length > 0) {
                try {
                    imageBase64 = await fileToBase64(blogImageInput.files[0]);
                    console.log('Image converted to base64, length:', imageBase64.length);
                } catch (error) {
                    console.error('Error converting image:', error);
                    showNotification('Error processing image. Please try again.', 'error');
                    return;
                }
            } else {
                showNotification('Please upload a featured image', 'error');
                return;
            }

            const newBlog = {
                id: generateUUID(),
                title,
                author: currentUser.username,
                category,
                content,
                image: imageBase64,
                focusKeyword,
                metaDescription,
                tags,
                publishDate: publishDate || new Date().toISOString().split('T')[0],
                videos,
                galleryImages: galleryImages,
                advertisement: advertisementData,
                status: blogStatus,
                scheduledPublishTime: blogStatus === 'scheduled' ? new Date(scheduleDateTime).toISOString() : null,
                views: 0,
                viewHistory: [],
                likes: [],
                bookmarks: [],
                comments: [],
                createdAt: new Date().toISOString()
            };

            try {
                BlogStorage.addBlog(newBlog);
                console.log('Blog saved successfully:', newBlog.id);
                console.log('Blog object:', newBlog);
            } catch (storageError) {
                console.error('Error saving blog:', storageError);
                showNotification('Error saving blog. Storage limit may be exceeded.', 'error');
                return;
            }

            // Log CRUD CREATE operation (with error handling)
            try {
                CRUDOperations.createBlog(newBlog);
            } catch (crudError) {
                console.warn('CRUD logging error (non-critical):', crudError);
            }

            const statusMsg = blogStatus === 'draft' ? 'saved as draft' : blogStatus === 'scheduled' ? 'scheduled for later' : 'published';
            showNotification(`Blog ${statusMsg} successfully`, 'success');
        }

        closeBlogModal();
        allBlogs = BlogStorage.getPublishedBlogs();
        loadCategories();
        currentPage = 1;
        loadAndDisplayBlogs();
    } catch (error) {
        showNotification('Error saving blog', 'error');
        console.error('Error:', error);
    }
}

/**
 * Handle image preview
 */
function handleImagePreview(e) {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
        const previewDiv = document.getElementById('imagePreview');
        if (!previewDiv) return;
        
        previewDiv.innerHTML = `
            <div style="margin-top: 1rem;">
                <img src="${event.target.result}" alt="Preview" style="max-width: 100%; max-height: 300px; border-radius: 0.5rem; box-shadow: var(--shadow);">
                <p style="margin-top: 0.5rem; color: var(--text-light); font-size: 0.9rem;">${file.name}</p>
            </div>
        `;
    };
    reader.readAsDataURL(file);
}

/**
 * Edit blog
 */
window.editBlog = function(blogId) {
    const blog = BlogStorage.getBlogById(blogId);
    if (!blog) return;

    editingBlogId = blogId;
    document.getElementById('modalTitle').textContent = 'Edit Blog';
    document.getElementById('blogTitle').value = blog.title;
    document.getElementById('blogCategory').value = blog.category;
    richEditor.setContent(blog.content);
    document.getElementById('focusKeyword').value = blog.focusKeyword || '';
    document.getElementById('metaDescription').value = blog.metaDescription || '';
    document.getElementById('blogTags').value = (blog.tags && blog.tags.length) ? blog.tags.join(', ') : '';
    document.getElementById('publishDate').value = blog.publishDate || '';
    
    // Set video URL checkbox and field
    const hasVideos = blog.videos && blog.videos.length > 0;
    const enableVideoCheckbox = document.getElementById('enableVideo');
    const videoSection = document.getElementById('videoSection');
    if (enableVideoCheckbox && videoSection) {
        enableVideoCheckbox.checked = hasVideos;
        videoSection.style.display = hasVideos ? 'block' : 'none';
    }
    document.getElementById('videoUrls').value = hasVideos ? blog.videos.join(', ') : '';
    document.getElementById('metaCount').textContent = (blog.metaDescription || '').length;

    // Set advertisement data if exists
    if (blog.advertisement) {
        richEditor.setAdvertisementData(blog.advertisement);
    }

    // Set blog status and schedule datetime if exists
    document.getElementById('blogStatus').value = blog.status || 'published';
    if (blog.status === 'scheduled' && blog.scheduledPublishTime) {
        const scheduleGroup = document.getElementById('scheduleGroup');
        scheduleGroup.style.display = 'block';
        // Convert ISO string to datetime-local format
        const scheduledDate = new Date(blog.scheduledPublishTime);
        const datetimeValue = scheduledDate.toISOString().slice(0, 16);
        document.getElementById('scheduleDateTime').value = datetimeValue;
    } else {
        document.getElementById('scheduleGroup').style.display = 'none';
    }

    // Load gallery images if they exist
    if (blog.galleryImages && blog.galleryImages.length > 0) {
        setGalleryImages(blog.galleryImages);
    } else {
        clearGallery();
    }

    document.getElementById('blogModal').classList.add('show');
};

/**
 * Delete blog
 */
let blogToDelete = null;

window.deleteBlog = function(blogId) {
    blogToDelete = blogId;
    document.getElementById('deleteModal').classList.add('show');
};

/**
 * Confirm delete blog
 */
function confirmDeleteBlog() {
    if (blogToDelete) {
        try {
            // ===== DELETE OPERATION (CRUD) =====
            const blogToDeleteData = BlogStorage.getBlogById(blogToDelete);
            
            BlogStorage.deleteBlog(blogToDelete);

            // Log CRUD DELETE operation (with error handling)
            try {
                CRUDOperations.deleteBlog(blogToDelete, blogToDeleteData);
            } catch (crudError) {
                console.warn('CRUD logging error (non-critical):', crudError);
            }

            showNotification('Blog deleted successfully', 'success');
            document.getElementById('deleteModal').classList.remove('show');
            allBlogs = BlogStorage.getAllBlogs();
            loadCategories();
            currentPage = 1;
            loadAndDisplayBlogs();
            blogToDelete = null;
        } catch (error) {
            showNotification('Error deleting blog', 'error');
            console.error('Delete error:', error);
        }
    }
}

/**
 * Generate advertisement HTML
 */
function generateAdvertisementHTML(adData) {
    if (!adData || !adData.enabled || !adData.code) {
        return '';
    }

    return `
        <div class="advertisement-container" style="margin: 2rem 0; padding: 1.5rem; background-color: var(--light-bg); border: 2px dashed var(--border-color); border-radius: 0.75rem;">
            ${adData.code}
        </div>
    `;
}

/**
 * View full blog - Navigate to Word-doc style reader page
 */
window.viewBlog = function(blogId) {
    const blog = BlogStorage.getBlogById(blogId);
    if (!blog) {
        alert('Blog not found!');
        return;
    }
    
    // Navigate to the reader page with blog ID
    window.location.href = `reader.html?blog=${blogId}`;
}

/**
 * Display comments for a blog
 */
function displayComments(blogId) {
    const blog = BlogStorage.getBlogById(blogId);
    if (!blog) return;

    const commentsList = document.getElementById('commentsList');
    if (!commentsList) return;

    const currentUser = SessionManager.getCurrentUser();

    if (blog.comments.length === 0) {
        commentsList.innerHTML = '<p style="color: var(--text-light); text-align: center;">No comments yet. Be the first to comment!</p>';
        return;
    }

    commentsList.innerHTML = blog.comments.map(comment => {
        const canDeleteComment = currentUser && (currentUser.username === comment.user || currentUser.role === 'admin');
        return `
            <div style="background-color: var(--light-bg); padding: 1rem; border-radius: 0.5rem; margin-bottom: 1rem;">
                <div style="display: flex; justify-content: space-between; align-items: start;">
                    <div>
                        <strong>${escapeHtml(comment.user)}</strong>
                        <span style="color: var(--text-light); font-size: 0.85rem;"> • ${formatDateShort(comment.createdAt)}</span>
                    </div>
                    ${canDeleteComment ? `<button class="icon-btn" onclick="deleteComment('${blogId}', '${comment.id}')" title="Delete">✕</button>` : ''}
                </div>
                <p style="margin-top: 0.5rem;">${escapeHtml(comment.text)}</p>
            </div>
        `;
    }).join('');
}

/**
 * Submit comment
 */
window.submitComment = function(blogId) {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to comment', 'error');
        return;
    }

    const commentText = document.getElementById('commentText').value.trim();
    if (!commentText) {
        showNotification('Comment cannot be empty', 'error');
        return;
    }

    try {
        const newComment = {
            id: generateUUID(),
            user: currentUser.username,
            text: commentText,
            createdAt: new Date().toISOString()
        };

        BlogStorage.addComment(blogId, newComment);
        allBlogs = BlogStorage.getAllBlogs();

        // ===== CREATE OPERATION (CRUD) =====
        try {
            CRUDOperations.createComment(blogId, newComment);
        } catch (crudError) {
            console.warn('CRUD logging error (non-critical):', crudError);
        }

        showNotification('Comment added successfully', 'success');
        document.getElementById('commentText').value = '';
        displayComments(blogId);
        loadAndDisplayBlogs();
    } catch (error) {
        showNotification('Error adding comment', 'error');
        console.error('Comment error:', error);
    }
};

/**
 * Delete comment
 */
window.deleteComment = function(blogId, commentId) {
    if (confirm('Are you sure you want to delete this comment?')) {
        try {
            const blog = BlogStorage.getBlogById(blogId);
            const commentToDelete = blog.comments.find(c => c.id === commentId);

            BlogStorage.deleteComment(blogId, commentId);
            allBlogs = BlogStorage.getAllBlogs();

            // ===== DELETE OPERATION (CRUD) =====
            try {
                CRUDOperations.deleteComment(blogId, commentId, commentToDelete);
            } catch (crudError) {
                console.warn('CRUD logging error (non-critical):', crudError);
            }

            showNotification('Comment deleted successfully', 'success');
            displayComments(blogId);
            loadAndDisplayBlogs();
        } catch (error) {
            showNotification('Error deleting comment', 'error');
            console.error('Delete comment error:', error);
        }
    }
};

/**
 * Toggle like on blog
 */
window.toggleLike = function(blogId) {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to like blogs', 'error');
        return;
    }

    try {
        const blog = BlogStorage.getBlogById(blogId);
        if (!blog) return;

        const isLiked = blog.likes.includes(currentUser.id);

        if (isLiked) {
            BlogStorage.unlikeBlog(blogId, currentUser.id);
        } else {
            BlogStorage.likeBlog(blogId, currentUser.id);

            // ===== UPDATE OPERATION (CRUD) - LIKE =====
            try {
                const updatedBlog = BlogStorage.getBlogById(blogId);
                CRUDOperations.likeBlog(blogId, currentUser.id, updatedBlog.likes.length);
            } catch (crudError) {
                console.warn('CRUD logging error (non-critical):', crudError);
            }
        }

        allBlogs = BlogStorage.getAllBlogs();
        loadAndDisplayBlogs();
    } catch (error) {
        showNotification('Error liking blog', 'error');
        console.error('Like error:', error);
    }
};

/**
 * Toggle bookmark on blog
 */
window.toggleBookmark = function(blogId) {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to bookmark blogs', 'error');
        return;
    }

    try {
        const blog = BlogStorage.getBlogById(blogId);
        if (!blog) return;

        const isBookmarked = blog.bookmarks.includes(currentUser.id);

        if (isBookmarked) {
            BlogStorage.removeBookmark(blogId, currentUser.id);
        } else {
            BlogStorage.bookmarkBlog(blogId, currentUser.id);

            // ===== UPDATE OPERATION (CRUD) - BOOKMARK =====
            try {
                CRUDOperations.bookmarkBlog(blogId, currentUser.id);
            } catch (crudError) {
                console.warn('CRUD logging error (non-critical):', crudError);
            }
        }

        allBlogs = BlogStorage.getAllBlogs();
        loadAndDisplayBlogs();
    } catch (error) {
        showNotification('Error bookmarking blog', 'error');
        console.error('Bookmark error:', error);
    }
};

/**
 * Show saved/bookmarked blogs
 */
function showSavedBlogs() {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to view saved blogs', 'error');
        return;
    }

    const savedBlogs = allBlogs.filter(blog => blog.bookmarks.includes(currentUser.id));

    const savedBlogsModal = document.getElementById('savedBlogsModal');
    const savedBlogsContainer = document.getElementById('savedBlogsContainer');
    const noSavedMessage = document.getElementById('noSavedMessage');

    if (savedBlogs.length === 0) {
        savedBlogsContainer.innerHTML = '';
        noSavedMessage.style.display = 'block';
    } else {
        noSavedMessage.style.display = 'none';
        savedBlogsContainer.innerHTML = savedBlogs.map(blog => {
            const readTime = calculateReadTime(blog.content);
            const excerpt = truncateText(blog.content, 150);
            const tagsDisplay = (blog.tags && blog.tags.length) ? blog.tags.map(tag => `<span class="blog-tag">#${escapeHtml(tag)}</span>`).join('') : '';
            const publishedDate = blog.publishDate ? formatDateShort(blog.publishDate) : formatDateShort(blog.createdAt);

            return `
                <div class="blog-card">
                    <img src="${blog.image}" alt="${escapeHtml(blog.title)}" class="blog-image">
                    <div class="blog-content">
                        <div class="blog-header">
                            <h3 class="blog-title">${escapeHtml(blog.title)}</h3>
                            <span class="blog-category">${escapeHtml(blog.category)}</span>
                        </div>
                        <div class="blog-meta">
                            <span>${escapeHtml(blog.author)}</span>
                            <span>${publishedDate}</span>
                            <span>📖 ${readTime} min read</span>
                        </div>
                        ${tagsDisplay ? `<div class="blog-tags-container">${tagsDisplay}</div>` : ''}
                        <p class="blog-description">${escapeHtml(excerpt)}</p>
                        <div class="blog-stats">
                            <span class="blog-stat">♥ ${blog.likes.length}</span>
                            <span class="blog-stat">≡ ${blog.comments.length}</span>
                        </div>
                        <div class="blog-actions">
                            <button class="btn btn-primary btn-read" onclick="viewBlog('${blog.id}')">Read Blog</button>
                            <button class="icon-btn active" onclick="toggleBookmark('${blog.id}')" title="Bookmark">◇</button>
                        </div>
                    </div>
                </div>
            `;
        }).join('');
    }

    savedBlogsModal.classList.add('show');
}

/**
 * Close saved blogs modal
 */
function closeSavedBlogsModal() {
    document.getElementById('savedBlogsModal').classList.remove('show');
}

/**
 * Show drafts
 */
function showDrafts() {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to view drafts', 'error');
        return;
    }

    const drafts = BlogStorage.getDraftBlogs(currentUser.username);
    const container = document.getElementById('draftsContainer');
    const noMessage = document.getElementById('noDraftsMessage');

    if (drafts.length === 0) {
        container.innerHTML = '';
        noMessage.style.display = 'block';
    } else {
        noMessage.style.display = 'none';
        container.innerHTML = drafts.map(blog => `
            <div style="background-color: var(--card-bg); padding: 1rem; border-radius: 0.5rem; box-shadow: var(--shadow);">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                    <h3 style="margin: 0;">${escapeHtml(blog.title)}</h3>
                    <span class="status-badge draft">≣ Draft</span>
                </div>
                <p style="color: var(--text-light); margin: 0.5rem 0; font-size: 0.9rem;">${escapeHtml(blog.category)}</p>
                <small style="color: var(--text-light);">Last updated: ${formatDateShort(blog.updatedAt || blog.createdAt)}</small>
                <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                    <button class="btn btn-primary" onclick="editBlog('${blog.id}')">Edit</button>
                    <button class="btn btn-success" onclick="publishDraft('${blog.id}')">Publish</button>
                    <button class="btn btn-danger" onclick="deleteBlog('${blog.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    document.getElementById('draftsModal').classList.add('show');
}

/**
 * Show scheduled posts
 */
function showScheduledPosts() {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        showNotification('Please login to view scheduled posts', 'error');
        return;
    }

    const scheduled = BlogStorage.getScheduledBlogs(currentUser.username);
    const container = document.getElementById('scheduledContainer');
    const noMessage = document.getElementById('noScheduledMessage');

    if (scheduled.length === 0) {
        container.innerHTML = '';
        noMessage.style.display = 'block';
    } else {
        noMessage.style.display = 'none';
        container.innerHTML = scheduled.map(blog => `
            <div style="background-color: var(--card-bg); padding: 1rem; border-radius: 0.5rem; box-shadow: var(--shadow);">
                <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 1rem;">
                    <h3 style="margin: 0;">${escapeHtml(blog.title)}</h3>
                    <span class="status-badge scheduled">⏰ Scheduled</span>
                </div>
                <p style="color: var(--text-light); margin: 0.5rem 0; font-size: 0.9rem;">${escapeHtml(blog.category)}</p>
                <small style="color: var(--text-light);">Publishing: ${formatDate(blog.scheduledPublishTime)}</small>
                <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
                    <button class="btn btn-primary" onclick="editBlog('${blog.id}')">Edit</button>
                    <button class="btn btn-warning" onclick="publishNowFromScheduled('${blog.id}')">Publish Now</button>
                    <button class="btn btn-danger" onclick="deleteBlog('${blog.id}')">Delete</button>
                </div>
            </div>
        `).join('');
    }

    document.getElementById('scheduledModal').classList.add('show');
}

/**
 * Publish draft immediately
 */
window.publishDraft = function(blogId) {
    const blog = BlogStorage.getBlogById(blogId);
    if (!blog) return;

    BlogStorage.updateBlogStatus(blogId, 'published');
    showNotification('Blog published successfully', 'success');
    showDrafts();
    allBlogs = BlogStorage.getPublishedBlogs();
    loadAndDisplayBlogs();
};

/**
 * Publish scheduled post immediately
 */
window.publishNowFromScheduled = function(blogId) {
    const blog = BlogStorage.getBlogById(blogId);
    if (!blog) return;

    BlogStorage.updateBlogStatus(blogId, 'published');
    showNotification('Blog published successfully', 'success');
    showScheduledPosts();
    allBlogs = BlogStorage.getPublishedBlogs();
    loadAndDisplayBlogs();
};

/**
 * Unpublish a blog (move to draft)
 */
window.unpublishBlog = function(blogId) {
    if (!confirm('Are you sure you want to unpublish this blog?')) return;

    const blog = BlogStorage.getBlogById(blogId);
    if (!blog) return;

    BlogStorage.updateBlogStatus(blogId, 'draft');
    showNotification('Blog moved to drafts', 'success');
    allBlogs = BlogStorage.getPublishedBlogs();
    loadAndDisplayBlogs();
};

/**
 * Close modal on outside click
 */
window.addEventListener('click', (e) => {
    const blogModal = document.getElementById('blogModal');
    const deleteModal = document.getElementById('deleteModal');
    const savedBlogsModal = document.getElementById('savedBlogsModal');
    const draftsModal = document.getElementById('draftsModal');
    const scheduledModal = document.getElementById('scheduledModal');

    if (e.target === blogModal) blogModal.classList.remove('show');
    if (e.target === deleteModal) deleteModal.classList.remove('show');
    if (e.target === savedBlogsModal) savedBlogsModal.classList.remove('show');
    if (e.target === draftsModal) draftsModal.classList.remove('show');
    if (e.target === scheduledModal) scheduledModal.classList.remove('show');
});
