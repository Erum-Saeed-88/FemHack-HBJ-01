// Volunteer Module

// Check authentication
auth.onAuthStateChanged((user) => {
    if (user) {
        // Pre-fill form with user data
        const nameField = document.getElementById('volunteerName');
        const emailField = document.getElementById('volunteerEmail');
        
        if (nameField) nameField.value = user.displayName || '';
        if (emailField) emailField.value = user.email || '';
    }
});

// Submit volunteer registration
const volunteerForm = document.getElementById('volunteerForm');
if (volunteerForm) {
    volunteerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const user = auth.currentUser;
        if (!user) {
            alert('Please login to register as a volunteer');
            return;
        }
        
        // Get selected events
        const eventSelect = document.getElementById('volunteerEvents');
        const selectedEvents = Array.from(eventSelect.selectedOptions).map(opt => opt.value);
        
        // Get availability
        const availability = [];
        if (document.getElementById('weekdayMorning')?.checked) availability.push('Weekday Mornings');
        if (document.getElementById('weekdayAfternoon')?.checked) availability.push('Weekday Afternoons');
        if (document.getElementById('weekdayEvening')?.checked) availability.push('Weekday Evenings');
        if (document.getElementById('weekend')?.checked) availability.push('Weekends');
        
        const volunteerData = {
            name: document.getElementById('volunteerName').value,
            email: document.getElementById('volunteerEmail').value,
            phone: document.getElementById('volunteerPhone').value,
            dob: document.getElementById('volunteerDob').value,
            events: selectedEvents,
            availability: availability,
            skills: document.getElementById('volunteerSkills').value,
            motivation: document.getElementById('volunteerWhy').value,
            userId: user.uid,
            status: 'pending',
            createdAt: firebase.firestore.FieldValue.serverTimestamp()
        };
        
        try {
            await volunteersCollection.add(volunteerData);
            
            // Create notification
            await createNotification(
                user.uid,
                'Volunteer Registration Submitted',
                'Your volunteer registration has been submitted successfully. We will contact you soon.',
                'volunteer'
            );
            
            // Show success message
            alert('Thank you for registering as a volunteer! We will contact you soon.');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
            
        } catch (error) {
            console.error('Error registering volunteer:', error);
            alert('Error registering. Please try again.');
        }
    });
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