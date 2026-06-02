// src/utils/scoring.js
import { startOfDay, addDays, startOfMonth, format, isWeekend } from "date-fns";

/**
 * Calculates the user's performance score based on tasks and daily updates.
 *
 * @param {object[]} tasks - Array of task objects for the user.
 * @param {object[]} updates - Array of daily update objects for the user in the current month.
 * @returns {{ score: number, grade: string, breakdown: object }}
 */
export function calculateUserScore(tasks, updates) {
  // 1. Completion score: (done tasks / total tasks) * 50
  let completionScore = 0;
  if (tasks.length > 0) {
    const doneTasks = tasks.filter(t => t.status === "Done");
    completionScore = (doneTasks.length / tasks.length) * 50;
  }

  // 2. Timeliness score: (tasks done on or before PDC / total done) * 30
  let timelinessScore = 0;
  const doneTasks = tasks.filter(t => t.status === "Done");
  if (doneTasks.length > 0) {
    const timelyTasks = doneTasks.filter(t => {
      // Assuming tasks have a completedAt timestamp
      if (!t.completedAt || !t.pdc) return false;
      const completedDate = startOfDay(t.completedAt.toDate ? t.completedAt.toDate() : new Date(t.completedAt));
      const pdcDate = startOfDay(t.pdc.toDate ? t.pdc.toDate() : new Date(t.pdc));
      return completedDate <= pdcDate;
    });
    timelinessScore = (timelyTasks.length / doneTasks.length) * 30;
  }

  // 3. Consistency score: (days with dailyUpdate submitted / working days this month up to today) * 20
  let consistencyScore = 0;
  const today = new Date();
  const monthStart = startOfMonth(today);
  const totalDaysInMonth = today.getDate(); // Up to today

  let workingDays = 0;
  for (let i = 0; i < totalDaysInMonth; i++) {
    const d = addDays(monthStart, i);
    if (!isWeekend(d)) workingDays++;
  }

  if (workingDays > 0 && updates) {
    // Unique days where an update was submitted
    const uniqueUpdateDays = new Set(
      updates.map(u => {
        // u.date or u.createdAt
        const d = u.date?.toDate
          ? u.date.toDate()
          : u.date
          ? new Date(u.date)
          : u.createdAt?.toDate
          ? u.createdAt.toDate()
          : new Date();
        return format(d, 'yyyy-MM-dd');
      })
    );

    // Count how many working days had updates
    let updatesOnWorkingDays = 0;
    for (let i = 0; i < totalDaysInMonth; i++) {
      const d = addDays(monthStart, i);
      if (!isWeekend(d) && uniqueUpdateDays.has(format(d, 'yyyy-MM-dd'))) {
        updatesOnWorkingDays++;
      }
    }
    
    consistencyScore = Math.min((updatesOnWorkingDays / workingDays) * 20, 20);
  } else if (workingDays === 0) {
    consistencyScore = 20; // Default to full points if no working days yet
  }

  const totalScore = Math.round(completionScore + timelinessScore + consistencyScore);
  
  let grade = "D";
  if (totalScore >= 85) grade = "A";
  else if (totalScore >= 70) grade = "B";
  else if (totalScore >= 55) grade = "C";

  return {
    score: totalScore,
    grade,
    breakdown: {
      completion: Math.round(completionScore),
      timeliness: Math.round(timelinessScore),
      consistency: Math.round(consistencyScore)
    }
  };
}
