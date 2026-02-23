const socket = io(window.location.origin);  // auto-connects to same host

let currentUsername = '';
let typingTimer;
const TYPING_TIMEOUT = 1000; // ms

// DOM elements
const modal = document.getElementById('username-modal');
const chatContainer = document.getElementById('chat-container');
const usernameInput = document.getElementById('username-input');
const joinBtn = document.getElementById('join-btn');
const messagesDiv = document.getElementById('messages');
const messageInput = document.getElementById('message-input');
const sendBtn = document.getElementById('send-btn');
const usersList = document.getElementById('users-list');
const typingIndicator = document.getElementById('typing-indicator');

// Join chat
joinBtn.addEventListener('click', () => {
    const username = usernameInput.value.trim();
    if (username) {
        currentUsername = username;
        modal.style.display = 'none';
        chatContainer.style.display = 'flex';
        socket.emit('join', { username });
    }
});

usernameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') joinBtn.click();
});

// Send message
function sendMessage() {
    const text = messageInput.value.trim();
    if (text) {
        const message = {
            text: text,
            sender: currentUsername
        };
        socket.emit('message', message);
        messageInput.value = '';
    }
}

sendBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
    // Typing indicator
    socket.emit('typing', { username: currentUsername, typing: true });
    clearTimeout(typingTimer);
    typingTimer = setTimeout(() => {
        socket.emit('typing', { username: currentUsername, typing: false });
    }, TYPING_TIMEOUT);
});

// Socket event handlers
socket.on('welcome', (data) => {
    console.log('Welcome', data);
    updateUsersList(data.users);
});

socket.on('user_joined', (data) => {
    appendSystemMessage(`${data.username} joined the chat`);
});

socket.on('user_left', (data) => {
    appendSystemMessage(`${data.username} left the chat`);
});

socket.on('update_users', (users) => {
    updateUsersList(users);
});

socket.on('message', (data) => {
    appendMessage(data, data.sender === currentUsername);
});

socket.on('typing', (data) => {
    if (data.typing) {
        typingIndicator.textContent = `${data.username} is typing...`;
    } else {
        typingIndicator.textContent = '';
    }
});

// Helper functions
function appendMessage(data, isOwn) {
    const msgDiv = document.createElement('div');
    msgDiv.classList.add('message');
    if (isOwn) msgDiv.classList.add('own');
    
    const bubble = document.createElement('div');
    bubble.classList.add('bubble');
    bubble.textContent = data.text;
    
    const meta = document.createElement('div');
    meta.classList.add('meta');
    meta.innerHTML = `<span class="sender">${data.sender}</span> <span class="time">${data.timestamp}</span>`;
    
    msgDiv.appendChild(bubble);
    msgDiv.appendChild(meta);
    messagesDiv.appendChild(msgDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function appendSystemMessage(text) {
    const sysDiv = document.createElement('div');
    sysDiv.style.textAlign = 'center';
    sysDiv.style.margin = '10px 0';
    sysDiv.style.fontSize = '0.85rem';
    sysDiv.style.color = '#999';
    sysDiv.textContent = text;
    messagesDiv.appendChild(sysDiv);
    messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

function updateUsersList(users) {
    usersList.innerHTML = '';
    users.forEach(user => {
        const li = document.createElement('li');
        li.textContent = user;
        usersList.appendChild(li);
    });
}