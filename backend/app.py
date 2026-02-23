import os
from flask import Flask, send_from_directory, request, session
from flask_socketio import SocketIO, emit, join_room, leave_room
from datetime import datetime

# Initialize Flask and SocketIO
app = Flask(__name__, static_folder='../frontend', static_url_path='')
app.config['SECRET_KEY'] = os.environ.get('SECRET_KEY', 'dev-secret-key')
socketio = SocketIO(app, cors_allowed_origins="*", logger=True, engineio_logger=True)

# In-memory storage for online users (username -> sid)
online_users = {}

# Serve frontend
@app.route('/')
def index():
    return send_from_directory(app.static_folder, 'index.html')

# SocketIO events
@socketio.on('connect')
def handle_connect():
    print(f"Client connected: {request.sid}")

@socketio.on('disconnect')
def handle_disconnect():
    # Remove user from online list
    username = None
    for name, sid in online_users.items():
        if sid == request.sid:
            username = name
            break
    if username:
        del online_users[username]
        # Notify everyone
        emit('user_left', {'username': username}, broadcast=True)
        emit('update_users', list(online_users.keys()), broadcast=True)
    print(f"Client disconnected: {request.sid}")

@socketio.on('join')
def handle_join(data):
    username = data['username']
    online_users[username] = request.sid
    join_room('main')  # All users in main room
    # Send welcome to the new user
    emit('welcome', {'username': username, 'users': list(online_users.keys())})
    # Notify others
    emit('user_joined', {'username': username}, broadcast=True, include_self=False)
    emit('update_users', list(online_users.keys()), broadcast=True)

@socketio.on('message')
def handle_message(data):
    # data = {'text': '...', 'sender': '...'}
    data['timestamp'] = datetime.now().strftime('%H:%M')
    # Broadcast to everyone in main room (including sender)
    emit('message', data, room='main')

@socketio.on('typing')
def handle_typing(data):
    # data = {'username': '...', 'typing': True/False}
    emit('typing', data, room='main', include_self=False)

if __name__ == '__main__':
    socketio.run(app, host='0.0.0.0', port=int(os.environ.get('PORT', 5000)), debug=True)