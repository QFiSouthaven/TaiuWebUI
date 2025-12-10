
import React, { useState } from 'react';
import { Task } from '../types';
import { X, CheckSquare, Square, Trash2, Plus, ListTodo, Calendar } from 'lucide-react';

interface TaskManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  tasks: Task[];
  onAddTask: (text: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

const TaskManagerModal: React.FC<TaskManagerModalProps> = ({
  isOpen,
  onClose,
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask
}) => {
  const [newTaskText, setNewTaskText] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newTaskText.trim()) {
      onAddTask(newTaskText);
      setNewTaskText('');
    }
  };

  const sortedTasks = [...tasks].sort((a, b) => {
    // Sort by status (incomplete first), then by date (newest first)
    if (a.completed === b.completed) {
      return b.createdAt - a.createdAt;
    }
    return a.completed ? 1 : -1;
  });

  const activeCount = tasks.filter(t => !t.completed).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-xl w-full max-w-lg shadow-2xl flex flex-col max-h-[85vh]">
        
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-800 bg-gray-900 rounded-t-xl">
          <div className="flex items-center gap-2">
            <div className="p-2 bg-blue-900/30 rounded-lg">
              <ListTodo className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">Task Manager</h3>
              <p className="text-xs text-gray-400">{activeCount} pending tasks</p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 text-gray-400 hover:text-white hover:bg-gray-800 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Input Area */}
        <div className="p-4 bg-gray-800/30 border-b border-gray-800">
          <form onSubmit={handleSubmit} className="flex gap-2">
            <input
              type="text"
              value={newTaskText}
              onChange={(e) => setNewTaskText(e.target.value)}
              placeholder="What needs to be done?"
              className="flex-1 bg-gray-950 border border-gray-700 rounded-lg px-4 py-2.5 text-sm text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all"
              autoFocus
            />
            <button
              type="submit"
              disabled={!newTaskText.trim()}
              className="bg-blue-600 hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors font-medium text-sm"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </form>
        </div>

        {/* Task List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
          {tasks.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-gray-500">
              <Calendar className="w-12 h-12 mb-3 opacity-20" />
              <p className="text-sm">No tasks yet.</p>
              <p className="text-xs opacity-60">Add one above to get started.</p>
            </div>
          ) : (
            sortedTasks.map((task) => (
              <div 
                key={task.id}
                className={`group flex items-center gap-3 p-3 rounded-lg border transition-all duration-200 ${
                  task.completed 
                    ? 'bg-gray-900/50 border-gray-800/50 opacity-60' 
                    : 'bg-gray-800 border-gray-700 hover:border-gray-600'
                }`}
              >
                <button
                  onClick={() => onToggleTask(task.id)}
                  className={`flex-shrink-0 transition-colors ${
                    task.completed ? 'text-blue-500' : 'text-gray-500 hover:text-blue-400'
                  }`}
                >
                  {task.completed ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5" />}
                </button>
                
                <div className="flex-1 min-w-0">
                  <p className={`text-sm truncate transition-all ${
                    task.completed ? 'line-through text-gray-500' : 'text-gray-200'
                  }`}>
                    {task.text}
                  </p>
                  <p className="text-[10px] text-gray-600 font-mono mt-0.5">
                    {new Date(task.createdAt).toLocaleDateString()} • {new Date(task.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </p>
                </div>

                <button
                  onClick={() => onDeleteTask(task.id)}
                  className="p-1.5 text-gray-500 hover:text-red-400 hover:bg-red-900/20 rounded opacity-0 group-hover:opacity-100 transition-all"
                  title="Delete task"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

export default TaskManagerModal;
