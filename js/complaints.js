// Complaints Module

// Check authentication
auth.onAuthStateChanged((user) => {
    if (user) {
        loadComplaints();
        setupRealtimeListener();
    }
});

// Submit new complaint
const complaintForm = document.getElementById('complaintForm');
if (complaintForm) {
    complaintForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const user = auth.currentUser;
        if (!user) {
            alert('Please login to submit a complaint');
            return;
        }
        
        const complaintData = {
            category: document.getElementById('complaintCategory').value,
            priority: document.getElementById('complaintPriority').value,
            location: document.getElementById('complaintLocation').value,
            description: document.getElementById('complaintDescription').value,
            status: 'submitted',
            userId: user.uid,
            userName: user.displayName || user.email,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        try {
            await complaintsCollection.add(complaintData);
            
            // Create notification
            await createNotification(
                user.uid,
                'Complaint Submitted',
                `Your ${complaintData.category} complaint has been submitted successfully.`,
                'complaint'
            );
            
            // Reset form
            complaintForm.reset();
            
            // Show success message
            alert('Complaint submitted successfully!');
            
        } catch (error) {
            console.error('Error submitting complaint:', error);
            alert('Error submitting complaint. Please try again.');
        }
    });
}

// Load complaints
async function loadComplaints() {
    const complaintsTableBody = document.getElementById('complaintsTableBody');
    if (!complaintsTableBody) return;
    
    try {
        const snapshot = await complaintsCollection
            .orderBy('createdAt', 'desc')
            .get();
        
        complaintsTableBody.innerHTML = '';
        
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
                <td><span class="badge ${getStatusClass(complaint.status)}">${complaint.status}</span></td>
                <td>${formatDate(complaint.createdAt)}</td>
                <td>
                    ${complaint.userId === auth.currentUser?.uid ? `
                        <button class="btn btn-sm btn-primary" onclick="updateComplaintStatus('${complaintId}')">
                            <i class="fas fa-edit"></i>
                        </button>
                    ` : ''}
                </td>
            `;
            
            complaintsTableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading complaints:', error);
    }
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

// Get status class
function getStatusClass(status) {
    switch(status) {
        case 'submitted': return 'bg-info';
        case 'in-progress': return 'bg-warning';
        case 'resolved': return 'bg-success';
        default: return 'bg-secondary';
    }
}

// Update complaint status
window.updateComplaintStatus = async function(complaintId) {
    const newStatus = prompt('Enter new status (submitted/in-progress/resolved):');
    if (!newStatus) return;
    
    try {
        await complaintsCollection.doc(complaintId).update({
            status: newStatus
        });
        
        alert('Status updated successfully!');
        
    } catch (error) {
        console.error('Error updating status:', error);
        alert('Error updating status. Please try again.');
    }
};

// Setup real-time listener for notifications
function setupRealtimeListener() {
    const user = auth.currentUser;
    if (!user) return;
    
    complaintsCollection
        .where('userId', '==', user.uid)
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'modified') {
                    const complaint = change.doc.data();
                    
                    // Create notification for status change
                    createNotification(
                        user.uid,
                        'Complaint Status Updated',
                        `Your ${complaint.category} complaint status has been updated to ${complaint.status}`,
                        'complaint'
                    );
                }
            });
        });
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