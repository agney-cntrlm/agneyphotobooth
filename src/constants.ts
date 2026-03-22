export type Filter = {
  id: string;
  name: string;
  css: string;
};

export type Frame = {
  id: string;
  name: string;
  className: string;
  overlay?: string; // URL or SVG
};

export const FILTERS: Filter[] = [
  { id: 'none', name: 'Original', css: 'none' },
  { id: 'grayscale', name: 'Noir', css: 'grayscale(100%)' },
  { id: 'sepia', name: 'Vintage', css: 'sepia(100%)' },
  { id: 'contrast', name: 'High Contrast', css: 'contrast(150%) brightness(110%)' },
  { id: 'invert', name: 'Negative', css: 'invert(100%)' },
  { id: 'hue-rotate', name: 'Psychedelic', css: 'hue-rotate(90deg)' },
  { id: 'saturate', name: 'Vivid', css: 'saturate(200%)' },
  { id: 'blur', name: 'Dreamy', css: 'blur(2px) saturate(150%)' },
  { id: 'shadows', name: 'Deep Shadows', css: 'contrast(180%) brightness(80%) grayscale(20%)' },
  { id: 'bright', name: 'Low Light Boost', css: 'brightness(140%) contrast(110%) saturate(120%)' },
];

export const FRAMES: Frame[] = [
  { id: 'none', name: 'No Frame', className: '' },
  { id: 'minimal', name: 'Minimal', className: 'border-8 border-white' },
  { id: 'polaroid', name: 'Polaroid', className: 'border-[20px] border-white border-b-[60px] shadow-xl' },
  { id: 'neon', name: 'Neon', className: 'border-4 border-brand-accent shadow-[0_0_15px_rgba(0,255,0,0.5)]' },
  { id: 'thick-black', name: 'Classic', className: 'border-[16px] border-black' },
  { id: 'brutal', name: 'Brutal', className: 'border-4 border-white outline outline-4 outline-black' },
  { id: 'cntrl-m', name: 'CNtrl M', className: 'border-4 border-white' },
];
