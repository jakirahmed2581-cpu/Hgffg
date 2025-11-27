const firebaseConfig = {
    apiKey: "AIzaSyBSQ1h7_d1pZ9BsiAtesp0L841JzgPR3A4",
    authDomain: "chat-app333.firebaseapp.com",
    databaseURL: "https://chat-app333-default-rtdb.firebaseio.com",
    projectId: "chat-app333",
    storageBucket: "chat-app333.firebasestorage.app",
    messagingSenderId: "935027890987",
    appId: "1:935027890987:web:c924f356b3539058b5036e",
    measurementId: "G-6XRQJXKZ7L"
};

// Firebase initialization
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// DOM Elements
const downloadGrid = document.getElementById('downloadGrid');
const iosModal = document.getElementById('iosModal');
const iosModalClose = document.getElementById('iosModalClose');
const iosModalTitle = document.getElementById('iosModalTitle');
const iosModalSubtitle = document.getElementById('iosModalSubtitle');
const iosModalTime = document.getElementById('iosModalTime');
const iosModalPassword = document.getElementById('iosModalPassword');
const iosPasswordSection = document.getElementById('iosPasswordSection');
const iosModalFooter = document.getElementById('iosModalFooter');
const websiteTitle = document.getElementById('websiteTitle');
const websiteTagline = document.getElementById('websiteTagline');
const profileImage = document.getElementById('profileImage');
const aboutText = document.getElementById('aboutText');
const supportBtn = document.getElementById('supportBtn');

// NEW Update Modal Elements
const updateModal = document.getElementById('updateModal');
const updateModalCloseBtn = document.getElementById('updateModalCloseBtn');

// Current selected download item
let currentDownloadItem = null;
let supportLink = 'https://example.com/'; // Default support link
let lastVisible = null;
let loading = false;
let hasMore = true;

// Function to close the Update Modal and set Local Storage flag
function closeUpdateModal() {
    updateModal.classList.remove('show');
    // Set a flag in Local Storage so it doesn't show again on reload
    localStorage.setItem('update_popup_shown', 'true'); 
    document.body.style.overflow = 'auto'; // Re-enable scrolling

    setTimeout(() => {
        updateModal.style.display = 'none';
    }, 300);
}

// Function to check and show the Update Modal
function checkAndUpdateModal() {
    const isShown = localStorage.getItem('update_popup_shown');
    
    // Check if it has NOT been shown before
    if (!isShown) {
        updateModal.style.display = 'flex';
        // Delay adding the 'show' class for the transition effect
        setTimeout(() => {
            updateModal.classList.add('show');
        }, 10);
        document.body.style.overflow = 'hidden'; // Prevent scrolling while modal is active
    }
}

// Format timestamp to relative time
function formatRelativeTime(timestamp) {
    if (!timestamp) return "Recently";
    
    let date;
    if (timestamp.toDate) {
        date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
        date = timestamp;
    } else {
        return "Recently";
    }
    
    const now = new Date();
    const diffInSeconds = Math.floor((now - date) / 1000);
    const diffInMinutes = Math.floor(diffInSeconds / 60);
    const diffInHours = Math.floor(diffInMinutes / 60);
    const diffInDays = Math.floor(diffInHours / 24);
    
    if (diffInSeconds < 60) {
        return "Just now";
    } else if (diffInMinutes < 60) {
        return `${diffInMinutes} minute${diffInMinutes > 1 ? 's' : ''} ago`;
    } else if (diffInHours < 24) {
        return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
    } else if (diffInDays < 7) {
        return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
    } else {
        return date.toLocaleDateString('en-US', { 
            year: 'numeric', 
            month: 'short', 
            day: 'numeric' 
        });
    }
}

