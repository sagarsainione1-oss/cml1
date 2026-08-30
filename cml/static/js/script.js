// ============================================
// CML Website - Main JavaScript File
// Enhanced with Archive and Past Events Features
// ============================================

// Enhanced Mobile Menu Toggle
const mobileMenu = document.querySelector('.mobile-menu');
const navLinks = document.querySelector('.nav-links');

mobileMenu?.addEventListener('click', () => {
    navLinks.classList.toggle('active');
    mobileMenu.innerHTML = navLinks.classList.contains('active') ? '✕' : '☰';
    document.body.style.overflow = navLinks.classList.contains('active') ? 'hidden' : '';
});

// Close mobile menu when clicking on links
document.querySelectorAll('.nav-links a').forEach(link => {
    link.addEventListener('click', () => {
        navLinks.classList.remove('active');
        mobileMenu.innerHTML = '☰';
        document.body.style.overflow = '';
    });
});

// Enhanced Dark Mode Toggle
const themeToggle = document.querySelector('.theme-toggle');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)');

function toggleDarkMode() {
    document.body.classList.toggle('dark');
    const isDark = document.body.classList.contains('dark');
    localStorage.setItem('darkMode', isDark);
    themeToggle.innerHTML = isDark ? '☀️' : '🌙';
    themeToggle.style.animation = 'pulse 0.5s ease';
    setTimeout(() => themeToggle.style.animation = '', 500);
}

themeToggle?.addEventListener('click', toggleDarkMode);

// Check for saved theme preference or prefer-color-scheme
if (localStorage.getItem('darkMode') === 'true' || 
    (localStorage.getItem('darkMode') === null && prefersDark.matches)) {
    document.body.classList.add('dark');
    themeToggle.innerHTML = '☀️';
} else {
    themeToggle.innerHTML = '🌙';
}

// Enhanced Navbar scroll effect
let lastScrollY = window.scrollY;
window.addEventListener('scroll', () => {
    const navbar = document.querySelector('.navbar');
    const currentScrollY = window.scrollY;
    
    if (currentScrollY > 100) {
        navbar.classList.add('scrolled');
        if (currentScrollY > lastScrollY) {
            navbar.style.transform = 'translateY(-100%)';
        } else {
            navbar.style.transform = 'translateY(0)';
        }
    } else {
        navbar.classList.remove('scrolled');
        navbar.style.transform = 'translateY(0)';
    }
    
    lastScrollY = currentScrollY;
});

// Active navigation link with smooth highlighting
function setActiveNavLink() {
    const currentPath = window.location.pathname;
    document.querySelectorAll('.nav-links a').forEach(link => {
        if (link.getAttribute('href') === currentPath) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });
}

// Enhanced Form handling with animations
function handleFormSubmit(formId, endpoint, successMessage) {
    const form = document.getElementById(formId);
    if (!form) return;

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const submitBtn = form.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        
        // Show loading state with animation
        submitBtn.innerHTML = '<span class="loading"></span> Submitting...';
        submitBtn.disabled = true;
        submitBtn.style.transform = 'scale(0.95)';

        const formData = new FormData(form);
        const data = Object.fromEntries(formData);

        try {
            const response = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(data)
            });

            const result = await response.json();

            if (response.ok) {
                showNotification(successMessage, 'success');
                form.reset();
                // Add success animation
                form.style.animation = 'fadeInUp 0.5s ease';
            } else {
                showNotification(result.error || 'Something went wrong!', 'error');
            }
        } catch (error) {
            showNotification('Network error. Please try again.', 'error');
        } finally {
            submitBtn.innerHTML = originalText;
            submitBtn.disabled = false;
            submitBtn.style.transform = 'scale(1)';
        }
    });
}

