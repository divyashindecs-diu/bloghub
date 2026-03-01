/**
 * Dashboard Module
 * Handles admin dashboard functionality and statistics
 */

import { BlogStorage, UserStorage, SessionManager } from './storage.js';
import { escapeHtml, formatDate } from './utils.js';

let chartInstance = null;
let viewsChartInstance = null;

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeDashboard();
});

/**
 * Initialize dashboard
 */
function initializeDashboard() {
    // Check authentication and admin status
    const currentUser = SessionManager.getCurrentUser();

    if (!currentUser) {
        window.location.href = 'login.html';
        return;
    }

    if (currentUser.role !== 'admin') {
        window.location.href = 'index.html';
        return;
    }

    loadDashboardData();
}

/**
 * Load and display all dashboard data
 */
function loadDashboardData() {
    const users = UserStorage.getAllUsers();
    const blogs = BlogStorage.getAllBlogs();

    // Calculate statistics
    const totalUsers = users.length;
    const totalBlogs = blogs.length;
    const totalComments = blogs.reduce((sum, blog) => sum + blog.comments.length, 0);
    const totalLikes = blogs.reduce((sum, blog) => sum + blog.likes.length, 0);

    // Update stat cards
    document.getElementById('totalUsers').textContent = totalUsers;
    document.getElementById('totalBlogs').textContent = totalBlogs;
    document.getElementById('totalComments').textContent = totalComments;
    document.getElementById('totalLikes').textContent = totalLikes;

    // Display most viewed blog
    displayTopViewedBlog(blogs);

    // Display most liked blog
    displayTopBlog(blogs);

    // Display views per day chart
    displayViewsPerDayChart(blogs);

    // Display category distribution chart
    displayCategoryChart(blogs);

    // Display recent blogs table
    displayRecentBlogs(blogs);
}

/**
 * Display the most viewed blog
 */
function displayTopViewedBlog(blogs) {
    if (blogs.length === 0) {
        document.getElementById('topViewedBlogInfo').innerHTML = '<p>No blogs yet</p>';
        return;
    }

    // Find blog with most views
    const topViewedBlog = blogs.reduce((max, blog) => {
        const maxViews = max.views || 0;
        const blogViews = blog.views || 0;
        return blogViews > maxViews ? blog : max;
    });

    const topViewedBlogInfo = document.getElementById('topViewedBlogInfo');
    topViewedBlogInfo.innerHTML = `
        <h3>${escapeHtml(topViewedBlog.title)}</h3>
        <p><strong>Author:</strong> ${escapeHtml(topViewedBlog.author)}</p>
        <p><strong>Category:</strong> ${escapeHtml(topViewedBlog.category)}</p>
        <p><strong>Views:</strong> ${topViewedBlog.views || 0}</p>
        <p><strong>Likes:</strong> ${topViewedBlog.likes.length}</p>
        <p><strong>Comments:</strong> ${topViewedBlog.comments.length}</p>
        <p><strong>Created:</strong> ${formatDate(topViewedBlog.createdAt)}</p>
    `;
}

/**
 * Display views per day chart
 */
function displayViewsPerDayChart(blogs) {
    // Aggregate views by date from last 30 days
    const last30Days = {};
    const today = new Date();

    // Initialize last 30 days
    for (let i = 29; i >= 0; i--) {
        const date = new Date(today);
        date.setDate(date.getDate() - i);
        const dateStr = date.toISOString().split('T')[0];
        last30Days[dateStr] = 0;
    }

    // Count views from all blogs
    blogs.forEach(blog => {
        if (blog.viewHistory && Array.isArray(blog.viewHistory)) {
            blog.viewHistory.forEach(viewDate => {
                const dateStr = viewDate.split('T')[0];
                if (last30Days.hasOwnProperty(dateStr)) {
                    last30Days[dateStr]++;
                }
            });
        }
    });

    const dates = Object.keys(last30Days).map(d => {
        const date = new Date(d);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    });
    const viewCounts = Object.values(last30Days);

    const ctx = document.getElementById('viewsChart');
    if (!ctx) return;

    // Destroy existing chart
    if (viewsChartInstance) {
        viewsChartInstance.destroy();
    }

    // Use app's primary color from CSS
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--primary-color').trim() || '#E36A6A';
    const lightColor = getComputedStyle(document.documentElement).getPropertyValue('--secondary-color').trim() || '#FFB2B2';

    viewsChartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [{
                label: 'Views Per Day',
                data: viewCounts,
                borderColor: primaryColor,
                backgroundColor: primaryColor + '1A', // Add transparency
                borderWidth: 2,
                fill: true,
                tension: 0.4,
                pointBackgroundColor: primaryColor,
                pointBorderColor: '#ffffff',
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    position: 'top',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12,
                            weight: 'bold'
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        stepSize: Math.max(1, Math.ceil(Math.max(...viewCounts) / 5))
                    }
                }
            }
        }
    });
}

