const API_BASE_URL = 'http://localhost:5000/api';
let currentUser = null;
let token = null;

// DOM Elements
const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');
const feed = document.getElementById('feed');
const suggestions = document.getElementById('suggestions');

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    token = localStorage.getItem('token');
    if (token) {
        loadCurrentUser();
    }
});

// Auth Functions
async function register() {
    const username = document.getElementById('register-username').value;
    const email = document.getElementById('register-email').value;
    const password = document.getElementById('register-password').value;

    if (!username || !email || !password) {
        alert('Please fill all fields');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/auth/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, email, password })
        });

        const data = await response.json();
        
        if (response.ok) {
            token = data.token;
            localStorage.setItem('token', token);
            loadCurrentUser();
        } else {
            alert(data.error);
        }
    } catch (error) {
        alert('Registration failed');
    }
}

async function login() {
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;

    try {
        const response = await fetch(`${API_BASE_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, password })
        });

        const data = await response.json();
        
        if (response.ok) {
            token = data.token;
            localStorage.setItem('token', token);
            loadCurrentUser();
        } else {
            alert(data.error);
        }
    } catch (error) {
        alert('Login failed');
    }
}

async function loadCurrentUser() {
    try {
        const response = await fetch(`${API_BASE_URL}/users/profile`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            currentUser = await response.json();
            showApp();
            loadFeed();
            loadSuggestions();
        } else {
            logout();
        }
    } catch (error) {
        logout();
    }
}

function showApp() {
    authSection.classList.add('hidden');
    appSection.classList.remove('hidden');
    
    document.getElementById('current-username').textContent = currentUser.username;
    document.getElementById('user-followers').textContent = `Followers: ${currentUser.followers.length}`;
    document.getElementById('user-following').textContent = `Following: ${currentUser.following.length}`;
}

function logout() {
    token = null;
    currentUser = null;
    localStorage.removeItem('token');
    authSection.classList.remove('hidden');
    appSection.classList.add('hidden');
}

// Post Functions
async function createPost() {
    const imageUrl = document.getElementById('post-image-url').value;
    const caption = document.getElementById('post-caption').value;

    if (!imageUrl) {
        alert('Please enter an image URL');
        return;
    }

    try {
        const response = await fetch(`${API_BASE_URL}/posts`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ imageUrl, caption })
        });

        if (response.ok) {
            alert('Post created successfully!');
            document.getElementById('post-image-url').value = '';
            document.getElementById('post-caption').value = '';
            loadFeed();
        } else {
            const data = await response.json();
            alert(data.error);
        }
    } catch (error) {
        alert('Failed to create post');
    }
}

async function loadFeed() {
    try {
        const response = await fetch(`${API_BASE_URL}/posts/feed`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            const posts = await response.json();
            renderFeed(posts);
        }
    } catch (error) {
        console.error('Failed to load feed:', error);
    }
}

function renderFeed(posts) {
    feed.innerHTML = '';
    
    posts.forEach(post => {
        const postElement = document.createElement('div');
        postElement.className = 'post';
        postElement.innerHTML = `
            <div class="post-header">
                <h4>${post.user.username}</h4>
            </div>
            <img src="${post.imageUrl}" alt="Post" class="post-image" onerror="this.src='https://via.placeholder.com/600x400?text=Image+Not+Found'">
            <div class="post-actions">
                <button onclick="toggleLike('${post._id}', ${post.likes.includes(currentUser._id)})">
                    ${post.likes.includes(currentUser._id) ? 'Unlike' : 'Like'}
                </button>
                <span>${post.likes.length} likes</span>
            </div>
            <div class="post-caption">
                <strong>${post.user.username}</strong> ${post.caption}
            </div>
            <div class="post-comments">
                ${post.comments.map(comment => `
                    <div class="comment">
                        <div>
                            <span class="comment-user">${comment.user.username}</span>
                            <span>${comment.text}</span>
                        </div>
                    </div>
                `).join('')}
                <div class="add-comment">
                    <input type="text" id="comment-${post._id}" placeholder="Add a comment...">
                    <button onclick="addComment('${post._id}')">Post</button>
                </div>
            </div>
        `;
        feed.appendChild(postElement);
    });
}

async function toggleLike(postId, isLiked) {
    try {
        const endpoint = isLiked ? 'unlike' : 'like';
        const response = await fetch(`${API_BASE_URL}/posts/${postId}/${endpoint}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            loadFeed();
        }
    } catch (error) {
        console.error('Failed to toggle like:', error);
    }
}

async function addComment(postId) {
    const input = document.getElementById(`comment-${postId}`);
    const text = input.value.trim();

    if (!text) return;

    try {
        const response = await fetch(`${API_BASE_URL}/posts/${postId}/comment`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify({ text })
        });

        if (response.ok) {
            input.value = '';
            loadFeed();
        }
    } catch (error) {
        console.error('Failed to add comment:', error);
    }
}

// Follow/Unfollow Functions
async function loadSuggestions() {
    try {
        // In a real app, you would fetch actual suggestions
        // For demo, we'll show some mock users
        renderSuggestions([
            { _id: 'user1', username: 'john_doe' },
            { _id: 'user2', username: 'jane_smith' },
            { _id: 'user3', username: 'photographer' }
        ]);
    } catch (error) {
        console.error('Failed to load suggestions:', error);
    }
}

function renderSuggestions(users) {
    suggestions.innerHTML = '';
    
    users.forEach(user => {
        const isFollowing = currentUser.following.some(f => f._id === user._id);
        
        const suggestionElement = document.createElement('div');
        suggestionElement.className = 'suggestion-item';
        suggestionElement.innerHTML = `
            <span>${user.username}</span>
            <button class="${isFollowing ? 'unfollow' : ''}" 
                    onclick="toggleFollow('${user._id}', ${isFollowing})">
                ${isFollowing ? 'Unfollow' : 'Follow'}
            </button>
        `;
        suggestions.appendChild(suggestionElement);
    });
}

async function toggleFollow(userId, isFollowing) {
    try {
        const endpoint = isFollowing ? 'unfollow' : 'follow';
        const response = await fetch(`${API_BASE_URL}/users/${endpoint}/${userId}`, {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });

        if (response.ok) {
            loadCurrentUser();
            loadSuggestions();
        }
    } catch (error) {
        console.error('Failed to toggle follow:', error);
    }
}