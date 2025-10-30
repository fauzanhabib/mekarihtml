
// --- Get DOM Elements ---
const boardForm = document.getElementById('board-form');
const nameInput = document.getElementById('board-name');
const ownerInput = document.getElementById('board-user-id');
const userFilter = document.getElementById('user-filter');

const modalTitle = document.getElementById('modal-title');
const modalAssigneeSelect = document.getElementById('modal-assignee-select');
const modalPrioritySelect = document.getElementById('modal-priority-select');
const modalStatusSelect = document.getElementById('modal-status-select');
const modalLabelsInput = document.getElementById('modal-labels-input');
const modalDueDateInput = document.getElementById('modal-duedate-input');

const loaderOverlay = document.getElementById('loader-overlay');
const modalOverlay = document.getElementById('modal-overlay');
const closeModalBtn = document.getElementById('close-modal');

// --- State ---
let updateTimer = null; // Timer for debouncing modal updates

// Map status keys to their list elements
const lists = {
  todo: document.getElementById('todo-list'),
  inprogress: document.getElementById('inprogress-list'),
  done: document.getElementById('done-list')
};

// --- Initialize Editors ---

// Editor for the "Add Task" form
const formEditor = SUNEDITOR.create('board-description', {
    buttonList: [
        ['bold', 'italic', 'underline', 'strike'],
        ['list', 'link'],
        ['removeFormat']
    ],
    height: 150,
    placeholder: 'Enter task description...'
});


// Editor for the MODAL
const modalEditor = SUNEDITOR.create('modal-description', {
  buttonList: [
      ['bold', 'italic', 'underline', 'strike'],
      ['list', 'link'],
      ['removeFormat']
  ],
  height: 250,
  zIndex: 1002, // Ensures toolbar is above the modal
  placeholder: 'Add a description...'
  
  // The 'events' block is GONE from here
});

// --- Create Task Card ---
function createTaskCard(task) {
  const card = document.createElement('div');
  card.classList.add('board-item');
  card.draggable = true;
  
  card.id = `task-${task.id}`; 
  
  // Store all task data on the card element
  card.dataset.taskId = task.id;
  card.dataset.name = task.name;
  card.dataset.description = task.description || '';
  card.dataset.ownerUserId = task.owner_user_id;
  card.dataset.status = task.status || 'todo';
  card.dataset.priority = task.priority || 'Medium';
  card.dataset.labels = (task.labels || []).join(',');
  card.dataset.dueDate = task.due_date || '';
  card.dataset.createdAt = task.created_at;
  
  // (HTML Generation is unchanged)
  const labelsHTML = (task.labels || [])
    .map(label => `<span class="card-label">${label}</span>`)
    .join('');
  let dueDateHTML = '';
  if (task.due_date) {
    const parts = task.due_date.split('-');
    const dueDate = new Date(parts[0], parts[1] - 1, parts[2]); 
    const formattedDate = dueDate.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
    dueDateHTML = `<span class="card-due-date">📅 ${formattedDate}</span>`;
  }
  let priorityHTML = '';
  if (task.priority) {
    priorityHTML = `<span class="card-priority ${task.priority.toLowerCase()}">${task.priority}</span>`;
  }
  card.innerHTML = `
    <button class="card-delete-btn" title="Delete task">
      &times;
      <span class="tooltiptext">Delete Task</span>
    </button>
    <div class="board-title">${task.name}</div>
    <div class="description">${task.description || '(no description)'}</div>
    <div class="card-labels">${labelsHTML}</div>
    <div class="card-details">
        <div class="board-owner">${task.owner_user_id}</div>
        <div class="card-meta">
            ${priorityHTML}
            ${dueDateHTML}
        </div>
    </div>
    <div class="board-footer">${new Date(task.created_at).toLocaleString()}</div>
  `;

  // (Drag/Delete/Click Listeners are unchanged)
  card.addEventListener('dragstart', () => card.classList.add('dragging'));
  card.addEventListener('dragend', () => card.classList.remove('dragging'));

  const deleteBtn = card.querySelector('.card-delete-btn');
  if (deleteBtn) {
    deleteBtn.addEventListener('click', async (e) => {
      e.stopPropagation();
      if (!confirm('Are you sure you want to delete this task?')) return;
      try {
        await deleteBoard(task.id);
        card.remove();
      } catch (err) {
        console.error('Failed to delete task:', err);
        alert('Failed to delete task. Please try again.');
      }
    });
  }

  card.addEventListener('click', () => {
    const cardData = card.dataset;
    if (modalTitle) modalTitle.textContent = cardData.name;
    modalEditor.setContents(cardData.description || '');

    const currentLabels = cardData.labels.split(',').filter(Boolean);
    modalOverlay.dataset.currentTaskId = cardData.taskId;
    modalOverlay.dataset.currentTaskName = cardData.name;
    modalOverlay.dataset.currentTaskDesc = cardData.description;
    modalOverlay.dataset.currentTaskStatus = cardData.status;
    modalOverlay.dataset.currentTaskCreated = cardData.createdAt;
    modalOverlay.dataset.currentTaskOwner = cardData.ownerUserId;
    modalOverlay.dataset.currentTaskPriority = cardData.priority;
    modalOverlay.dataset.currentTaskLabels = cardData.labels;
    modalOverlay.dataset.currentTaskDueDate = cardData.dueDate;

    if (modalAssigneeSelect) {
      let ownerExists = false;
      for (let i = 0; i < modalAssigneeSelect.options.length; i++) {
        if (modalAssigneeSelect.options[i].value === cardData.ownerUserId) {
          ownerExists = true;
          break;
        }
      }
      if (!ownerExists && cardData.ownerUserId) {
        const newOption = new Option(cardData.ownerUserId, cardData.ownerUserId);
        modalAssigneeSelect.add(newOption);
      }
      modalAssigneeSelect.value = cardData.ownerUserId;
    }
    if (modalPrioritySelect) modalPrioritySelect.value = cardData.priority;
    if (modalStatusSelect) modalStatusSelect.value = cardData.status;
    if (modalLabelsInput) modalLabelsInput.value = currentLabels.join(', '); 
    if (modalDueDateInput) modalDueDateInput.value = cardData.dueDate;

    showModal();
  });

  return card;
}

