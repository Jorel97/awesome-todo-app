import assert from "node:assert/strict";
import test from "node:test";
import { buildRoutine, completionSummary, createCalendarFile, createTask, tasksForDate } from "../src/planner.js";

test("createTask normalizes required planning fields", () => {
  const task = createTask({
    title: "  Write launch checklist  ",
    date: "2026-06-01",
    time: "13:30",
    durationMinutes: 999,
    priority: "urgent"
  });

  assert.equal(task.title, "Write launch checklist");
  assert.equal(task.durationMinutes, 480);
  assert.equal(task.priority, "medium");
  assert.equal(task.date, "2026-06-01");
});

test("tasksForDate filters and sorts the selected day", () => {
  const tasks = [
    createTask({ title: "Late", date: "2026-06-01", time: "17:00", priority: "low" }),
    createTask({ title: "Other day", date: "2026-06-02", time: "09:00" }),
    createTask({ title: "Early", date: "2026-06-01", time: "08:00", priority: "high" })
  ];

  assert.deepEqual(
    tasksForDate(tasks, "2026-06-01").map((task) => task.title),
    ["Early", "Late"]
  );
});

test("buildRoutine marks completed routine items for the active day only", () => {
  const routine = buildRoutine("2026-06-01", {
    "2026-06-01:deep-work": true,
    "2026-06-02:deep-work": true
  });

  assert.equal(routine.find((item) => item.id === "deep-work").done, true);
  assert.equal(routine.find((item) => item.id === "admin").done, false);
});

test("completionSummary combines tasks and routine progress", () => {
  const summary = completionSummary([{ done: true }, { done: false }], [{ done: true }, { done: true }]);

  assert.deepEqual(summary, { done: 3, total: 4, percent: 75 });
});

test("createCalendarFile exports tasks as escaped ICS events", () => {
  const task = createTask({
    id: "task-1",
    title: "Plan, review; ship",
    date: "2026-06-01",
    time: "09:00",
    durationMinutes: 45,
    notes: "Line one\nLine two"
  });
  const calendar = createCalendarFile([task]);

  assert.match(calendar, /BEGIN:VCALENDAR/);
  assert.match(calendar, /DTSTART:20260601T090000/);
  assert.match(calendar, /DTEND:20260601T094500/);
  assert.match(calendar, /SUMMARY:Plan\\, review\\; ship/);
  assert.match(calendar, /DESCRIPTION:Line one\\nLine two/);
});
