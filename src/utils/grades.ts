import { SubjectMark } from '../types';

export function getIcseGrade(score: number): string {
  if (score >= 90) return 'A1';
  if (score >= 80) return 'A2';
  if (score >= 70) return 'B1';
  if (score >= 60) return 'B2';
  if (score >= 50) return 'C';
  return 'D';
}

export function calculateExamSummary(subjects: SubjectMark[]) {
  const total = subjects.reduce((sum, s) => sum + (Number(s.score) || 0), 0);
  const maxTotal = subjects.reduce((sum, s) => sum + (Number(s.maxScore) || 100), 0);
  const percentage = maxTotal > 0 ? (total / maxTotal) * 100 : 0;
  return {
    total,
    maxTotal,
    percentage: Number(percentage.toFixed(1)),
    grade: getIcseGrade(percentage),
  };
}
