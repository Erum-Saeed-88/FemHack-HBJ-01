// Dashboard Module

// Load user data and recent activities
auth.onAuthStateChanged((user) => {
    if (user) {
        loadRecentItems();
        loadRecentComplaints();
        loadNotifications();
        setupNotificationListener();
    }
});

// Load recent lost & found items
async function loadRecentItems() {
    const recentLostFound = document.getElementById('recentLostFound');
    if (!recentLostFound) return;
    
    try {
        const snapshot = await lostFoundCollection
            .where('userId', '==', auth.currentUser.uid)
            .orderBy('createdAt', 'desc')
            .limit(5)
            .get();
        
        recentLostFound.innerHTML = '';
        
        if (snapshot.empty) {
            recentLostFound.innerHTML = '<p class="text-muted text-center py-3">No items posted yet.</p>';
            return;
        }
        
        snapshot.forEach(doc => {
            const item = doc.data();
            
            const itemEl = document.createElement('a');
            itemEl.href = 'lost-found.html';
            itemEl.className = 'list-group-item list-group-item-action';
            itemEl.innerHTML = `
                <div class="d-flex w-100 justify-content-between">
                    <h6 class="mb-1">${item.title}</h6>
                    <small class="text-muted">${formatDate(item.createdAt)}</small>
                </div>
                <p class="mb-1">${item.description.substring(0, 50)}${item.description.length > 50 ? '...' : ''}</p>
                <small class="badge ${item.type === 'lost' ? 'bg-danger' : 'bg-success'}">${item.type}</small>
                <small class="badge bg-warning ms-2">${item.status}</small>
            `;
            
            recentLostFound.appendChild(itemEl);
        });
        
    } catch (error) {
        console.error('Error loading recent items:', error);
    }
}

// Load recent complaints
async function loadRecentComplaints() {
    const recentComplaints = document.getElementById('recentComplaints');
    if (!recentComplaints) return;
    
    try {
        const snapshot = await complaintsCollection
            .where('userId', '==', auth.currentUser.uid)
            .orderBy('createdAt', 'desc')
            .limit(5)
            .get();
        
        recentComplaints.innerHTML = '';
        
        if (snapshot.empty) {
            recentComplaints.innerHTML = '<p class="text-muted text-center py-3">No complaints submitted yet.</p>';
            return;
        }
        
        snapshot.forEach(doc => {
            const complaint = doc.data();
            
            const complaintEl = document.createElement('a');
            complaintEl.href = 'complaints.html';
            complaintEl.className = 'list-group-item list-group-item-action';
            complaintEl.innerHTML = `
                <div class="d-flex w-100 justify-content-between">
                    <h6 class="mb-1">${complaint.category}</h6>
                    <small class="text-muted">${formatDate(complaint.createdAt)}</small>
                </div>
                <p class="mb-1">${complaint.description.substring(0, 50)}${complaint.description.length > 50 ? '...' : ''}</p>
                <small class="badge bg-info">${complaint.priority}</small>
                <small class="badge ${getStatusClass(complaint.status)} ms-2">${complaint.status}</small>
            `;
            
            recentComplaints.appendChild(complaintEl);
        });
        
    } catch (error) {
        console.error('Error loading recent complaints:', error);
    }
}

// Load notifications
async function loadNotifications() {
    const notificationsList = document.getElementById('notificationsList');
    if (!notificationsList) return;
    
    try {
        const snapshot = await notificationsCollection
            .where('userId', '==', auth.currentUser.uid)
            .orderBy('createdAt', 'desc')
            .limit(10)
            .get();
        
        notificationsList.innerHTML = '';
        
        if (snapshot.empty) {
            notificationsList.innerHTML = '<p class="text-muted text-center py-3">No notifications yet.</p>';
            return;
        }
        
        snapshot.forEach(doc => {
            const notification = doc.data();
            const notificationId = doc.id;
            
            const notificationEl = document.createElement('div');
            notificationEl.className = `list-group-item list-group-item-action notification-item ${notification.read ? '' : 'unread'}`;
            notificationEl.innerHTML = `
                <div class="d-flex w-100 justify-content-between">
                    <h6 class="mb-1">${notification.title}</h6>
                    <small class="text-muted">${formatDate(notification.createdAt)}</small>
                </div>
                <p class="mb-1">${notification.message}</p>
                ${!notification.read ? `
                    <button class="btn btn-sm btn-outline-primary mt-2" onclick="markNotificationRead('${notificationId}')">
                        Mark as read
                    </button>
                ` : ''}
            `;
            
            notificationsList.appendChild(notificationEl);
        });
        
    } catch (error) {
        console.error('Error loading notifications:', error);
    }
}

// Mark notification as read
window.markNotificationRead = async function(notificationId) {
    try {
        await notificationsCollection.doc(notificationId).update({
            read: true
        });
        
        loadNotifications();
        
    } catch (error) {
        console.error('Error marking notification as read:', error);
    }
};

// Setup notification listener
function setupNotificationListener() {
    const user = auth.currentUser;
    if (!user) return;
    
    notificationsCollection
        .where('userId', '==', user.uid)
        .where('read', '==', false)
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'added') {
                    // Show browser notification
                    const notification = change.doc.data();
                    
                    if (Notification.permission === 'granted') {
                        new Notification('Saylani Mass IT Hub', {
                            body: notification.message,
                            icon: '/assets/saylani-logo.png'
                        });
                    } else if (Notification.permission !== 'denied') {
                        Notification.requestPermission();
                    }
                    
                    // Update notifications list
                    loadNotifications();
                    
                    // Show toast notification
                    showToast(notification.title, notification.message);
                }
            });
        });
}

// Show toast notification
function showToast(title, message) {
    // Create toast container if it doesn't exist
    let toastContainer = document.querySelector('.toast-container');
    if (!toastContainer) {
        toastContainer = document.createElement('div');
        toastContainer.className = 'toast-container position-fixed bottom-0 end-0 p-3';
        document.body.appendChild(toastContainer);
    }
    
    // Create toast
    const toastId = 'toast-' + Date.now();
    const toastHtml = `
        <div id="${toastId}" class="toast" role="alert" aria-live="assertive" aria-atomic="true">
            <div class="toast-header">
                <strong class="me-auto" style="color: #0057a8;">${title}</strong>
                <small>just now</small>
                <button type="button" class="btn-close" data-bs-dismiss="toast"></button>
            </div>
            <div class="toast-body">
                ${message}
            </div>
        </div>
    `;
    
    toastContainer.insertAdjacentHTML('beforeend', toastHtml);
    
    // Initialize and show toast
    const toastElement = document.getElementById(toastId);
    const toast = new bootstrap.Toast(toastElement, { autohide: true, delay: 5000 });
    toast.show();
    
    // Remove toast after it's hidden
    toastElement.addEventListener('hidden.bs.toast', () => {
        toastElement.remove();
    });
}

// Get status class
function getStatusClass(status) {
    switch(status) {
        case 'submitted': return 'bg-info';
        case 'in-progress': return 'bg-warning';
        case 'resolved': return 'bg-success';
        default: return 'bg-secondary';
    }
}

// Format date
function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    
    const date = timestamp.toDate();
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    
    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
    
    return date.toLocaleDateString();
}

// Request notification permission on page load
if (Notification.permission === 'default') {
    Notification.requestPermission();
}