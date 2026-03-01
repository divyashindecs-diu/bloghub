/**
 * Authentication Module
 * Handles user registration, login, and session management
 */

import { UserStorage, SessionManager, ThemeManager, initializeStorage } from './storage.js';
import { validateEmail, validateRequired, generateUUID, showNotification } from './utils.js';

// Initialize storage and theme on page load
document.addEventListener('DOMContentLoaded', () => {
    initializeStorage();
    setupThemeToggle();
    processCurrentPage();
});

/**
 * Setup theme toggle button
 */
function setupThemeToggle() {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.addEventListener('click', () => {
            const newTheme = ThemeManager.toggleTheme();
            updateThemeToggleIcon(newTheme);
        });
        // Set initial icon
        const currentTheme = ThemeManager.getTheme();
        updateThemeToggleIcon(currentTheme);
    }
}

/**
 * Update theme toggle icon
 */
function updateThemeToggleIcon(theme) {
    const themeToggle = document.getElementById('themeToggle');
    if (themeToggle) {
        themeToggle.textContent = theme === 'dark' ? '☀️' : '🌙';
    }
}

/**
 * Process page based on current URL
 */
function processCurrentPage() {
    const currentPage = window.location.pathname.split('/').pop();

    if (currentPage === 'register.html' || currentPage === '') {
        if (document.getElementById('registerForm')) {
            setupRegisterForm();
        } else {
            setupLoginPage();
        }
    } else if (currentPage === 'login.html') {
        setupLoginForm();
    } else {
        // For dashboard and index pages
        setupLogoutButton();
        setupUserInfo();
        checkAuthentication();
    }
}

/**
 * Setup Registration Form
 */
function setupRegisterForm() {
    const form = document.getElementById('registerForm');
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();

        // Get form values
        const username = document.getElementById('username').value.trim();
        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;
        const confirmPassword = document.getElementById('confirmPassword').value;
        const role = document.getElementById('role').value;

        // Clear previous errors
        clearFormErrors();

        // Validation
        let hasError = false;

        if (!username || username.length < 3) {
            showError('usernameError', 'Username must be at least 3 characters long');
            hasError = true;
        }

        if (UserStorage.findByUsername(username)) {
            showError('usernameError', 'Username already exists');
            hasError = true;
        }

        if (!validateEmail(email)) {
            showError('emailError', 'Please enter a valid email address');
            hasError = true;
        }

        if (UserStorage.findByEmail(email)) {
            showError('emailError', 'Email already registered');
            hasError = true;
        }

        if (password.length < 6) {
            showError('passwordError', 'Password must be at least 6 characters long');
            hasError = true;
        }

        if (password !== confirmPassword) {
            showError('confirmError', 'Passwords do not match');
            hasError = true;
        }

        if (hasError) return;

        // Create new user
        const newUser = {
            id: generateUUID(),
            username,
            email,
            password,
            role
        };

        UserStorage.addUser(newUser);
        showSuccess('Registration successful! Redirecting to login...');

        setTimeout(() => {
            window.location.href = 'login.html';
        }, 1500);
    });
}

/**
 * Setup Login Form
 */
function setupLoginForm() {
    const form = document.getElementById('loginForm');
    if (!form) return;

    form.addEventListener('submit', (e) => {
        e.preventDefault();

        const email = document.getElementById('email').value.trim();
        const password = document.getElementById('password').value;

        clearFormErrors();

        // Validation
        if (!validateEmail(email)) {
            showError('emailError', 'Please enter a valid email address');
            return;
        }

        if (!password) {
            showError('passwordError', 'Password is required');
            return;
        }

        // Verify credentials
        const user = UserStorage.verifyCredentials(email, password);

        if (!user) {
            showError('formError', 'Invalid email or password');
            return;
        }

        // Set current session
        SessionManager.setCurrentUser(user);
        showSuccess('Login successful! Redirecting...');

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1500);
    });
}

/**
 * Setup Logout Button
 */
function setupLogoutButton() {
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            SessionManager.logout();
            showNotification('Logged out successfully', 'success');
            setTimeout(() => {
                window.location.href = 'login.html';
            }, 1000);
        });
    }
}

/**
 * Setup User Info Display
 */
function setupUserInfo() {
    const currentUser = SessionManager.getCurrentUser();
    const userInfo = document.getElementById('userInfo');
    const adminLink = document.getElementById('adminLink');

    if (userInfo && currentUser) {
        userInfo.textContent = `${currentUser.username} (${currentUser.role})`;
    }

    // Show admin link for admins
    if (adminLink && currentUser && currentUser.role === 'admin') {
        adminLink.style.display = 'block';
    }
}

/**
 * Check if user is authenticated
 */
function checkAuthentication() {
    const currentPage = window.location.pathname.split('/').pop();

    // Allow index to load for guests (they'll see limited content)
    if (currentPage === 'index.html' || currentPage === '') {
        return;
    }

    // Check for protected pages like dashboard
    if (currentPage === 'dashboard.html') {
        const currentUser = SessionManager.getCurrentUser();
        if (!currentUser || currentUser.role !== 'admin') {
            showNotification('Admin access required', 'error');
            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1500);
        }
    }
}

/**
 * Setup Login Page (if not on login.html)
 */
function setupLoginPage() {
    const loginForm = document.getElementById('loginForm');
    if (!loginForm) {
        setupLoginForm();
    }
}

/**
 * Show error message
 */
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.add('show');
    }
}

/**
 * Show success message
 */
function showSuccess(message) {
    const successElement = document.getElementById('formSuccess');
    if (successElement) {
        successElement.textContent = message;
        successElement.classList.add('show');
    }
}

/**
 * Clear form errors
 */
function clearFormErrors() {
    const errors = document.querySelectorAll('.error-message');
    errors.forEach(error => {
        error.textContent = '';
        error.classList.remove('show');
    });

    const success = document.querySelector('.success-message');
    if (success) {
        success.textContent = '';
        success.classList.remove('show');
    }
}

/**
 * Logout if user is not authenticated (for protected pages)
 */
export function requireAuth() {
    const currentUser = SessionManager.getCurrentUser();
    if (!currentUser) {
        window.location.href = 'login.html';
        return null;
    }
    return currentUser;
}

/**
 * Check if user is admin
 */
export function isAdmin() {
    const currentUser = SessionManager.getCurrentUser();
    return currentUser && currentUser.role === 'admin';
}

/**
 * Export for use in other modules
 */
export { SessionManager };
