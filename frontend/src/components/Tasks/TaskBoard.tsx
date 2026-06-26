import React, { useState } from 'react';
import type { Task, TaskStatus, TaskPriority } from '../../types';
import '../../styles/tasks.css';

interface TaskBoardProps {
  tasks: Task[];
  onEditTask: (task: Task) => void;
  onDeleteTask: (taskId: number) => void;
  onMoveTask: (taskId: number, newStatus: TaskStatus) => void;
  onOpenCreateForm: () => void;
}

const COLUMNS: { id: TaskStatus; label: string }[] = [
  { id: 'todo', label: 'To Do' },
  { id: 'in_progress', label: 'In Progress' },
  { id: 'review', label: 'In Review' },
  { id: 'done', label: 'Completed' },
];

export const TaskBoard: React.FC<TaskBoardProps> = ({
  tasks,
  onEditTask,
  onDeleteTask,
  onMoveTask,
  onOpenCreateForm,
}) => {
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<string>('all');
  const [dueDateFilter, setDueDateFilter] = useState<string>('all');
  const [dragOverCol, setDragOverCol] = useState<TaskStatus | null>(null);

  // Filters logic
  const filteredTasks = tasks.filter((task) => {
    const matchesSearch =
      task.title.toLowerCase().includes(search.toLowerCase()) ||
      task.description.toLowerCase().includes(search.toLowerCase());

    const matchesPriority = priorityFilter === 'all' || task.priority === priorityFilter;

    let matchesDueDate = true;
    if (dueDateFilter !== 'all') {
      if (!task.due_date) {
        matchesDueDate = false;
      } else {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const due = new Date(task.due_date);
        due.setHours(0, 0, 0, 0);

        const diffTime = due.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (dueDateFilter === 'overdue') {
          matchesDueDate = diffDays < 0 && task.status !== 'done';
        } else if (dueDateFilter === 'today') {
          matchesDueDate = diffDays === 0;
        } else if (dueDateFilter === 'week') {
          matchesDueDate = diffDays >= 0 && diffDays <= 7;
        }
      }
    }

    return matchesSearch && matchesPriority && matchesDueDate;
  });

  const getDueDateStatus = (dueDateStr: string | null, status: TaskStatus) => {
    if (!dueDateStr) return { label: '', isOverdue: false };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDateStr);
    due.setHours(0, 0, 0, 0);

    const isOverdue = due.getTime() < today.getTime() && status !== 'done';

    // Format date beautifully
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    const label = due.toLocaleDateString(undefined, options);

    return {
      label: isOverdue ? `Overdue (${label})` : `Due ${label}`,
      isOverdue,
    };
  };

  const handleDragStart = (e: React.DragEvent, taskId: number) => {
    e.dataTransfer.setData('text/plain', taskId.toString());
  };

  const handleDrop = (e: React.DragEvent, columnId: TaskStatus) => {
    e.preventDefault();
    const taskId = e.dataTransfer.getData('text/plain');
    if (taskId) {
      onMoveTask(Number(taskId), columnId);
    }
    setDragOverCol(null);
  };

  const shiftStatus = (task: Task, direction: 'left' | 'right') => {
    const currentIndex = COLUMNS.findIndex((col) => col.id === task.status);
    let nextIndex = currentIndex + (direction === 'left' ? -1 : 1);
    if (nextIndex >= 0 && nextIndex < COLUMNS.length) {
      onMoveTask(task.id, COLUMNS[nextIndex].id);
    }
  };

  return (
    <div className="animate-fade-in">
      <div className="filter-bar">
        <div className="search-input-wrapper">
          <svg
            className="search-icon"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="11" cy="11" r="8"></circle>
            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
          </svg>
          <input
            type="text"
            placeholder="Search tasks..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="filters-group">
          <select
            className="filter-select"
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            aria-label="Filter by priority"
          >
            <option value="all">All Priorities</option>
            <option value="low">Low Priority</option>
            <option value="medium">Medium Priority</option>
            <option value="high">High Priority</option>
          </select>

          <select
            className="filter-select"
            value={dueDateFilter}
            onChange={(e) => setDueDateFilter(e.target.value)}
            aria-label="Filter by due date"
          >
            <option value="all">All Dates</option>
            <option value="overdue">Overdue</option>
            <option value="today">Due Today</option>
            <option value="week">Due This Week</option>
          </select>

          <button className="add-task-btn" onClick={onOpenCreateForm}>
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            Add Task
          </button>
        </div>
      </div>

      <div className="kanban-board">
        {COLUMNS.map((col) => {
          const colTasks = filteredTasks.filter((t) => t.status === col.id);
          return (
            <div
              key={col.id}
              className={`kanban-column ${dragOverCol === col.id ? 'drag-over' : ''}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverCol(col.id);
              }}
              onDragLeave={() => setDragOverCol(null)}
              onDrop={(e) => handleDrop(e, col.id)}
            >
              <div className={`column-header ${col.id}`}>
                <h4 className="column-title">
                  {col.label} <span className="task-count">{colTasks.length}</span>
                </h4>
              </div>

              <div className="tasks-list">
                {colTasks.length === 0 ? (
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', marginTop: '16px' }}>
                    No tasks here
                  </div>
                ) : (
                  colTasks.map((task) => {
                    const dueInfo = getDueDateStatus(task.due_date, task.status);
                    return (
                      <div
                        key={task.id}
                        className={`task-card glass-panel priority-${task.priority}`}
                        draggable
                        onDragStart={(e) => handleDragStart(e, task.id)}
                      >
                        <div className="task-card-header">
                          <span className={`task-priority-tag ${task.priority}`}>{task.priority}</span>
                          <div className="task-actions">
                            <button
                              className="task-action-btn"
                              onClick={() => onEditTask(task)}
                              title="Edit task"
                            >
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <path d="M12 20h9"></path>
                                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                              </svg>
                            </button>
                            <button
                              className="task-action-btn delete"
                              onClick={() => onDeleteTask(task.id)}
                              title="Delete task"
                            >
                              <svg
                                width="14"
                                height="14"
                                viewBox="0 0 24 24"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                              </svg>
                            </button>
                          </div>
                        </div>

                        <div className="task-title">{task.title}</div>
                        {task.description && <div className="task-desc">{task.description}</div>}

                        <div className="task-card-footer">
                          <span className={`task-due-date ${dueInfo.isOverdue ? 'overdue' : ''}`}>
                            {dueInfo.label && (
                              <>
                                <svg
                                  width="12"
                                  height="12"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                >
                                  <circle cx="12" cy="12" r="10"></circle>
                                  <polyline points="12 6 12 12 16 14"></polyline>
                                </svg>
                                {dueInfo.label}
                              </>
                            )}
                          </span>

                          <div className="task-state-navigator">
                            {task.status !== 'todo' && (
                              <button
                                className="task-action-btn"
                                onClick={() => shiftStatus(task, 'left')}
                                title="Move Left"
                              >
                                &larr;
                              </button>
                            )}
                            {task.status !== 'done' && (
                              <button
                                className="task-action-btn"
                                onClick={() => shiftStatus(task, 'right')}
                                title="Move Right"
                              >
                                &rarr;
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