/**
 * Display the most liked blog
 */
function displayTopBlog(blogs) {
    if (blogs.length === 0) {
        document.getElementById('topBlogInfo').innerHTML = '<p>No blogs yet</p>';
        return;
    }

    // Find blog with most likes
    const topBlog = blogs.reduce((max, blog) => 
        blog.likes.length > max.likes.length ? blog : max
    );

    const topBlogInfo = document.getElementById('topBlogInfo');
    topBlogInfo.innerHTML = `
        <h3>${escapeHtml(topBlog.title)}</h3>
        <p><strong>Author:</strong> ${escapeHtml(topBlog.author)}</p>
        <p><strong>Category:</strong> ${escapeHtml(topBlog.category)}</p>
        <p><strong>Likes:</strong> ${topBlog.likes.length}</p>
        <p><strong>Comments:</strong> ${topBlog.comments.length}</p>
        <p><strong>Created:</strong> ${formatDate(topBlog.createdAt)}</p>
    `;
}

/**
 * Display category distribution chart
 */
function displayCategoryChart(blogs) {
    // Count blogs by category
    const categoryCount = {};
    blogs.forEach(blog => {
        const category = blog.category || 'Uncategorized';
        categoryCount[category] = (categoryCount[category] || 0) + 1;
    });

    const categories = Object.keys(categoryCount);
    const counts = Object.values(categoryCount);

    // Create chart
    const ctx = document.getElementById('categoryChart');
    if (!ctx) return;

    // Destroy existing chart
    if (chartInstance) {
        chartInstance.destroy();
    }

    const colors = generateChartColors(categories.length);

    chartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: categories,
            datasets: [{
                data: counts,
                backgroundColor: colors,
                borderColor: '#ffffff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                }
            }
        }
    });
}

/**
 * Generate chart colors
 */
function generateChartColors(count) {
    // Use app's color palette
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--primary-color').trim() || '#E36A6A';
    const secondaryColor = getComputedStyle(document.documentElement).getPropertyValue('--secondary-color').trim() || '#FFB2B2';
    const accentColor = getComputedStyle(document.documentElement).getPropertyValue('--accent-color').trim() || '#FFF2D0';
    
    const colors = [
        primaryColor,
        secondaryColor,
        accentColor,
        '#3498db', '#2ecc71', '#f39c12', '#9b59b6',
        '#1abc9c', '#34495e', '#e67e22', '#95a5a6', '#16a085'
    ];

    const result = [];
    for (let i = 0; i < count; i++) {
        result.push(colors[i % colors.length]);
    }

    return result;
}

/**
 * Display recent blogs in table
 */
function displayRecentBlogs(blogs) {
    const recentBlogsBody = document.getElementById('recentBlogsBody');
    if (!recentBlogsBody) return;

    // Sort blogs by creation date (newest first) and get top 10
    const recentBlogs = [...blogs]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 10);

    if (recentBlogs.length === 0) {
        recentBlogsBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; color: var(--text-light); padding: 2rem;">
                    No blogs yet
                </td>
            </tr>
        `;
        return;
    }

    recentBlogsBody.innerHTML = recentBlogs.map(blog => `
        <tr>
            <td><strong>${escapeHtml(blog.title)}</strong></td>
            <td>${escapeHtml(blog.author)}</td>
            <td>${escapeHtml(blog.category)}</td>
            <td>${blog.likes.length}</td>
            <td>${blog.comments.length}</td>
            <td>${formatDate(blog.createdAt)}</td>
        </tr>
    `).join('');
}

/**
 * Refresh dashboard data
 */
export function refreshDashboard() {
    loadDashboardData();
}

/**
 * Export user statistics
 */
export function getUserStatistics() {
    const users = UserStorage.getAllUsers();
    const blogs = BlogStorage.getAllBlogs();

    return {
        totalUsers: users.length,
        adminCount: users.filter(u => u.role === 'admin').length,
        userCount: users.filter(u => u.role === 'user').length,
        totalBlogs: blogs.length,
        totalComments: blogs.reduce((sum, blog) => sum + blog.comments.length, 0),
        totalLikes: blogs.reduce((sum, blog) => sum + blog.likes.length, 0),
        averageBlogsPerUser: blogs.length > 0 ? (blogs.length / users.length).toFixed(2) : 0
    };
}
