export function getDifficultyFromStats(stats) {
  if (stats.overdue > 0 || stats.open >= 10) {
    return 'alta';
  }

  if (stats.open <= 3 && stats.completionRate >= 70) {
    return 'baja';
  }

  return 'normal';
}
