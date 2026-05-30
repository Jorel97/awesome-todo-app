const DEFAULT_ROUTINE = [
  { id: "morning-review", label: "Morning review", time: "08:30" },
  { id: "deep-work", label: "Deep work block", time: "10:00" },
  { id: "admin", label: "Messages and admin", time: "14:00" },
  { id: "wrap", label: "Daily wrap-up", time: "17:30" }
];

export function todayKey(date = new Date()) {
  return date.toISOString().slice(0, 10);
}

export function createTask(input) {
  const title = String(input.title ?? "").trim();
  if (!title) {
    throw new Error("Task title is required");
  }

  return {
    id: input.id ?? `task-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title,
    date: input.date || todayKey(),
    time: input.time || "09:00",
    durationMinutes: clampDuration(input.durationMinutes),
    priority: normalizePriority(input.priority),
    notes: String(input.notes ?? "").trim(),
    done: Boolean(input.done),
    createdAt: input.createdAt ?? new Date().toISOString()
  };
}

export function normalizeTasks(value) {
  if (!Array.isArray(value)) return [];

  return value.flatMap((item) => {
    try {
      return [createTask(item)];
    } catch {
      return [];
    }
  });
}

export function tasksForDate(tasks, date) {
  return normalizeTasks(tasks)
    .filter((task) => task.date === date)
    .sort((a, b) => `${a.time}-${priorityRank(a.priority)}`.localeCompare(`${b.time}-${priorityRank(b.priority)}`));
}

export function buildRoutine(date, completed = {}) {
  return DEFAULT_ROUTINE.map((item) => ({
    ...item,
    date,
    done: Boolean(completed[`${date}:${item.id}`])
  }));
}

export function completionSummary(tasks, routine) {
  const allItems = [...tasks, ...routine];
  if (allItems.length === 0) return { done: 0, total: 0, percent: 0 };
  const done = allItems.filter((item) => item.done).length;
  return {
    done,
    total: allItems.length,
    percent: Math.round((done / allItems.length) * 100)
  };
}

export function createCalendarFile(tasks) {
  const events = normalizeTasks(tasks).map(taskToCalendarEvent);
  const now = compactDateTime(new Date());

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Awesome Todo Planner//Daily Routine//EN",
    "CALSCALE:GREGORIAN",
    ...events.flatMap((event) => [
      "BEGIN:VEVENT",
      `UID:${event.uid}`,
      `DTSTAMP:${now}`,
      `DTSTART:${event.start}`,
      `DTEND:${event.end}`,
      `SUMMARY:${escapeIcs(event.summary)}`,
      event.description ? `DESCRIPTION:${escapeIcs(event.description)}` : "",
      "END:VEVENT"
    ]),
    "END:VCALENDAR"
  ]
    .filter(Boolean)
    .join("\r\n");
}

export function downloadTextFile(filename, contents, doc = document) {
  const blob = new Blob([contents], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = doc.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function taskToCalendarEvent(task) {
  const start = parseLocalDateTime(task.date, task.time);
  const end = new Date(start.getTime() + task.durationMinutes * 60 * 1000);
  return {
    uid: `${task.id}@awesome-todo-app`,
    start: compactDateTime(start),
    end: compactDateTime(end),
    summary: task.title,
    description: task.notes
  };
}

function parseLocalDateTime(date, time) {
  const [year, month, day] = date.split("-").map(Number);
  const [hours, minutes] = time.split(":").map(Number);
  return new Date(year, month - 1, day, hours || 0, minutes || 0, 0);
}

function compactDateTime(date) {
  const pad = (value) => String(value).padStart(2, "0");
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate()),
    "T",
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds())
  ].join("");
}

function escapeIcs(value) {
  return String(value)
    .replaceAll("\\", "\\\\")
    .replaceAll(";", "\\;")
    .replaceAll(",", "\\,")
    .replaceAll("\n", "\\n");
}

function clampDuration(value) {
  const duration = Number(value);
  if (!Number.isFinite(duration)) return 30;
  return Math.min(480, Math.max(5, Math.round(duration)));
}

function normalizePriority(value) {
  return ["low", "medium", "high"].includes(value) ? value : "medium";
}

function priorityRank(priority) {
  return { high: 0, medium: 1, low: 2 }[priority] ?? 1;
}