// Enhanced Notification system
function showNotification(message, type = 'info') {
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.innerHTML = `
        <span>${message}</span>
        <button onclick="this.parentElement.remove()">×</button>
    `;
    
    // Add notification styles if not exists
    if (!document.querySelector('#notification-styles')) {
        const styles = document.createElement('style');
        styles.id = 'notification-styles';
        styles.textContent = `
            .notification {
                position: fixed;
                top: 100px;
                right: 20px;
                background: white;
                color: #1f2937;
                padding: 1rem 1.5rem;
                border-radius: 12px;
                box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
                border-left: 4px solid #2563eb;
                z-index: 10000;
                display: flex;
                align-items: center;
                gap: 1rem;
                animation: slideInRight 0.3s ease, slideOutRight 0.3s ease 4.7s forwards;
                max-width: 400px;
            }
            .dark .notification {
                background: #1e293b;
                color: #f8fafc;
            }
            .notification-success { border-left-color: #10b981; }
            .notification-error { border-left-color: #ef4444; }
            .notification button {
                background: none;
                border: none;
                font-size: 1.2rem;
                cursor: pointer;
                color: #6b7280;
                transition: color 0.3s ease;
            }
            .notification button:hover {
                color: #374151;
            }
            .dark .notification button:hover {
                color: #cbd5e1;
            }
            @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
            }
            @keyframes slideOutRight {
                from { transform: translateX(0); opacity: 1; }
                to { transform: translateX(100%); opacity: 0; }
            }
        `;
        document.head.appendChild(styles);
    }
    
    document.body.appendChild(notification);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        if (notification.parentElement) {
            notification.remove();
        }
    }, 5000);
}

function escapeHTML(value) {
    const div = document.createElement('div');
    div.textContent = value ?? '';
    return div.innerHTML;
}

function resolveImageSrc(value, folder = 'events', fallback = 'placeholder-event.jpg') {
    const imageValue = (value || fallback || '').trim();
    if (!imageValue) return '';
    if (/^(https?:|data:)/i.test(imageValue) || imageValue.startsWith('/static/')) {
        return imageValue;
    }
    return `/static/images/${folder}/${imageValue}`;
}

// Enhanced Intersection Observer for animations
const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('fade-in');
            // Add staggered animation for cards
            if (entry.target.classList.contains('card') || 
                entry.target.classList.contains('event-card') || 
                entry.target.classList.contains('team-card')) {
                const delay = Array.from(entry.target.parentElement.children).indexOf(entry.target) * 0.1;
                entry.target.style.animationDelay = `${delay}s`;
            }
        }
    });
}, observerOptions);

// Initialize animations
function initAnimations() {
    document.querySelectorAll('.card, .stat-card, .team-card, .event-card, .course-card, .gallery-item, .faq-item').forEach(el => {
        observer.observe(el);
    });
}

// Enhanced Smooth scrolling for anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});

// Parallax effect for hero section
function initParallax() {
    const hero = document.querySelector('.hero');
    if (hero) {
        window.addEventListener('scroll', () => {
            const scrolled = window.pageYOffset;
            const rate = scrolled * -0.5;
            hero.style.transform = `translateY(${rate}px)`;
        });
    }
}

// Typing effect for hero text
function initTypingEffect() {
    const heroTitle = document.querySelector('.hero h1');
    if (heroTitle) {
        const text = heroTitle.textContent;
        heroTitle.textContent = '';
        let i = 0;
        
        function typeWriter() {
            if (i < text.length) {
                heroTitle.textContent += text.charAt(i);
                i++;
                setTimeout(typeWriter, 50);
            }
        }
        
        // Start typing after a delay
        setTimeout(typeWriter, 1000);
    }
}

// Counter animation for stats
function initCounterAnimation() {
    const statNumbers = document.querySelectorAll('.stat-number');
    
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const statNumber = entry.target;
                const target = parseInt(statNumber.textContent.replace('+', ''));
                let count = 0;
                const duration = 2000; // 2 seconds
                const increment = target / (duration / 16); // 60fps
                
                function updateCount() {
                    if (count < target) {
                        count += increment;
                        statNumber.textContent = Math.floor(count) + (statNumber.textContent.includes('+') ? '+' : '');
                        requestAnimationFrame(updateCount);
                    } else {
                        statNumber.textContent = target + (statNumber.textContent.includes('+') ? '+' : '');
                    }
                }
                
                updateCount();
                observer.unobserve(statNumber);
            }
        });
    }, { threshold: 0.5 });
    
    statNumbers.forEach(stat => observer.observe(stat));
}

