const API_URL = 'http://localhost:8080/api/todos';

// State
let todos = [];
let currentFilter = 'all';

// DOM Elements
const form = document.getElementById('todo-form');
const input = document.getElementById('todo-input');
const todoList = document.getElementById('todo-list');
const itemsLeft = document.getElementById('items-left');
const filterBtns = document.querySelectorAll('.filter-btn');

// Initialize
document.addEventListener('DOMContentLoaded', fetchTodos);

// Filters
filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        filterBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        renderTodos();
    });
});

// Form Submit
form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = input.value.trim();
    if (!title) return;

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, completed: false })
        });
        
        if (response.ok) {
            const newTodo = await response.json();
            todos.push(newTodo);
            input.value = '';
            renderTodos();
        }
    } catch (error) {
        console.error('Error adding todo:', error);
    }
});

// API Calls
async function fetchTodos() {
    try {
        todoList.innerHTML = '<div class="empty-state"><ion-icon name="sync-outline" class="spin"></ion-icon><p>Loading...</p></div>';
        const response = await fetch(API_URL);
        if (response.ok) {
            todos = await response.json();
            renderTodos();
        } else {
             throw new Error('Network response was not ok');
        }
    } catch (error) {
        console.error('Error fetching todos:', error);
        todoList.innerHTML = '<div class="empty-state"><ion-icon name="alert-circle-outline"></ion-icon><p>Failed to connect to backend.<br>Make sure the Spring Boot server is running.</p></div>';
    }
}

async function toggleTodo(id, completed, title) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ title, completed })
        });
        
        if (response.ok) {
            const updatedTodo = await response.json();
            todos = todos.map(t => t.id === id ? updatedTodo : t);
            renderTodos();
        }
    } catch (error) {
        console.error('Error toggling todo:', error);
    }
}

async function deleteTodo(id) {
    try {
        const response = await fetch(`${API_URL}/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            // Find the list item to animate it out
            const li = document.querySelector(`li[data-id="${id}"]`);
            if (li) {
                li.style.animation = 'slideOut 0.3s ease forwards';
                setTimeout(() => {
                    todos = todos.filter(t => t.id !== id);
                    renderTodos();
                }, 300);
            } else {
                todos = todos.filter(t => t.id !== id);
                renderTodos();
            }
        }
    } catch (error) {
        console.error('Error deleting todo:', error);
    }
}

// Render
function renderTodos() {
    const filteredTodos = todos.filter(todo => {
        if (currentFilter === 'active') return !todo.completed;
        if (currentFilter === 'completed') return todo.completed;
        return true;
    });

    if (filteredTodos.length === 0) {
        let msg = "No tasks yet. Add one above!";
        let icon = "leaf-outline";
        if (todos.length > 0 && currentFilter === 'active') {
            msg = "All caught up! Great job.";
            icon = "checkmark-done-circle-outline";
        }
        if (todos.length > 0 && currentFilter === 'completed') {
            msg = "No completed tasks yet.";
            icon = "time-outline";
        }
        
        todoList.innerHTML = `
            <div class="empty-state">
                <ion-icon name="${icon}"></ion-icon>
                <p>${msg}</p>
            </div>
        `;
    } else {
        todoList.innerHTML = '';
        filteredTodos.forEach(todo => {
            const li = document.createElement('li');
            li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
            li.dataset.id = todo.id;
            
            li.innerHTML = `
                <label class="checkbox-container">
                    <input type="checkbox" ${todo.completed ? 'checked' : ''}>
                    <span class="checkmark"></span>
                </label>
                <span class="todo-title">${escapeHTML(todo.title)}</span>
                <button class="delete-btn" aria-label="Delete">
                    <ion-icon name="trash-outline"></ion-icon>
                </button>
            `;

            // Event Listeners
            const checkbox = li.querySelector('input');
            checkbox.addEventListener('change', () => {
                toggleTodo(todo.id, checkbox.checked, todo.title);
            });

            const deleteBtn = li.querySelector('.delete-btn');
            deleteBtn.addEventListener('click', () => {
                deleteTodo(todo.id);
            });

            todoList.appendChild(li);
        });
    }

    // Update stats
    const activeCount = todos.filter(t => !t.completed).length;
    itemsLeft.innerText = `${activeCount} item${activeCount !== 1 ? 's' : ''} left`;
}

// Utility
function escapeHTML(str) {
    if (!str) return '';
    return str.replace(/[&<>'"]/g, 
        tag => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;',
            "'": '&#39;',
            '"': '&quot;'
        }[tag])
    );
}
