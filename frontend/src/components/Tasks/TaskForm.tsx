import React, { useState, useEffect } from 'react';
import type { Task, TaskStatus, TaskPriority } from '../../types';
import '../../styles/tasks.css';

interface TaskFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (taskData: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: TaskPriority;
    due_date: string | null;
  }) => Promise<void>;
  initialTask: Task | null;
}

export const TaskForm: React.FC<TaskFormProps> = ({ isOpen, onClose, onSubmit, initialTask }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialTask) {
      setTitle(initialTask.title);
      setDescription(initialTask.description || '');
      setStatus(initialTask.status);
      setPriority(initialTask.priority);
      setDueDate(initialTask.due_date || '');
    } else {
      setTitle('');
      setDescription('');
      setStatus('todo');
      setPriority('medium');
      setDueDate('');
    }
    setError('');
  }, [initialTask, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Title is required.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await onSubmit({
        title,
        description,
        status,
        priority,
        due_date: dueDate || null,
      });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save task.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="drawer-overlay" onClick={onClose}></div>
      <div className="drawer">
        <div className="drawer-header">
          <h3 className="drawer-title">{initialTask ? 'Edit Task' : 'Create Task'}</h3>
          <button className="drawer-close-btn" onClick={onClose} aria-label="Close form">
            &times;
          </button>
        </div>

        <form className="drawer-form" onSubmit={handleSubmit}>
          {error && <div className="auth-error">{error}</div>}

          <div className="form-group">
            <label htmlFor="task-title">Title label</label>
            <div className="input-wrapper">
              <input
                id="task-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Task title"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="task-desc">Description label</label>
            <textarea
              id="task-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide a detailed description of the task..."
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label htmlFor="task-status">Status label</label>
            <select
              id="task-status"
              className="filter-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              disabled={loading}
            >
              <option value="todo">To Do</option>
              <option value="in_progress">In Progress</option>
              <option value="review">In Review</option>
              <option value="done">Completed</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="task-priority">Priority label</label>
            <select
              id="task-priority"
              className="filter-select"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              disabled={loading}
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="task-duedate">Due Date label</label>
            <div className="input-wrapper">
              <input
                id="task-duedate"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <div className="drawer-footer">
            <button type="button" className="drawer-btn cancel" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="drawer-btn submit" disabled={loading}>
              {loading ? 'Saving...' : initialTask ? 'Save Changes' : 'Create Task'}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};
