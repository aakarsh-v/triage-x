
import { UrgencyLevel, Patient } from './types';

export const URGENCY_COLORS: Record<UrgencyLevel, string> = {
  [UrgencyLevel.CRITICAL]: 'bg-red-600 text-white border-red-700',
  [UrgencyLevel.URGENT]: 'bg-orange-50 text-white border-orange-600',
  [UrgencyLevel.HIGH]: 'bg-amber-400 text-slate-900 border-amber-500',
  [UrgencyLevel.MODERATE]: 'bg-blue-500 text-white border-blue-600',
  [UrgencyLevel.ROUTINE]: 'bg-emerald-500 text-white border-emerald-600',
};

export const URGENCY_LABELS: Record<UrgencyLevel, string> = {
  [UrgencyLevel.CRITICAL]: 'Immediate (Critical)',
  [UrgencyLevel.URGENT]: 'Urgent (< 15m)',
  [UrgencyLevel.HIGH]: 'Priority (< 60m)',
  [UrgencyLevel.MODERATE]: 'Moderate (< 2h)',
  [UrgencyLevel.ROUTINE]: 'Routine',
};

// Thresholds in minutes before a notification reminder is triggered
export const WAIT_TIME_THRESHOLDS: Record<UrgencyLevel, number> = {
  [UrgencyLevel.CRITICAL]: 5,
  [UrgencyLevel.URGENT]: 15,
  [UrgencyLevel.HIGH]: 30,
  [UrgencyLevel.MODERATE]: 60,
  [UrgencyLevel.ROUTINE]: 120,
};

export const MOCK_PATIENTS: Patient[] = [
  {
    id: 'TX-1001',
    name: 'Rohan Sharma',
    age: 45,
    gender: 'Male',
    preferredLanguage: 'English',
    symptoms: 'Crushing chest pain radiating to left arm, sweating, shortness of breath.',
    department: 'Cardiology',
    arrivalTime: new Date(Date.now() - 1000 * 60 * 5),
    urgency: UrgencyLevel.CRITICAL,
    score: 95,
    status: 'waiting',
    triageNotes: 'Potential Myocardial Infarction. Immediate cardiac protocol initiated.',
    bookingType: 'OFFLINE'
  },
  {
    id: 'TX-1002',
    name: 'Anjali Gupta',
    age: 28,
    gender: 'Female',
    preferredLanguage: 'Hindi',
    symptoms: 'Slight fever and persistent dry cough for 3 days, mild fatigue.',
    department: 'General Medicine',
    arrivalTime: new Date(Date.now() - 1000 * 60 * 45),
    urgency: UrgencyLevel.ROUTINE,
    score: 20,
    status: 'waiting',
    triageNotes: 'Stable vitals. Needs COVID/Flu screen. Low priority.',
    bookingType: 'ONLINE'
  },
  {
    id: 'TX-1003',
    name: 'Vikram Singh',
    age: 62,
    gender: 'Male',
    preferredLanguage: 'English',
    symptoms: 'Difficulty breathing, severe wheezing, inability to speak full sentences.',
    department: 'Pulmonology',
    arrivalTime: new Date(Date.now() - 1000 * 60 * 12),
    urgency: UrgencyLevel.URGENT,
    score: 82,
    status: 'waiting',
    triageNotes: 'Acute asthma exacerbation. Nebulization required immediately.',
    bookingType: 'OFFLINE'
  }
];
