const apiUrl = 'http://localhost:8080/boards';
const boardForm = document.getElementById('board-form');
const nameInput = document.getElementById('board-name');
const descInput = document.getElementById('board-description');
const ownerInput = document.getElementById('board-user-id');
const userFilter = document.getElementById('user-filter');

const lists = {
  todo: document.getElementById('todo-list'),
  inprogress: document.getElementById('inprogress-list'),
  done: document.getElementById('done-list')
};

// Your JS code (createTaskCard, fetchBoards, drag/drop, etc.)
