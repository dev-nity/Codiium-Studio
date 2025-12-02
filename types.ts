import React from 'react';

export interface BuilderElement {
  id: string;
  type: ElementType;
  children: BuilderElement[];
  props: ElementProps;
  locked?: boolean;
  hidden?: boolean;
}

export type ElementType = 'body' | 'section' | 'container' | 'frame' | 'heading' | 'text' | 'image' | 'button' | 'row' | 'column' | 'video' | 'input' | 'textarea' | 'icon' | 'map' | 'divider' | 'spacer' | 'progress' | 'alert' | 'badge' | 'avatar';

export interface ElementProps {
  text?: string;
  src?: string;
  href?: string;
  placeholder?: string;
  value?: number; // For progress
  alertType?: 'info' | 'success' | 'warning' | 'error'; // For alert
  badgeColor?: string; // For badge
  style?: React.CSSProperties;
  className?: string;
  [key: string]: any;
}

export interface Project {
  id: string;
  name: string;
  thumbnail?: string;
  updatedAt: Date;
  pages: Page[];
  uid?: string; // Optional for compatibility
}

export interface Page {
  id: string;
  name: string;
  rootElement: BuilderElement;
  slug?: string;
  meta?: {
    title?: string;
    description?: string;
  };
}

export interface User {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  isGuest?: boolean;
}

export interface AiMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export interface AlignmentGuide {
  type: 'horizontal' | 'vertical';
  position: number;
}