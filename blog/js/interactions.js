/**
 * Interactive Effects & User Experience Enhancements
 * Adds smooth animations, micro-interactions, and creative effects
 */

document.addEventListener('DOMContentLoaded', () => {
    initializeInteractions();
});

/**
 * Initialize all interactive effects
 */
function initializeInteractions() {
    addButtonRippleEffect();
    addCardAnimations();
    addScrollAnimations();
    addFormInteractions();
    addElementHoverEffects();
}

/**
 * Add ripple effect to buttons on click
 */
function addButtonRippleEffect() {
    const buttons = document.querySelectorAll('.btn, .icon-btn, .page-btn');
    
    buttons.forEach(button => {
        button.addEventListener('click', function(e) {
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.width = ripple.style.height = size + 'px';
            ripple.style.left = x + 'px';
            ripple.style.top = y + 'px';
            ripple.className = 'ripple';
            ripple.style.position = 'absolute';
            ripple.style.pointerEvents = 'none';
            ripple.style.borderRadius = '50%';
            ripple.style.backgroundColor = 'rgba(255, 255, 255, 0.6)';
            ripple.style.animation = 'rippleAnimation 0.6s ease-out';
            ripple.style.transform = 'scale(0)';
            
            this.style.position = 'relative';
            this.style.overflow = 'hidden';
            this.appendChild(ripple);
            
            setTimeout(() => ripple.remove(), 600);
        });
    });
}

/**
 * Add smooth animations to cards on page load
 */
function addCardAnimations() {
    const cards = document.querySelectorAll('.blog-card, .sidebar-section, .dashboard-card, .stat-card');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry, index) => {
            if (entry.isIntersecting) {
                setTimeout(() => {
                    entry.target.style.animation = 'slideUp 0.5s ease forwards';
                    entry.target.style.opacity = '0';
                    entry.target.style.animationDelay = (index * 0.1) + 's';
                }, 0);
                observer.unobserve(entry.target);
            }
        });
    }, { threshold: 0.1 });
    
    cards.forEach(card => observer.observe(card));
}

/**
 * Add scroll animations for elements
 */
function addScrollAnimations() {
    const elements = document.querySelectorAll('h1, h2, h3, .blog-title, .action-bar');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.style.animation = 'slideUp 0.6s ease forwards';
                entry.target.style.opacity = '0';
            }
        });
    }, { threshold: 0.5 });
    
    elements.forEach(el => observer.observe(el));
}

/**
 * Enhanced form interactions
 */
function addFormInteractions() {
    const inputs = document.querySelectorAll('input, textarea, select');
    
    inputs.forEach(input => {
        // Focus effect
        input.addEventListener('focus', function() {
            this.style.transform = 'scale(1.01)';
        });
        
        input.addEventListener('blur', function() {
            this.style.transform = 'scale(1)';
        });
        
        // Typing animation
        input.addEventListener('input', function() {
            this.style.boxShadow = '0 0 15px rgba(227, 106, 106, 0.2)';
            
            clearTimeout(this.shadowTimeout);
            this.shadowTimeout = setTimeout(() => {
                this.style.boxShadow = '';
            }, 300);
        });
    });
}

/**
 * Add hover effects to various elements
 */
function addElementHoverEffects() {
    // Links
    const links = document.querySelectorAll('a:not(.nav-link)');
    links.forEach(link => {
        link.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-2px)';
        });
        
        link.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0)';
        });
    });
    
    // Blog tags
    const tags = document.querySelectorAll('.blog-tag');
    tags.forEach(tag => {
        tag.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.08) rotate(0deg)';
        });
        
        tag.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1) rotate(0deg)';
        });
    });
}

/**
 * Add ripple animation CSS
 */
function addRippleAnimation() {
    const style = document.createElement('style');
    style.textContent = `
        @keyframes rippleAnimation {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
    `;
    document.head.appendChild(style);
}

// Initialize ripple animation
addRippleAnimation();

/**
 * Smooth page transitions
 */
window.addEventListener('beforeunload', () => {
    document.body.style.opacity = '0.8';
    document.body.style.transition = 'opacity 0.3s ease';
});

/**
 * Add subtle parallax effect on scroll
 */
document.addEventListener('scroll', () => {
    const scrolled = window.scrollY;
    const parallaxElements = document.querySelectorAll('.blog-image');
    
    parallaxElements.forEach(el => {
        el.style.transform = `translateY(${scrolled * 0.1}px)`;
    });
});

/**
 * Enhance image gallery with hover effects
 */
function enhanceGalleryImages() {
    const images = document.querySelectorAll('.image-gallery img, .ad-image-preview img');
    
    images.forEach(img => {
        img.addEventListener('mouseenter', function() {
            this.style.transform = 'scale(1.05)';
        });
        
        img.addEventListener('mouseleave', function() {
            this.style.transform = 'scale(1)';
        });
    });
}

// Call after images load
window.addEventListener('load', enhanceGalleryImages);

/**
 * Add typing animation effect for titles
 */
function addTypingEffect(element, text, speed = 50) {
    let index = 0;
    element.textContent = '';
    
    function type() {
        if (index < text.length) {
            element.textContent += text.charAt(index);
            index++;
            setTimeout(type, speed);
        }
    }
    
    type();
}

/**
 * Smooth scroll to element
 */
window.scrollToElement = function(elementId) {
    const element = document.getElementById(elementId);
    if (element) {
        element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
};

export { addButtonRippleEffect, addCardAnimations, addScrollAnimations, addFormInteractions };
