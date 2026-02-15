// Admin Module

// Check if user is admin
auth.onAuthStateChanged(async (user) => {
    if (user) {
        const isAdmin = await checkAdminStatus(user.uid);
        if (!isAdmin) {
            window.location.href = 'dashboard.html';
        } else {
            // Load all sections
            loadDashboardStats();
            loadAllItems();
            loadAllComplaints();
            loadAllVolunteers();
            loadAllUsers();
            
            // Setup real-time listeners
            setupAdminListeners();
        }
    }
});

// Check admin status
async function checkAdminStatus(userId) {
    try {
        const userDoc = await usersCollection.doc(userId).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            return userData.role === 'admin' || userData.role === 'staff';
        }
        return false;
    } catch (error) {
        console.error('Error checking admin status:', error);
        return false;
    }
}

// Section switching
document.querySelectorAll('[data-section]').forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Update active state
        document.querySelectorAll('[data-section]').forEach(l => l.classList.remove('active'));
        link.classList.add('active');
        
        // Show selected section
        const section = link.dataset.section;
        document.querySelectorAll('.admin-section').forEach(s => s.style.display = 'none');
        
        switch(section) {
            case 'dashboard':
                document.getElementById('dashboardSection').style.display = 'block';
                break;
            case 'lost-found':
                document.getElementById('lostFoundSection').style.display = 'block';
                break;
            case 'complaints':
                document.getElementById('complaintsSection').style.display = 'block';
                break;
            case 'volunteers':
                document.getElementById('volunteersSection').style.display = 'block';
                break;
            case 'users':
                document.getElementById('usersSection').style.display = 'block';
                break;
        }
    });
});

// Load dashboard statistics
async function loadDashboardStats() {
    try {
        // Get total users
        const usersSnapshot = await usersCollection.get();
        document.getElementById('totalUsers').textContent = usersSnapshot.size;
        
        // Get total lost & found items
        const itemsSnapshot = await lostFoundCollection.get();
        document.getElementById('totalItems').textContent = itemsSnapshot.size;
        
        // Get total complaints
        const complaintsSnapshot = await complaintsCollection.get();
        document.getElementById('totalComplaints').textContent = complaintsSnapshot.size;
        
        // Get total volunteers
        const volunteersSnapshot = await volunteersCollection.get();
        document.getElementById('totalVolunteers').textContent = volunteersSnapshot.size;
        
    } catch (error) {
        console.error('Error loading dashboard stats:', error);
    }
}

