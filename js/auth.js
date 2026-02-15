// Authentication Functions

// Check authentication state
auth.onAuthStateChanged((user) => {
    if (user) {
        // User is signed in
        console.log('User logged in:', user.email);
        updateUserInfo(user);
        
        // Check if user is admin
        checkIfAdmin(user.uid);
        
        // Update navbar based on current page
        const currentPage = window.location.pathname.split('/').pop();
        if (currentPage === 'login.html' || currentPage === 'signup.html') {
            window.location.href = 'dashboard.html';
        }
    } else {
        // User is signed out
        console.log('User logged out');
        
        // Redirect to login if on protected pages
        const protectedPages = ['dashboard.html', 'lost-found.html', 'complaints.html', 'volunteer.html', 'admin.html'];
        const currentPage = window.location.pathname.split('/').pop();
        
        if (protectedPages.includes(currentPage)) {
            window.location.href = 'login.html';
        }
    }
});

// Sign Up
const signupForm = document.getElementById('signupForm');
if (signupForm) {
    signupForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const name = document.getElementById('name').value;
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const role = document.getElementById('role').value;
        
        try {
            // Create user with email and password
            const userCredential = await auth.createUserWithEmailAndPassword(email, password);
            const user = userCredential.user;
            
            // Update profile
            await user.updateProfile({
                displayName: name
            });
            
            // Save user data to Firestore
            await usersCollection.doc(user.uid).set({
                name: name,
                email: email,
                role: role,
                createdAt: firebase.firestore.FieldValue.serverTimestamp(),
                uid: user.uid
            });
            
            // Show success message
            showAlert('success', 'Account created successfully! Redirecting...');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
            
        } catch (error) {
            console.error('Signup error:', error);
            showAlert('danger', error.message);
        }
    });
}

// Login
const loginForm = document.getElementById('loginForm');
if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const rememberMe = document.getElementById('rememberMe')?.checked || false;
        
        try {
            // Set persistence based on remember me
            const persistence = rememberMe 
                ? firebase.auth.Auth.Persistence.LOCAL 
                : firebase.auth.Auth.Persistence.SESSION;
            
            await auth.setPersistence(persistence);
            
            // Sign in
            await auth.signInWithEmailAndPassword(email, password);
            
            // Show success message
            showAlert('success', 'Login successful! Redirecting...');
            
            // Redirect to dashboard
            setTimeout(() => {
                window.location.href = 'dashboard.html';
            }, 2000);
            
        } catch (error) {
            console.error('Login error:', error);
            showAlert('danger', error.message);
        }
    });
}

// Logout
const logoutBtn = document.getElementById('logoutBtn');
if (logoutBtn) {
    logoutBtn.addEventListener('click', async (e) => {
        e.preventDefault();
        
        try {
            await auth.signOut();
            window.location.href = 'index.html';
        } catch (error) {
            console.error('Logout error:', error);
            showAlert('danger', error.message);
        }
    });
}

// Update user info in navbar
function updateUserInfo(user) {
    const userNameSpan = document.getElementById('userName');
    if (userNameSpan && user) {
        userNameSpan.textContent = user.displayName || user.email.split('@')[0];
    }
}

// Check if user is admin
async function checkIfAdmin(userId) {
    try {
        const userDoc = await usersCollection.doc(userId).get();
        if (userDoc.exists) {
            const userData = userDoc.data();
            const adminLink = document.getElementById('adminLink');
            
            if (adminLink) {
                if (userData.role === 'admin' || userData.role === 'staff') {
                    adminLink.style.display = 'block';
                } else {
                    adminLink.style.display = 'none';
                }
            }
        }
    } catch (error) {
        console.error('Error checking admin status:', error);
    }
}

// Show alert message
function showAlert(type, message) {
    const errorDiv = document.getElementById('errorMessage');
    if (errorDiv) {
        errorDiv.textContent = message;
        errorDiv.classList.remove('d-none', 'alert-success', 'alert-danger');
        errorDiv.classList.add(`alert-${type}`);
        
        setTimeout(() => {
            errorDiv.classList.add('d-none');
        }, 5000);
    } else {
        alert(message);
    }
}