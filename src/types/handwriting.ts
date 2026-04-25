export type Point = {
  x: number;
  y: number;
  p: number; // Pressure
  type: 'pen' | 'touch' | 'mouse';
  time: number;
};

export type Stroke = {
  id: string;
  points: Point[];
};

export interface HandwritingData {
  medicine: string;
  strokes: Stroke[];
  device: string;
}
