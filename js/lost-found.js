// Lost & Found Module

// Check authentication
auth.onAuthStateChanged((user) => {
    if (user) {
        loadItems();
        setupRealtimeListener();
    }
});

// Submit new item
const lostFoundForm = document.getElementById('lostFoundForm');
if (lostFoundForm) {
    lostFoundForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const user = auth.currentUser;
        if (!user) {
            alert('Please login to post an item');
            return;
        }
        
        const itemData = {
            type: document.getElementById('itemType').value,
            title: document.getElementById('itemTitle').value,
            description: document.getElementById('itemDescription').value,
            location: document.getElementById('itemLocation').value,
            contact: document.getElementById('itemContact').value,
            status: 'pending',
            userId: user.uid,
            userName: user.displayName || user.email,
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        try {
            await lostFoundCollection.add(itemData);
            
            // Create notification
            await createNotification(
                user.uid,
                'Item Posted',
                `Your ${itemData.type} item "${itemData.title}" has been posted successfully.`,
                'lost-found'
            );
            
            // Reset form
            lostFoundForm.reset();
            
            // Show success message
            alert('Item posted successfully!');
            
        } catch (error) {
            console.error('Error posting item:', error);
            alert('Error posting item. Please try again.');
        }
    });
}

// Load items
async function loadItems() {
    const itemsTableBody = document.getElementById('itemsTableBody');
    if (!itemsTableBody) return;
    
    try {
        const snapshot = await lostFoundCollection
            .orderBy('createdAt', 'desc')
            .get();
        
        itemsTableBody.innerHTML = '';
        
        snapshot.forEach(doc => {
            const item = doc.data();
            const itemId = doc.id;
            
            const row = document.createElement('tr');
            row.innerHTML = `
                <td><span class="badge ${item.type === 'lost' ? 'bg-danger' : 'bg-success'}">${item.type}</span></td>
                <td>${item.title}</td>
                <td>${item.description}</td>
                <td>${item.location}</td>
                <td><span class="badge bg-warning">${item.status}</span></td>
                <td>${item.userName}</td>
                <td>${formatDate(item.createdAt)}</td>
                <td>
                    ${item.userId === auth.currentUser?.uid ? `
                        <button class="btn btn-sm btn-primary" onclick="updateItemStatus('${itemId}')">
                            <i class="fas fa-edit"></i>
                        </button>
                    ` : ''}
                </td>
            `;
            
            itemsTableBody.appendChild(row);
        });
        
    } catch (error) {
        console.error('Error loading items:', error);
    }
}

// Update item status
window.updateItemStatus = async function(itemId) {
    const newStatus = prompt('Enter new status (pending/found):');
    if (!newStatus) return;
    
    try {
        await lostFoundCollection.doc(itemId).update({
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
    
    lostFoundCollection
        .where('userId', '==', user.uid)
        .onSnapshot((snapshot) => {
            snapshot.docChanges().forEach((change) => {
                if (change.type === 'modified') {
                    const item = change.doc.data();
                    
                    // Create notification for status change
                    createNotification(
                        user.uid,
                        'Item Status Updated',
                        `Your item "${item.title}" status has been updated to ${item.status}`,
                        'lost-found'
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