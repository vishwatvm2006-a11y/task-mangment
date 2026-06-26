import React from 'react';
import type { Task } from '../../types';
import '../../styles/dashboard.css';

interface SummaryCardsProps {
  tasks: Task[];
}

export const SummaryCards: React.FC<SummaryCardsProps> = ({ tasks }) => {
  const total = tasks.length;
  const todo = tasks.filter((t) => t.status === 'todo').length;
  const inProgress = tasks.filter((t) => t.status === 'in_progress').length;
  const review = tasks.filter((t) => t.status === 'review').length;
  const completed = tasks.filter((t) => t.status === 'done').length;

  const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;

  return (
    <div className="summary-grid animate-fade-in">
      <div className="stat-card glass-panel total">
        <span className="stat-label">Total Tasks</span>
        <span className="stat-value">{total}</span>
      </div>

      <div className="stat-card glass-panel todo">
        <span className="stat-label">To Do</span>
        <span className="stat-value">{todo}</span>
      </div>

      <div className="stat-card glass-panel in-progress">
        <span className="stat-label">In Progress</span>
        <span className="stat-value">{inProgress}</span>
      </div>

      <div className="stat-card glass-panel review">
        <span className="stat-label">In Review</span>
        <span className="stat-value">{review}</span>
      </div>

      <div className="stat-card glass-panel completed">
        <span className="stat-label">Completed ({completionRate}%)</span>
        <span className="stat-value">{completed}</span>
        <div className="stat-progress-bar-container">
          <div className="stat-progress-bar" style={{ width: `${completionRate}%` }}></div>
        </div>
      </div>
    </div>
  );
};
