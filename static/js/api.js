// static/js/api.js

const apiUrl = 'http://localhost:8080/api/boards';

/**
 * Fetches all boards, optionally filtering by user ID.
 * @param {string | null} userId - The user ID to filter by.
 * @returns {Promise<Array>} A promise that resolves to an array of boards.
 */
// NO 'export' keyword here
async function getBoards(userId = null) {
  let url = apiUrl;
  if (userId) {
    url += `?user_id=${encodeURIComponent(userId)}`;
  }
  
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to fetch boards: ${res.statusText}`);
    return await res.json();
  } catch (err) {
    console.error(err);
    throw err; // Re-throw to be handled by the caller
  }
}

/**
 * Creates a new board (task).
 * @param {object} taskData - The new task object (name, description, etc.).
 * @returns {Promise<object>} A promise that resolves to the newly created board object.
 */
// NO 'export' keyword here
async function createBoard(taskData) {
  try {
    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData)
    });
    if (!res.ok) throw new Error(`Error creating task: ${res.statusText}`);
    return await res.json();
  } catch (err) {
    console.error(err);
    throw err;
  }
}

/**
 * Updates an existing board (task).
 * @param {string} taskId - The ID of the task to update.
 * @param {object} taskData - The full, updated task object.
 * @returns {Promise<object>} A promise that resolves to the updated board object.
 */
// NO 'export' keyword here
async function updateBoard(taskId, taskData) {
  try {
    const res = await fetch(`${apiUrl}/${taskId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(taskData)
    });
    if (!res.ok) throw new Error(`Error updating task: ${res.statusText}`);
    return await res.json();
  } catch (err) {
    console.error(err);
    throw err;
  }
}

/**
 * Deletes a board (task) by its ID.
 * @param {string} taskId - The ID of the task to delete.
 * @returns {Promise<void>}
 */
// NO 'export' keyword here
async function deleteBoard(taskId) {
  try {
    const res = await fetch(`${apiUrl}/${taskId}`, {
      method: 'DELETE',
    });
    // .ok handles 200-299 statuses (204 No Content is OK)
    if (!res.ok) throw new Error(`Error deleting task: ${res.statusText}`);
    // No JSON to return, so we just return
    return;
  } catch (err) {
    console.error(err);
    throw err;
  }
}