// Image lazy loading with fade-in effect
function initLazyLoading() {
    const lazyImages = document.querySelectorAll('img[data-src]');
    
    const imageObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                img.src = img.dataset.src;
                img.classList.add('fade-in');
                img.removeAttribute('data-src');
                imageObserver.unobserve(img);
            }
        });
    });

    lazyImages.forEach(img => imageObserver.observe(img));
}

// Hover effects for interactive elements
function initHoverEffects() {
    // Add hover effects to cards
    document.querySelectorAll('.card, .event-card, .team-card').forEach(card => {
        card.addEventListener('mouseenter', function() {
            this.style.transform = 'translateY(-10px) scale(1.02)';
        });
        
        card.addEventListener('mouseleave', function() {
            this.style.transform = 'translateY(0) scale(1)';
        });
    });
}

// ============================================
// PAST EVENTS ARCHIVE FUNCTIONALITY
// ============================================

// Load past events preview on main events page
async function loadPastEventsPreview() {
    try {
        const response = await fetch('/api/events/past?limit=3');
        const result = await response.json();
        const events = result.events || [];
        const container = document.getElementById('past-events-preview');
        
        if (container && events.length > 0) {
            container.innerHTML = events.slice(0, 3).map(event => `
                <div class="event-card fade-in">
                    <img src="${escapeHTML(resolveImageSrc(event.image, 'events', 'placeholder-event.jpg'))}" alt="${escapeHTML(event.name)}" class="event-image" 
                         onerror="this.src='https://via.placeholder.com/400x200/2563eb/ffffff?text=Past+Event'">
                    <div class="event-content">
                        <div class="event-date">${new Date(event.date).toLocaleDateString()}</div>
                        <h3 class="event-title">${escapeHTML(event.name)}</h3>
                        <p class="event-description">${escapeHTML(event.description ? event.description.substring(0, 100) + '...' : 'A successful CML event with great participation.')}</p>
                        <a href="/events/archive" class="btn btn-sm">View Archive</a>
                    </div>
                </div>
            `).join('');
        } else if (container) {
            container.innerHTML = '<p class="no-events">No past events found.</p>';
        }
    } catch (error) {
        console.error('Error loading past events preview:', error);
        const container = document.getElementById('past-events-preview');
        if (container) {
            container.innerHTML = '<p class="no-events">Unable to load past events.</p>';
        }
    }
}

// Load upcoming events
async function loadEvents() {
    try {
        const response = await fetch('/api/events/upcoming');
        const events = await response.json();
        const container = document.getElementById('events-container') || document.getElementById('upcoming-events');
        
        if (container && events.length > 0) {
            container.innerHTML = events.map(event => `
                <div class="event-card fade-in">
                    <img src="${escapeHTML(resolveImageSrc(event.image, 'events', 'placeholder-event.jpg'))}" alt="${escapeHTML(event.name)}" class="event-image" onerror="this.src='https://via.placeholder.com/400x200/2563eb/ffffff?text=Event'">
                    <div class="event-content">
                        <div class="event-date">${new Date(event.date).toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
                        <h3 class="event-title">${escapeHTML(event.name)}</h3>
                        <p class="event-description">${escapeHTML(event.description)}</p>
                        <div class="event-info">
                            <span>📍 ${event.venue}</span>
                        </div>
                        <button class="btn" onclick="showNotification('Registration feature coming soon!', 'info')">Register Now</button>
                    </div>
                </div>
            `).join('');
        } else if (container) {
            container.innerHTML = '<p class="no-events">No upcoming events scheduled. Check back soon!</p>';
        }
    } catch (error) {
        console.error('Error loading events:', error);
        const container = document.getElementById('events-container') || document.getElementById('upcoming-events');
        if (container) {
            container.innerHTML = '<p class="no-events">Unable to load events. Please try again later.</p>';
        }
    }
}