// Format detailed timestamp
function formatDetailedTime(timestamp) {
    if (!timestamp) return "Unknown date";
    
    let date;
    if (timestamp.toDate) {
        date = timestamp.toDate();
    } else if (timestamp instanceof Date) {
        date = timestamp;
    } else {
        return "Unknown date";
    }
    
    return date.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

// Load website settings and support link
function loadWebsiteSettings() {
    db.collection('settings').doc('website').get()
        .then((doc) => {
            if (doc.exists) {
                const settings = doc.data();
                if (settings.title) websiteTitle.textContent = settings.title;
                if (settings.tagline) websiteTagline.textContent = settings.tagline;
                if (settings.profileImage) profileImage.src = settings.profileImage;
                if (settings.aboutText) aboutText.innerHTML = `<p>${settings.aboutText}</p>`;
            }
        })
        .catch((error) => {
            console.log('Error loading website settings:', error);
        });

    db.collection('settings').doc('social').get()
        .then((doc) => {
            if (doc.exists) {
                const supportSettings = doc.data();
                if (supportSettings.supportLink) {
                    supportLink = supportSettings.supportLink;
                }
            }
        })
        .catch((error) => {
            console.log('Error loading support settings:', error);
        });
}

// Load initial downloads
function loadInitialDownloads() {
    // Show skeleton loading
    downloadGrid.innerHTML = `
        <div class="skeleton-card">
            <div class="skeleton-line short"></div>
            <div class="skeleton-line medium"></div>
            <div class="skeleton-line" style="width: 40%"></div>
            <div class="skeleton-button"></div>
        </div>
        <div class="skeleton-card">
            <div class="skeleton-line short"></div>
            <div class="skeleton-line medium"></div>
            <div class="skeleton-line" style="width: 40%"></div>
            <div class="skeleton-button"></div>
        </div>
        <div class="skeleton-card">
            <div class="skeleton-line short"></div>
            <div class="skeleton-line medium"></div>
            <div class="skeleton-line" style="width: 40%"></div>
            <div class="skeleton-button"></div>
        </div>
    `;

    let query = db.collection('downloads').orderBy('createdAt', 'desc').limit(12);

    query.get()
        .then((querySnapshot) => {
            if (querySnapshot.empty) {
                downloadGrid.innerHTML = `
                    <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--gray-500);">
                        <i class="fas fa-box-open" style="font-size: 3rem; margin-bottom: 20px; color: var(--gray-300);"></i>
                        <h3 style="color: var(--gray-600); margin-bottom: 10px;">No downloads available</h3>
                        <p>Check back later for new content!</p>
                    </div>
                `;
                hasMore = false;
                return;
            }

            downloadGrid.innerHTML = '';
            
            querySnapshot.forEach((doc) => {
                const item = { id: doc.id, ...doc.data() };
                createDownloadCard(item);
            });

            // Update last visible document for pagination
            lastVisible = querySnapshot.docs[querySnapshot.docs.length-1];
            
            // If we have less than 12 items, no more to load
            if (querySnapshot.size < 12) {
                hasMore = false;
            }

            loading = false;
        })
        .catch((error) => {
            console.error('Error loading downloads:', error);
            downloadGrid.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--danger);">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 20px;"></i>
                    <h3 style="margin-bottom: 10px;">Error Loading Content</h3>
                    <p>Please check your connection and try again.</p>
                </div>
            `;
            loading = false;
        });
}

// Load more downloads for infinite scroll
function loadMoreDownloads() {
    if (loading || !hasMore) return;
    
    loading = true;
    
    // Show loading indicator
    const loadingIndicator = document.createElement('div');
    loadingIndicator.className = 'infinite-loading';
    loadingIndicator.id = 'infiniteLoadingIndicator'; 
    loadingIndicator.innerHTML = `
        <div class="loading-spinner"></div>
        <p>Loading more files...</p>
    `;
    downloadGrid.appendChild(loadingIndicator);

    let query = db.collection('downloads')
        .orderBy('createdAt', 'desc')
        .startAfter(lastVisible)
        .limit(12);

    query.get()
        .then((querySnapshot) => {
            // Remove loading indicator
            const indicator = document.getElementById('infiniteLoadingIndicator');
            if (indicator) {
                indicator.remove();
            }

            if (querySnapshot.empty) {
                hasMore = false;
                loading = false;
                return;
            }

            querySnapshot.forEach((doc) => {
                const item = { id: doc.id, ...doc.data() };
                createDownloadCard(item);
            });

            // Update last visible document
            lastVisible = querySnapshot.docs[querySnapshot.docs.length-1];
            
            // If we have less than 12 items, no more to load
            if (querySnapshot.size < 12) {
                hasMore = false;
            }

            loading = false;
        })
        .catch((error) => {
            console.error('Error loading more downloads:', error);
            // Remove loading indicator
            const indicator = document.getElementById('infiniteLoadingIndicator');
            if (indicator) {
                indicator.remove();
            }
            loading = false;
        });
}

// Create download card
function createDownloadCard(item) {
    const card = document.createElement('div');
    card.className = 'download-card';
    
    const relativeTime = item.createdAt ? formatRelativeTime(item.createdAt) : "Recently";
    
    // Clean button text without "Options"
    const buttonText = 'DOWNLOAD NOW';
    
    card.innerHTML = `
        <h3>${item.name}</h3>
        <div class="timestamp">
            <i class="far fa-clock"></i> Uploaded: ${relativeTime}
        </div>
        <button class="download-btn" data-id="${item.id}">
            <i class="fas fa-download"></i> ${buttonText}
        </button>
    `;
    downloadGrid.appendChild(card);

    // Add click event for download button
    const downloadButton = card.querySelector('.download-btn');
    downloadButton.addEventListener('click', function(e) {
        e.stopPropagation();
        showIOSDownloadModal(item);
    });

    // Add click event for card (file details)
    card.addEventListener('click', function(e) {
        if (!e.target.classList.contains('download-btn')) {
            showIOSDownloadModal(item);
        }
    });
}

// Show iOS style download modal
function showIOSDownloadModal(item) {
    currentDownloadItem = item;
    
    iosModalTitle.textContent = item.name;
    iosModalSubtitle.textContent = "Ready to download";
    
    // Set timestamp
    const relativeTime = item.createdAt ? formatRelativeTime(item.createdAt) : "Recently";
    const detailedTime = item.createdAt ? formatDetailedTime(item.createdAt) : "Unknown date";
    iosModalTime.textContent = `Uploaded: ${relativeTime}`;
    
    // Handle password
    if (item.password && item.password !== "NO") {
        iosModalPassword.textContent = item.password;
        iosPasswordSection.style.display = 'block';
    } else {
        iosPasswordSection.style.display = 'none';
    }
    
    // Clear previous buttons and add ALL buttons
    iosModalFooter.innerHTML = '';
    
    if (item.buttons && item.buttons.length > 0) {
        // Add all download buttons
        item.buttons.forEach((button, index) => {
            const downloadBtn = document.createElement('button');
            downloadBtn.className = 'ios-download-btn';
            if (index > 0) {
                downloadBtn.classList.add('alternative');
            }
            downloadBtn.style.marginBottom = index < item.buttons.length - 1 ? '10px' : '0';
            downloadBtn.innerHTML = `<i class="fas fa-download"></i> ${button.name}`;
            downloadBtn.onclick = function() {
                window.open(button.url, '_blank');
                closeIOSModal();
            };
            iosModalFooter.appendChild(downloadBtn);
        });
    } else {
        const noDownloadBtn = document.createElement('button');
        noDownloadBtn.className = 'ios-download-btn';
        noDownloadBtn.disabled = true;
        noDownloadBtn.innerHTML = '<i class="fas fa-exclamation-circle"></i> No Download Available';
        iosModalFooter.appendChild(noDownloadBtn);
    }
    
    // Handle video link
    if (item.videoUrl) {
        const videoBtn = document.createElement('a');
        videoBtn.href = item.videoUrl;
        videoBtn.className = 'video-link-btn';
        videoBtn.target = '_blank';
        videoBtn.innerHTML = '<i class="fas fa-video"></i> Watch Setup Guide';
        iosModalFooter.appendChild(videoBtn);
    }
    
    // Show modal
    iosModal.style.display = 'flex';
    setTimeout(() => {
        iosModal.classList.add('show');
    }, 10);
    document.body.style.overflow = 'hidden';
}

// Close iOS modal
function closeIOSModal() {
    iosModal.classList.remove('show');
    document.body.style.overflow = 'auto';
    
    // Reset after animation
    setTimeout(() => {
        iosModal.style.display = 'none';
        currentDownloadItem = null;
    }, 300);
}

// Infinite scroll handler
function handleInfiniteScroll() {
    const { scrollTop, scrollHeight, clientHeight } = document.documentElement;
    
    if (scrollTop + clientHeight >= scrollHeight - 100 && !loading && hasMore) {
        loadMoreDownloads();
    }
}

// Event listeners for iOS modal
iosModalClose.addEventListener('click', closeIOSModal);

iosModal.addEventListener('click', function(e) {
    if (e.target === iosModal) {
        closeIOSModal();
    }
});

// Event listener for the new update modal close button
updateModalCloseBtn.addEventListener('click', closeUpdateModal);

// Close modal with Escape key
document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && iosModal.classList.contains('show')) {
        closeIOSModal();
    }
    if (e.key === 'Escape' && updateModal.classList.contains('show')) {
        closeUpdateModal();
    }
});

// Support button functionality - Dynamic from Firebase
supportBtn.addEventListener('click', function() {
    window.open(supportLink, '_blank');
});

// Load everything when page loads
document.addEventListener('DOMContentLoaded', function() {
    loadInitialDownloads();
    loadWebsiteSettings();
    checkAndUpdateModal(); // <-- NEW: Check and show update pop-up
    
    // Add infinite scroll listener
    window.addEventListener('scroll', handleInfiniteScroll);
});

// Real-time updates for settings
db.collection('settings').doc('website')
    .onSnapshot((doc) => {
        loadWebsiteSettings();
    });

// Real-time update for support link
db.collection('settings').doc('social')
    .onSnapshot((doc) => {
        if (doc.exists) {
            const supportSettings = doc.data();
            if (supportSettings.supportLink) {
                supportLink = supportSettings.supportLink;
            }
        }
    });

// Real-time updates for downloads (for new uploads)
db.collection('downloads').orderBy('createdAt', 'desc').limit(1)
    .onSnapshot((snapshot) => {
        // If we have new documents and we're at the top, reload
        if (!snapshot.empty && window.pageYOffset < 100) {
            const newDoc = snapshot.docs[0];
            const newItem = { id: newDoc.id, ...newDoc.data() };
            
            // Check if this is actually a new item
            const existingIds = Array.from(downloadGrid.children)
                .map(child => child.querySelector('.download-btn')?.dataset.id)
                .filter(id => id);
            
            if (!existingIds.includes(newItem.id)) {
                loadInitialDownloads();
            }
        }
    });