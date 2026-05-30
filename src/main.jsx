import React, { useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  buildRoutine,
  completionSummary,
  createCalendarFile,
  createTask,
  downloadTextFile,
  tasksForDate,
  todayKey
} from "./planner.js";
import "./styles.css";

const TASKS_KEY = "awesome-todo.tasks";
const ROUTINE_KEY = "awesome-todo.routine";

function readJson(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

function App() {
  const [selectedDate, setSelectedDate] = useState(todayKey());
  const [tasks, setTasks] = useState(() => readJson(TASKS_KEY, []));
  const [routineDone, setRoutineDone] = useState(() => readJson(ROUTINE_KEY, {}));
  const [form, setForm] = useState({
    title: "",
    date: todayKey(),
    time: "09:00",
    durationMinutes: 30,
    priority: "medium",
    notes: ""
  });

  const dayTasks = useMemo(() => tasksForDate(tasks, selectedDate), [tasks, selectedDate]);
  const routine = useMemo(() => buildRoutine(selectedDate, routineDone), [selectedDate, routineDone]);
  const summary = completionSummary(dayTasks, routine);

  function persistTasks(nextTasks) {
    setTasks(nextTasks);
    localStorage.setItem(TASKS_KEY, JSON.stringify(nextTasks));
  }

  function persistRoutine(nextRoutine) {
    setRoutineDone(nextRoutine);
    localStorage.setItem(ROUTINE_KEY, JSON.stringify(nextRoutine));
  }

  function addTask(event) {
    event.preventDefault();
    const task = createTask(form);
    persistTasks([task, ...tasks]);
    setSelectedDate(task.date);
    setForm((current) => ({ ...current, title: "", notes: "" }));
  }

  function toggleTask(taskId) {
    persistTasks(tasks.map((task) => (task.id === taskId ? { ...task, done: !task.done } : task)));
  }

  function deleteTask(taskId) {
    persistTasks(tasks.filter((task) => task.id !== taskId));
  }

  function toggleRoutine(item) {
    const key = `${selectedDate}:${item.id}`;
    persistRoutine({ ...routineDone, [key]: !routineDone[key] });
  }

  function exportCalendar() {
    downloadTextFile(`awesome-todo-${selectedDate}.ics`, createCalendarFile(dayTasks));
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <p className="eyebrow">Daily planner</p>
          <h1>Awesome Todo</h1>
        </div>
        <input
          aria-label="Choose planning date"
          className="date-picker"
          type="date"
          value={selectedDate}
          onChange={(event) => {
            setSelectedDate(event.target.value);
            setForm((current) => ({ ...current, date: event.target.value }));
          }}
        />
      </header>

      <section className="workspace" aria-label="Daily planning workspace">
        <aside className="summary-panel">
          <div className="progress-ring" style={{ "--progress": `${summary.percent}%` }}>
            <span>{summary.percent}%</span>
          </div>
          <p>
            {summary.done} of {summary.total} planned items complete
          </p>
          <button className="secondary-button" type="button" onClick={exportCalendar} disabled={dayTasks.length === 0}>
            Export calendar
          </button>
        </aside>

        <section className="planner-panel">
          <form className="task-form" onSubmit={addTask}>
            <input
              aria-label="Task title"
              placeholder="Add a focused task"
              value={form.title}
              onChange={(event) => setForm({ ...form, title: event.target.value })}
              required
            />
            <div className="form-grid">
              <input
                aria-label="Task date"
                type="date"
                value={form.date}
                onChange={(event) => setForm({ ...form, date: event.target.value })}
              />
              <input
                aria-label="Task start time"
                type="time"
                value={form.time}
                onChange={(event) => setForm({ ...form, time: event.target.value })}
              />
              <input
                aria-label="Task duration in minutes"
                type="number"
                min="5"
                max="480"
                step="5"
                value={form.durationMinutes}
                onChange={(event) => setForm({ ...form, durationMinutes: event.target.value })}
              />
              <select
                aria-label="Task priority"
                value={form.priority}
                onChange={(event) => setForm({ ...form, priority: event.target.value })}
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <textarea
              aria-label="Task notes"
              placeholder="Notes, links, or prep details"
              rows="3"
              value={form.notes}
              onChange={(event) => setForm({ ...form, notes: event.target.value })}
            />
            <button className="primary-button" type="submit">
              Add task
            </button>
          </form>

          <div className="task-list" aria-live="polite">
            {dayTasks.length === 0 ? (
              <p className="empty-state">No tasks planned for this day.</p>
            ) : (
              dayTasks.map((task) => (
                <article className={`task-row ${task.done ? "is-done" : ""}`} key={task.id}>
                  <input
                    aria-label={`Mark ${task.title} complete`}
                    type="checkbox"
                    checked={task.done}
                    onChange={() => toggleTask(task.id)}
                  />
                  <div className="task-copy">
                    <strong>{task.title}</strong>
                    <span>
                      {task.time} for {task.durationMinutes}m - {task.priority}
                    </span>
                    {task.notes ? <p>{task.notes}</p> : null}
                  </div>
                  <button className="icon-button" type="button" aria-label={`Delete ${task.title}`} onClick={() => deleteTask(task.id)}>
                    X
                  </button>
                </article>
              ))
            )}
          </div>
        </section>

        <aside className="routine-panel">
          <h2>Routine</h2>
          <div className="routine-list">
            {routine.map((item) => (
              <label className="routine-item" key={item.id}>
                <input type="checkbox" checked={item.done} onChange={() => toggleRoutine(item)} />
                <span>{item.time}</span>
                <strong>{item.label}</strong>
              </label>
            ))}
          </div>
        </aside>
      </section>
    </main>
  );
}

createRoot(document.getElementById("root")).render(<App />);
