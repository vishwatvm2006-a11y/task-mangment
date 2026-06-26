import { Router, Response } from 'express';
import { getDb } from '../config/database';
import { authenticateToken } from '../middleware/auth';
import { AuthRequest } from '../types';
import { broadcastToUser } from '../services/websocket';

const router = Router();

// Protect all task endpoints
router.use(authenticateToken);

// GET /api/tasks: List all tasks for logged in user
router.get('/', async (req: AuthRequest, res: Response): Promise<any> => {
  const userId = req.user!.id;
  try {
    const db = await getDb();
    const tasks = await db.all('SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC', [userId]);
    return res.json(tasks);
  } catch (err) {
    console.error('Fetch tasks error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// POST /api/tasks: Create new task
router.post('/', async (req: AuthRequest, res: Response): Promise<any> => {
  const userId = req.user!.id;
  const { title, description, status, priority, due_date } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'Title is required.' });
  }

  try {
    const db = await getDb();
    const result = await db.run(
      `INSERT INTO tasks (user_id, title, description, status, priority, due_date)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        userId,
        title,
        description || '',
        status || 'todo',
        priority || 'medium',
        due_date || null
      ]
    );

    const taskId = result.lastID;
    const newTask = await db.get('SELECT * FROM tasks WHERE id = ?', [taskId]);

    // WebSocket real-time broadcast
    broadcastToUser(userId, { event: 'task_created', data: newTask });

    return res.status(201).json(newTask);
  } catch (err) {
    console.error('Create task error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// PUT /api/tasks/:id: Update task properties (details or status drag-n-drop)
router.put('/:id', async (req: AuthRequest, res: Response): Promise<any> => {
  const userId = req.user!.id;
  const taskId = req.params.id;
  const { title, description, status, priority, due_date } = req.body;

  try {
    const db = await getDb();
    
    // Check ownership
    const task = await db.get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found or access denied.' });
    }

    const updatedTitle = title !== undefined ? title : task.title;
    const updatedDescription = description !== undefined ? description : task.description;
    const updatedStatus = status !== undefined ? status : task.status;
    const updatedPriority = priority !== undefined ? priority : task.priority;
    const updatedDueDate = due_date !== undefined ? due_date : task.due_date;

    await db.run(
      `UPDATE tasks 
       SET title = ?, description = ?, status = ?, priority = ?, due_date = ?, updated_at = CURRENT_TIMESTAMP
       WHERE id = ? AND user_id = ?`,
      [updatedTitle, updatedDescription, updatedStatus, updatedPriority, updatedDueDate, taskId, userId]
    );

    const updatedTask = await db.get('SELECT * FROM tasks WHERE id = ?', [taskId]);

    // WebSocket real-time broadcast
    broadcastToUser(userId, { event: 'task_updated', data: updatedTask });

    return res.json(updatedTask);
  } catch (err) {
    console.error('Update task error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

// DELETE /api/tasks/:id: Delete task
router.delete('/:id', async (req: AuthRequest, res: Response): Promise<any> => {
  const userId = req.user!.id;
  const taskId = req.params.id;

  try {
    const db = await getDb();
    
    // Check ownership
    const task = await db.get('SELECT * FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId]);
    if (!task) {
      return res.status(404).json({ error: 'Task not found or access denied.' });
    }

    await db.run('DELETE FROM tasks WHERE id = ? AND user_id = ?', [taskId, userId]);

    // WebSocket real-time broadcast
    broadcastToUser(userId, { event: 'task_deleted', data: { id: Number(taskId) } });

    return res.json({ message: 'Task deleted successfully.', id: Number(taskId) });
  } catch (err) {
    console.error('Delete task error:', err);
    return res.status(500).json({ error: 'Internal server error.' });
  }
});

export default router;
