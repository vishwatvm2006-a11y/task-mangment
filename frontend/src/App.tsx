import { useState, useEffect, useCallback } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { SummaryCards } from './components/Dashboard/SummaryCards';
import { TaskBoard } from './components/Tasks/TaskBoard';
import { TaskForm } from './components/Tasks/TaskForm';
import { LoginRegister } from './components/Auth/LoginRegister';
import type { Task, TaskStatus } from './types';
import './styles/App.css';

function AppContent() {
  const { user, logout, apiFetch } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  // Load all tasks on login
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        const data = await apiFetch('/api/tasks');
        setTasks(data);
      } catch (err) {
        console.error('[ZenTask] Failed to load tasks:', err);
      }
    };
    fetchTasks();
  }, [apiFetch]);

  // Synchronize WebSocket modifications
  const handleLiveMessage = useCallback((event: string, data: any) => {
    switch (event) {
      case 'task_created':
        setTasks((prev) => {
          if (prev.some((t) => t.id === data.id)) return prev;
          return [data, ...prev];
        });
        break;
      case 'task_updated':
        setTasks((prev) => prev.map((t) => (t.id === data.id ? data : t)));
        break;
      case 'task_deleted':
        setTasks((prev) => prev.filter((t) => t.id !== data.id));
        break;
      default:
        break;
    }
  }, []);

  const handleCreateOrUpdateTask = async (taskData: {
    title: string;
    description: string;
    status: TaskStatus;
    priority: string;
    due_date: string | null;
  }) => {
    if (selectedTask) {
      // API call to Update
      const updated = await apiFetch(`/api/tasks/${selectedTask.id}`, {
        method: 'PUT',
        body: JSON.stringify(taskData),
      });
      setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    } else {
      // API call to Create
      const created = await apiFetch('/api/tasks', {
        method: 'POST',
        body: JSON.stringify(taskData),
      });
      setTasks((prev) => {
        if (prev.some((t) => t.id === created.id)) return prev;
        return [created, ...prev];
      });
    }
  };

  const handleMoveTask = async (taskId: number, newStatus: TaskStatus) => {
    // Optimistically update status
    setTasks((prev) =>
      prev.map((t) => (t.id === taskId ? { ...t, status: newStatus } : t))
    );

    try {
      await apiFetch(`/api/tasks/${taskId}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
    } catch (err) {
      console.error('[ZenTask] Failed to drag-drop/move task status:', err);
      // Fetch full sync on error rollback
      const data = await apiFetch('/api/tasks');
      setTasks(data);
    }
  };

  const handleDeleteTask = async (taskId: number) => {
    // Optimistically delete
    setTasks((prev) => prev.filter((t) => t.id !== taskId));

    try {
      await apiFetch(`/api/tasks/${taskId}`, {
        method: 'DELETE',
      });
    } catch (err) {
      console.error('[ZenTask] Failed to delete task:', err);
      const data = await apiFetch('/api/tasks');
      setTasks(data);
    }
  };

  const handleOpenEdit = (task: Task) => {
    setSelectedTask(task);
    setIsFormOpen(true);
  };

  const handleOpenCreate = () => {
    setSelectedTask(null);
    setIsFormOpen(true);
  };

  return (
    <SocketProvider onMessageReceived={handleLiveMessage}>
      <header className="navbar glass-panel">
        <div className="nav-brand">
          ZenTask <div className="nav-brand-dot"></div>
        </div>
        <div className="nav-user">
          <span className="nav-username">Welcome, {user?.username}</span>
          <button className="logout-btn" onClick={logout}>
            Sign Out
          </button>
        </div>
      </header>

      <main className="dashboard-container">
        <div className="dashboard-header animate-fade-in">
          <h2 className="dashboard-title">Workspace</h2>
          <p className="dashboard-subtitle">Monitor and organize your tasks in real-time</p>
        </div>

        <SummaryCards tasks={tasks} />

        <TaskBoard
          tasks={tasks}
          onEditTask={handleOpenEdit}
          onDeleteTask={handleDeleteTask}
          onMoveTask={handleMoveTask}
          onOpenCreateForm={handleOpenCreate}
        />

        <TaskForm
          isOpen={isFormOpen}
          onClose={() => setIsFormOpen(false)}
          onSubmit={handleCreateOrUpdateTask}
          initialTask={selectedTask}
        />
      </main>
    </SocketProvider>
  );
}

export function App() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', color: 'var(--text-secondary)' }}>
        Loading ZenTask...
      </div>
    );
  }

  if (!user) {
    return <LoginRegister />;
  }

  return <AppContent />;
}

export default function AppWithProvider() {
  return (
    <AuthProvider>
      <App />
    </AuthProvider>
  );
}
