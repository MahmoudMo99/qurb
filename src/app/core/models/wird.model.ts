export type WirdTaskType = 'counter' | 'check';

export type WirdTaskCategory = 'prayer' | 'rawatib' | 'wird';

export interface WirdTask {
  id: string;
  title: string;
  description: string;
  category: WirdTaskCategory;
  type: WirdTaskType;
  target: number;
  unit: string;
  order: number;
  route?: string;
  queryParams?: Record<string, string>;
  actionLabel?: string;
}

export interface WirdProgress {
  taskId: string;
  value: number;
  updatedAt: string;
}

export interface WirdTaskView extends WirdTask {
  value: number;
  extraValue: number;
  isCompleted: boolean;
  progressPercentage: number;
}