// Load all lost & found items
async function loadAllItems() {
    const itemsTable = document.getElementById('adminItemsTable');
    if (!itemsTable) return;
    
    try {
        const snapshot = await lostFoundCollection
            .orderBy('createdAt', 'desc')
            .get();
        
        itemsTable.innerHTML = '';
        
        snapshot.forEach(doc => {
            const item = doc.data();
            const itemId = doc.id;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="badge ${item.type === 'lost' ? 'bg-danger' : 'bg-success'}">${item.type}</span></td>
                <td>${item.title}</td>
                <td>${item.description}</td>
                <td>${item.location}</td>
                <td>
                    <select class="form-select form-select-sm" onchange="updateItemStatus('${itemId}', this.value)">
                        <option value="pending" ${item.status === 'pending' ? 'selected' : ''}>Pending</option>
                        <option value="found" ${item.status === 'found' ? 'selected' : ''}>Found</option>
                    </select>
                </td>
                <td>${item.userName}</td>
                <td>${formatDate(item.createdAt)}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteItem('${itemId}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            itemsTable.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading items:', error);
    }
}

// Load all complaints
async function loadAllComplaints() {
    const complaintsTable = document.getElementById('adminComplaintsTable');
    if (!complaintsTable) return;
    
    try {
        const snapshot = await complaintsCollection
            .orderBy('createdAt', 'desc')
            .get();
        
        complaintsTable.innerHTML = '';
        
        snapshot.forEach(doc => {
            const complaint = doc.data();
            const complaintId = doc.id;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="badge bg-info">${complaint.category}</span></td>
                <td>${complaint.description}</td>
                <td>${complaint.location}</td>
                <td>
                    <span class="badge ${getPriorityClass(complaint.priority)}">
                        ${complaint.priority}
                    </span>
                </td>
                <td>
                    <select class="form-select form-select-sm" onchange="updateComplaintStatus('${complaintId}', this.value)">
                        <option value="submitted" ${complaint.status === 'submitted' ? 'selected' : ''}>Submitted</option>
                        <option value="in-progress" ${complaint.status === 'in-progress' ? 'selected' : ''}>In Progress</option>
                        <option value="resolved" ${complaint.status === 'resolved' ? 'selected' : ''}>Resolved</option>
                    </select>
                </td>
                <td>${complaint.userName}</td>
                <td>${formatDate(complaint.createdAt)}</td>
                <td>
                    <button class="btn btn-sm btn-danger" onclick="deleteComplaint('${complaintId}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            `;
            
            complaintsTable.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading complaints:', error);
    }
}

// Load all volunteers
async function loadAllVolunteers() {
    const volunteersTable = document.getElementById('adminVolunteersTable');
    if (!volunteersTable) return;
    
    try {
        const snapshot = await volunteersCollection
            .orderBy('createdAt', 'desc')
            .get();
        
        volunteersTable.innerHTML = '';
        
        snapshot.forEach(doc => {
            const volunteer = doc.data();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${volunteer.name}</td>
                <td>${volunteer.email}</td>
                <td>${volunteer.phone}</td>
                <td>${volunteer.events ? volunteer.events.join(', ') : 'N/A'}</td>
                <td>${volunteer.availability ? volunteer.availability.join(', ') : 'N/A'}</td>
                <td>${formatDate(volunteer.createdAt)}</td>
            `;
            
            volunteersTable.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading volunteers:', error);
    }
}

// Load all users
async function loadAllUsers() {
    const usersTable = document.getElementById('adminUsersTable');
    if (!usersTable) return;
    
    try {
        const snapshot = await usersCollection
            .orderBy('createdAt', 'desc')
            .get();
        
        usersTable.innerHTML = '';
        
        snapshot.forEach(doc => {
            const user = doc.data();
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${user.name}</td>
                <td>${user.email}</td>
                <td><span class="badge bg-info">${user.role}</span></td>
                <td>${formatDate(user.createdAt)}</td>
            `;
            
            usersTable.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

// Update item status
window.updateItemStatus = async function(itemId, status) {
    try {
        await lostFoundCollection.doc(itemId).update({ status });
        
        // Create notification for user
        const itemDoc = await lostFoundCollection.doc(itemId).get();
        const item = itemDoc.data();
        
        await createNotification(
            item.userId,
            'Item Status Updated',
            `Your item "${item.title}" status has been updated to ${status}`,
            'lost-found'
        );
        
        alert('Status updated successfully!');
        
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Error updating status. Please try again.');
    }
};

// Update complaint status
window.updateComplaintStatus = async function(complaintId, status) {
    try {
        await complaintsCollection.doc(complaintId).update({ status });
        
        // Create notification for user
        const complaintDoc = await complaintsCollection.doc(complaintId).get();
        const complaint = complaintDoc.data();
        
        await createNotification(
            complaint.userId,
            'Complaint Status Updated',
            `Your ${complaint.category} complaint status has been updated to ${status}`,
            'complaint'
        );
        
        alert('Status updated successfully!');
        
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Error updating status. Please try again.');
    }
};

// Delete item
window.deleteItem = async function(itemId) {
    if (!confirm('Are you sure you want to delete this item?')) return;
    
    try {
        await lostFoundCollection.doc(itemId).delete();
        alert('Item deleted successfully!');
        loadAllItems();
        
    } catch (error) {
        console.error('Error deleting item:', error);
        alert('Error deleting item. Please try again.');
    }
};

// Delete complaint
window.deleteComplaint = async function(complaintId) {
    if (!confirm('Are you sure you want to delete this complaint?')) return;
    
    try {
        await complaintsCollection.doc(complaintId).delete();
        alert('Complaint deleted successfully!');
        loadAllComplaints();
        
    } catch (error) {
        console.error('Error deleting complaint:', error);
        alert('Error deleting complaint. Please try again.');
    }
};

// Setup admin real-time listeners
function setupAdminListeners() {
    // Listen for new items
    lostFoundCollection.onSnapshot(() => {
        loadDashboardStats();
        loadAllItems();
    });
    
    // Listen for new complaints
    complaintsCollection.onSnapshot(() => {
        loadDashboardStats();
        loadAllComplaints();
    });
    
    // Listen for new volunteers
    volunteersCollection.onSnapshot(() => {
        loadDashboardStats();
        loadAllVolunteers();
    });
    
    // Listen for new users
    usersCollection.onSnapshot(() => {
        loadDashboardStats();
        loadAllUsers();
    });
}

// Get priority class
function getPriorityClass(priority) {
    switch(priority) {
        case 'low': return 'bg-success';
        case 'medium': return 'bg-info';
        case 'high': return 'bg-warning';
        case 'urgent': return 'bg-danger';
        default: return 'bg-secondary';
    }
}

// Format date
function formatDate(timestamp) {
    if (!timestamp) return 'N/A';
    
    const date = timestamp.toDate();
    return date.toLocaleDateString() + ' ' + date.toLocaleTimeString();
}

// Create notification
async function createNotification(userId, title, message, type) {
    try {
        await notificationsCollection.add({
            userId: userId,
            title: title,
            message: message,
            type: type,
            read: false,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
    } catch (error) {
        console.error('Error creating notification:', error);
    }
}