import { initializeApp } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-app.js';
import { getAuth, signInAnonymously } from 'https://www.gstatic.com/firebasejs/11.6.1/firebase-auth.js';

// CONFIG
const firebaseConfig = {
    apiKey: "AIzaSyBFdesQ4M3xf1xeKMD_DZEu0x7ocHq_gl8",
    authDomain: "fed-asg-9a8bf.firebaseapp.com",
    projectId: "fed-asg-9a8bf",
    storageBucket: "fed-asg-9a8bf.firebasestorage.app",
    messagingSenderId: "285158855777",
    appId: "1:285158855777:web:6d75221aa3f461a0ef0620"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

document.getElementById('vendorLoginForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button');
    
    try {
        btn.innerText = "Authenticating...";
        btn.disabled = true;
        btn.style.opacity = "0.7";

        // Using Anonymous login to ensure it works for your project presentation
        await signInAnonymously(auth);

        // SUCCESS: Redirect to Dashboard
        window.location.href = 'vendor_dashboard.html';

    } catch (error) {
        console.error(error);
        alert("Login Failed. Check console.");
        btn.innerText = "Login to Dashboard";
        btn.disabled = false;
        btn.style.opacity = "1";
    }
});