// Load team from API
async function loadTeam() {
    try {
        const response = await fetch('/api/team');
        const team = await response.json();
        const container = document.getElementById('core-team');
        
        if (container && team.length > 0) {
            container.innerHTML = team.map(member => `
                <div class="team-card fade-in">
                    <img src="${escapeHTML(resolveImageSrc(member.image, 'team', 'placeholder-avatar.jpg'))}" alt="${escapeHTML(member.name)}" class="team-avatar" onerror="this.src='https://via.placeholder.com/120x120/2563eb/ffffff?text=${escapeHTML(member.name.charAt(0))}'">
                    <h3 class="team-name">${member.name}</h3>
                    <p class="team-role">${member.role}</p>
                    <p class="team-department">${member.department}, ${member.year}</p>
                    <p class="team-bio">${member.bio}</p>
                    ${member.email ? `<div class="team-contact"><a href="mailto:${member.email}" class="contact-link">📧 Email</a></div>` : ''}
                </div>
            `).join('');
        }
    } catch (error) {
        console.error('Error loading team:', error);
    }
}

// Archive filter functionality
function initArchiveFilters() {
    const yearFilter = document.getElementById('year-filter');
    const typeFilter = document.getElementById('type-filter');
    const applyFiltersBtn = document.getElementById('apply-filters');
    
    if (applyFiltersBtn) {
        applyFiltersBtn.addEventListener('click', () => {
            const year = yearFilter ? yearFilter.value : 'all';
            const type = typeFilter ? typeFilter.value : 'all';
            
            // Reload events with filters
            if (window.archiveManager) {
                window.archiveManager.filters.year = year;
                window.archiveManager.filters.type = type;
                window.archiveManager.loadEvents();
            }
        });
    }
}

// Event sharing functionality
function shareEvent(eventId) {
    const eventUrl = `${window.location.origin}/event/${eventId}`;
    
    if (navigator.share) {
        navigator.share({
            title: 'Check out this CML event!',
            text: 'An amazing event from CML GNDEC',
            url: eventUrl
        });
    } else {
        // Fallback: copy to clipboard
        navigator.clipboard.writeText(eventUrl).then(() => {
            showNotification('Event link copied to clipboard!', 'success');
        }).catch(err => {
            console.error('Failed to copy:', err);
            showNotification('Failed to copy link', 'error');
        });
    }
}

// View event details
function viewEventDetails(eventId) {
    // For now, show a notification
    showNotification(`Viewing event details for ID: ${eventId}`, 'info');
    // In future, implement: window.location.href = `/event/${eventId}`;
}

// Initialize archive if on archive page
function initArchive() {
    if (document.querySelector('.archive-hero')) {
        // Load archive-specific functionality
        initArchiveFilters();
        
        // Check if archive.js is loaded
        if (typeof ArchiveManager === 'function') {
            window.archiveManager = new ArchiveManager();
        }
    }
}

// Add some fun interactive elements
function addInteractiveElements() {
    // Add click effects to buttons
    document.querySelectorAll('.btn').forEach(btn => {
        btn.addEventListener('click', function(e) {
            // Create ripple effect
            const ripple = document.createElement('span');
            const rect = this.getBoundingClientRect();
            const size = Math.max(rect.width, rect.height);
            const x = e.clientX - rect.left - size / 2;
            const y = e.clientY - rect.top - size / 2;
            
            ripple.style.cssText = `
                position: absolute;
                border-radius: 50%;
                background: rgba(255, 255, 255, 0.6);
                transform: scale(0);
                animation: ripple 0.6s linear;
                width: ${size}px;
                height: ${size}px;
                left: ${x}px;
                top: ${y}px;
            `;
            
            this.appendChild(ripple);
            
            setTimeout(() => {
                ripple.remove();
            }, 600);
        });
    });
}

// Add ripple animation to CSS
if (!document.querySelector('#ripple-styles')) {
    const rippleStyles = document.createElement('style');
    rippleStyles.id = 'ripple-styles';
    rippleStyles.textContent = `
        @keyframes ripple {
            to {
                transform: scale(4);
                opacity: 0;
            }
        }
        .btn {
            position: relative;
            overflow: hidden;
        }
    `;
    document.head.appendChild(rippleStyles);
}

