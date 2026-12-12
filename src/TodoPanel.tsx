import { useState } from 'react';
import { CalendarDays, Check, Circle, Plus, Trash2 } from 'lucide-react';
import type { TodoItem, Priority } from './types';
import type { Dictionary } from './translations';

const today = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
};

interface TodoPanelProps {
  todos: TodoItem[];
  t: Dictionary;
  onAdd: (todo: TodoItem) => void;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export default function TodoPanel({ todos, t, onAdd, onToggle, onDelete }: TodoPanelProps) {
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('medium');
  const [deadline, setDeadline] = useState(today());

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!title.trim()) return;
    onAdd({
      id: crypto.randomUUID(),
      title: title.trim(),
      priority,
      deadline,
      completed: false,
    });
    setTitle('');
  };

  const priorityLabels: Record<Priority, string> = { high: t.high, medium: t.medium, low: t.low };

  return (
    <section className="todo-card surface-card">
      <div className="panel-heading todo-heading">
        <div><span className="eyebrow">{t.dashboard}</span><h2>{t.taskList}</h2></div>
        <span className="task-count">{todos.filter((todo) => !todo.completed).length} {t.tasks.toLowerCase()}</span>
      </div>
      <form className="task-form" onSubmit={submit}>
        <input aria-label={t.taskPlaceholder} value={title} onChange={(e) => setTitle(e.target.value)} placeholder={t.taskPlaceholder} />
        <input aria-label={t.deadline} type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
        <select aria-label={t.priority} value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
          <option value="high">{t.high}</option><option value="medium">{t.medium}</option><option value="low">{t.low}</option>
        </select>
        <button className="button button-primary add-task-button" type="submit" aria-label={t.addTask}><Plus size={16} /><span>{t.addTask}</span></button>
      </form>
      <div className="todo-list">
        {todos.length === 0 && <p className="todo-empty">{t.emptyTasks}</p>}
        {todos.map((todo) => (
          <div className={`todo-item ${todo.completed ? 'completed' : ''}`} key={todo.id}>
            <button type="button" className="todo-check" aria-label={t.complete} aria-pressed={todo.completed} onClick={() => onToggle(todo.id)}>
              {todo.completed ? <Check size={15} /> : <Circle size={16} />}
            </button>
            <div className="todo-copy"><span>{todo.title}</span><small><CalendarDays size={12} />{todo.deadline}</small></div>
            <span className={`priority-tag priority-${todo.priority}`}>{priorityLabels[todo.priority]}</span>
            <button type="button" className="todo-delete" aria-label={t.delete} onClick={() => onDelete(todo.id)}><Trash2 size={15} /></button>
          </div>
        ))}
      </div>
      {todos.length > 0 && <div className="todo-footer"><span>✦ {t.overviewHint}</span></div>}
    </section>
  );
}
