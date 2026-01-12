
export enum Priority {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH'
}

export type Language = 'bn' | 'en' | 'zh';

export interface SubTask {
  id: string;
  text: string;
  completed: boolean;
}

export interface Task {
  id: string;
  name: string;
  category: string;
  priority: Priority;
  subTasks: SubTask[];
  aiTips: string;
  motivation?: string;
  deadline?: string;
  reminder?: string;
  completed: boolean;
  createdAt: number;
}

export interface Note {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  pinned: boolean;
  color: string;
}

export interface CalendarEvent {
  id: string;
  date: string;
  time: string;
  title: string;
  type: 'personal' | 'birthday' | 'special' | 'worldwide';
  priority: Priority;
  notificationEnabled: boolean;
}

export interface ThemeConfig {
  id: string;
  name: string;
  background: string;
  accent: string;
  isDark: boolean;
}

export interface Alarm {
  id: string;
  time: string;
  label: string;
  active: boolean;
  ringtone: string;
  repeat: string[];
}
