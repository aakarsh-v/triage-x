
export enum UrgencyLevel {
  CRITICAL = 'CRITICAL', 
  URGENT = 'URGENT',     
  HIGH = 'HIGH',         
  MODERATE = 'MODERATE', 
  ROUTINE = 'ROUTINE'    
}

export type BookingType = 'ONLINE' | 'OFFLINE';
export type CallMode = 'voice' | 'video' | 'telehealth';
export type UserRole = 'STAFF' | 'DOCTOR' | 'PATIENT';

export type ViewMode = 'staff' | 'patient' | 'history' | 'doctor' | 'auth' | 'telehealth-session';

export interface Patient {
  id: string;
  name: string;
  age: number;
  gender: string;
  preferredLanguage: string;
  symptoms: string;
  department: string; 
  arrivalTime: Date;
  urgency: UrgencyLevel;
  score: number;
  status: 'waiting' | 'in-progress' | 'completed' | 'telehealth' | 'calling';
  triageNotes: string;
  bookingType: BookingType;
  room?: string;
  isOverride?: boolean;
  clinicalFlags?: string[];
  waitMins?: number;
  isBreached?: boolean;
  appointmentTime?: string;
  doctorName?: string;
  callType?: 'voice' | 'video';
  callLanguage?: string;
}

export interface TriageResult {
  urgency: UrgencyLevel;
  score: number;
  reasoning: string;
  flags: string[];
}