// ============================================
// MAIN INITIALIZATION
// ============================================

// Initialize everything when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    setActiveNavLink();
    initAnimations();
    initParallax();
    initTypingEffect();
    initCounterAnimation();
    initLazyLoading();
    initHoverEffects();
    addInteractiveElements();
    initArchive();
    
    // Initialize forms
    handleFormSubmit('join-form', '/api/join', 'Application submitted successfully! We will contact you soon.');
    handleFormSubmit('contact-form', '/api/contact', 'Message sent successfully! We will get back to you soon.');
    
    // Load data based on current page
    if (document.getElementById('events-container') || document.getElementById('upcoming-events')) {
        loadEvents();
    }
    
    if (document.getElementById('core-team')) {
        loadTeam();
    }
    
    if (document.getElementById('past-events-preview')) {
        loadPastEventsPreview();
    }
    
    // Initialize dashboard functionality if on admin page
    if (document.querySelector('[data-dashboard]')) {
        initDashboard();
    }
});

// Dashboard functionality
function initDashboard() {
    const dashboardBtn = document.querySelector('.dashboard-icon');
    if (dashboardBtn) {
        dashboardBtn.addEventListener('click', (e) => {
            e.preventDefault();
            window.location.href = '/admin';
        });
    }
}

// Export functions for use in other scripts
window.showNotification = showNotification;
window.loadEvents = loadEvents;
window.loadTeam = loadTeam;
window.loadPastEventsPreview = loadPastEventsPreview;
window.shareEvent = shareEvent;
window.viewEventDetails = viewEventDetails;

// Add CSS for archive-specific elements
document.addEventListener('DOMContentLoaded', () => {
    const archiveStyles = `
        .archive-hero {
            background: linear-gradient(135deg, rgba(15, 23, 42, 0.92), rgba(37, 99, 235, 0.88)), 
                        url('/static/images/events-bg.jpg') center/cover;
            min-height: 70vh;
        }
        
        .event-card.past {
            position: relative;
        }
        
        .event-card.past::before {
            content: 'Past Event';
            position: absolute;
            top: 10px;
            right: 10px;
            background: var(--gray-500);
            color: white;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: 600;
            z-index: 2;
        }
        
        .filter-bar {
            display: flex;
            gap: 1rem;
            justify-content: center;
            flex-wrap: wrap;
            padding: 1.5rem;
            background: var(--bg);
            border-radius: var(--radius-lg);
            border: 1px solid var(--border);
            margin-bottom: 2rem;
        }
        
        .filter-group {
            display: flex;
            flex-direction: column;
            gap: 0.5rem;
            min-width: 200px;
        }
        
        .event-type-badge {
            display: inline-block;
            padding: 0.25rem 0.75rem;
            border-radius: 20px;
            font-size: 0.75rem;
            font-weight: 600;
            margin-right: 0.5rem;
        }
        
        .event-type-workshop { background: var(--primary); color: white; }
        .event-type-seminar { background: var(--secondary); color: white; }
        .event-type-competition { background: var(--accent); color: white; }
        .event-type-conference { background: var(--success); color: white; }
        
        .archive-stats {
            display: flex;
            gap: 2rem;
            justify-content: center;
            margin-top: 2rem;
            flex-wrap: wrap;
        }
        
        .archive-stat {
            text-align: center;
            padding: 1rem;
            background: rgba(255, 255, 255, 0.1);
            border-radius: var(--radius-lg);
            min-width: 150px;
        }
        
        .archive-stat h3 {
            font-size: 2rem;
            margin-bottom: 0.5rem;
            color: white;
        }
        
        .archive-stat p {
            color: rgba(255, 255, 255, 0.8);
            margin: 0;
        }
    `;
    
    const styleEl = document.createElement('style');
    styleEl.textContent = archiveStyles;
    document.head.appendChild(styleEl);
});