// (renderBoards, fetchBoards, Filter Listener, Add New Task... are unchanged)
function renderBoards(boards) {
  Object.values(lists).forEach(list => list.innerHTML = '');
  boards.forEach(board => {
    const status = board.status || 'todo';
    const card = createTaskCard(board);
    if (lists[status]) lists[status].appendChild(card);
  });
}
async function fetchBoards(userId = null) {
  try {
    const boards = await getBoards(userId); 
    renderBoards(boards || []);
  } catch (err) {
    console.error("Failed to load boards", err);
  }
}
userFilter.addEventListener('change', e => {
  fetchBoards(e.target.value || null);
});
boardForm.addEventListener('submit', async e => {
  e.preventDefault();
  const descriptionContent = formEditor.getContents();
  const newTask = {
    name: nameInput.value.trim(),
    description: descriptionContent,
    owner_user_id: ownerInput.value.trim(),
    status: 'todo',
    priority: 'Medium',
    labels: [],
    due_date: ""
  };
  try {
    await createBoard(newTask);
    boardForm.reset();
    formEditor.setContents('');
    fetchBoards(userFilter.value || null); 
  } catch (err) {
    console.error("Failed to create task", err);
    alert("Failed to create task. Check console for details.");
  }
});


// (Drag-and-drop logic is unchanged)
document.querySelectorAll('.task-list').forEach(list => {
  list.addEventListener('dragover', e => {
    e.preventDefault();
    list.classList.add('highlight');
    const dragging = document.querySelector('.dragging');
    const afterElement = getDragAfterElement(list, e.clientY);
    if (!afterElement) list.appendChild(dragging);
    else list.insertBefore(dragging, afterElement);
  });
  list.addEventListener('dragleave', () => list.classList.remove('highlight'));
  list.addEventListener('drop', (e) => {
    e.preventDefault(); 
    list.classList.remove('highlight');
    const draggingCard = document.querySelector('.dragging');
    if (!draggingCard) return;
    const newStatus = list.closest('.kanban-column')?.dataset.status;
    if (!newStatus) return;
    const oldStatus = draggingCard.dataset.status;
    if (newStatus === oldStatus) return;
    const taskData = {
      id: draggingCard.dataset.taskId,
      name: draggingCard.dataset.name,
      description: draggingCard.dataset.description,
      owner_user_id: draggingCard.dataset.ownerUserId,
      status: newStatus,
      priority: draggingCard.dataset.priority,
      labels: draggingCard.dataset.labels.split(',').filter(Boolean),
      due_date: draggingCard.dataset.dueDate,
      created_at: draggingCard.dataset.createdAt,
    };
    draggingCard.dataset.status = newStatus;
    sendDragUpdate(taskData);
  });
});
function getDragAfterElement(list, y) {
  const draggableElements = [...list.querySelectorAll('.board-item:not(.dragging)')];
  return draggableElements.reduce((closest, child) => {
    const box = child.getBoundingClientRect();
    const offset = y - box.top - box.height / 2;
    if (offset < 0 && offset > closest.offset) return { offset, element: child };
    else return closest;
  }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// --- Initial Load ---
fetchBoards();

// (Modal Logic is unchanged)
async function hideModal() {
  if (modalOverlay) modalOverlay.style.display = 'none';
  modalEditor.setContents('');
  if (loaderOverlay) loaderOverlay.style.display = 'flex';
  try {
    const currentFilter = userFilter.value || null;
    await fetchBoards(currentFilter);
  } catch (err) {
    console.error("Failed to refresh boards after modal close:", err);
    alert("Failed to refresh board. Please reload the page.");
  } finally {
    if (loaderOverlay) loaderOverlay.style.display = 'none';
  }
}
function showModal() {
  if (modalOverlay) modalOverlay.style.display = 'block';
}
if (closeModalBtn) closeModalBtn.addEventListener('click', hideModal);
if (modalOverlay) {
  modalOverlay.addEventListener('click', (event) => {
    if (event.target === modalOverlay) {
      hideModal();
    }
  });
}


// --- Refactored Update Logic (Modal) ---
function queueTaskUpdate() {
  clearTimeout(updateTimer);
  // DEBUG 2: Is the update being queued?
  console.log('DEBUG 2: Queuing update (will run in 500ms)...');
  updateTimer = setTimeout(sendTaskUpdate, 500);
}

async function sendTaskUpdate() {
  const taskId = modalOverlay.dataset.currentTaskId;
  if (!taskId) return;

  const currentLabelsString = modalOverlay.dataset.currentTaskLabels || '';
  
  const updatedTask = {
    id: taskId,
    name: modalOverlay.dataset.currentTaskName,
    description: modalOverlay.dataset.currentTaskDesc,
    owner_user_id: modalOverlay.dataset.currentTaskOwner,
    status: modalOverlay.dataset.currentTaskStatus,
    priority: modalOverlay.dataset.currentTaskPriority,
    created_at: modalOverlay.dataset.currentTaskCreated,
    labels: currentLabelsString.split(',').filter(Boolean), 
    due_date: modalOverlay.dataset.currentTaskDueDate
  };

  // DEBUG 3: Is the update being sent with the correct data?
  console.log('DEBUG 3: Sending update to API. Description is:', updatedTask.description);

  try {
    await updateBoard(taskId, updatedTask);
    
    // DEBUG 4: If you see this, the API call was successful
    console.log('DEBUG 4: Update successful.');
    
    const cardElement = document.getElementById(`task-${taskId}`);
    if (cardElement) {
      const ownerElement = cardElement.querySelector('.board-owner');
      if (ownerElement) ownerElement.textContent = updatedTask.owner_user_id;
      
      cardElement.dataset.name = updatedTask.name;
      cardElement.dataset.description = updatedTask.description;
      cardElement.dataset.ownerUserId = updatedTask.owner_user_id;
      cardElement.dataset.status = updatedTask.status;
      cardElement.dataset.priority = updatedTask.priority;
      cardElement.dataset.labels = updatedTask.labels.join(',');
      cardElement.dataset.dueDate = updatedTask.due_date;
    }

    const targetList = lists[updatedTask.status];
    if (cardElement && targetList && cardElement.parentElement !== targetList) {
        targetList.appendChild(cardElement);
    }
    
  } catch (err) {
    // DEBUG 5: If you see this, the API call failed
    console.error('DEBUG 5: Update FAILED.', err);
    alert('Failed to save changes. Please try again.');
  }
}

// --- Event Handlers (Modal) ---
if (modalAssigneeSelect) {
  modalAssigneeSelect.addEventListener('change', (e) => {
    modalOverlay.dataset.currentTaskOwner = e.target.value;
    queueTaskUpdate();
  });
}
if (modalPrioritySelect) {
  modalPrioritySelect.addEventListener('change', (e) => {
    modalOverlay.dataset.currentTaskPriority = e.target.value;
    queueTaskUpdate();
  });
}
if (modalStatusSelect) {
  modalStatusSelect.addEventListener('change', (e) => {
    modalOverlay.dataset.currentTaskStatus = e.target.value;
    queueTaskUpdate();
  });
}
if (modalLabelsInput) {
  modalLabelsInput.addEventListener('change', (e) => {
    const labelsArray = e.target.value.split(',')
      .map(s => s.trim())
      .filter(Boolean);
    modalOverlay.dataset.currentTaskLabels = labelsArray.join(',');
    e.target.value = labelsArray.join(', ');
    queueTaskUpdate();
  });
}
if (modalDueDateInput) {
  modalDueDateInput.addEventListener('change', (e) => {
    modalOverlay.dataset.currentTaskDueDate = e.target.value;
    queueTaskUpdate();
  });
}

// Editable modal title
if (modalTitle) {
  modalTitle.addEventListener('input', () => {
    modalOverlay.dataset.currentTaskName = modalTitle.textContent;
    queueTaskUpdate();
  });
}

if (modalEditor) {
  // Use the .onChange() method from the SunEditor API
  modalEditor.onChange = function(contents) {
    // This is the same logic that was inside the 'events' block
    if (modalOverlay.style.display === 'block') { 
        modalOverlay.dataset.currentTaskDesc = contents;
        queueTaskUpdate();
    }
  }
}

// --- Function for drag-drop updates (uses api.js) ---
async function sendDragUpdate(updatedTask) {
  if (!updatedTask || !updatedTask.id) return;

  try {
    await updateBoard(updatedTask.id, updatedTask);
    console.log(`Task ${updatedTask.id} status updated to ${updatedTask.status}`);
  } catch (err) {
    console.error(err);
    alert('Error saving drop. Refreshing board.');
    await fetchBoards(userFilter.value || null);
  }
}