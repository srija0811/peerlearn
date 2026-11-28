import { SkillItem } from '../types';

export const INITIAL_SKILLS: SkillItem[] = [
  // Programming
  { id: 'p1', name: 'Python', category: 'Programming', popular: true },
  { id: 'p2', name: 'Java', category: 'Programming', popular: true },
  { id: 'p3', name: 'C', category: 'Programming', popular: false },
  { id: 'p4', name: 'C++', category: 'Programming', popular: true },
  { id: 'p5', name: 'JavaScript', category: 'Programming', popular: true },
  { id: 'p6', name: 'TypeScript', category: 'Programming', popular: true },

  // Web Development
  { id: 'w1', name: 'HTML', category: 'Web Development', popular: true },
  { id: 'w2', name: 'CSS', category: 'Web Development', popular: true },
  { id: 'w3', name: 'React', category: 'Web Development', popular: true },
  { id: 'w4', name: 'Node.js', category: 'Web Development', popular: true },

  // Data and AI
  { id: 'd1', name: 'Machine Learning', category: 'Data and AI', popular: true },
  { id: 'd2', name: 'Data Science', category: 'Data and AI', popular: true },
  { id: 'd3', name: 'Artificial Intelligence', category: 'Data and AI', popular: true },

  // Career Skills
  { id: 'c1', name: 'Aptitude', category: 'Career Skills', popular: true },
  { id: 'c2', name: 'Interview Preparation', category: 'Career Skills', popular: true },
  { id: 'c3', name: 'Resume Building', category: 'Career Skills', popular: true },

  // Communication
  { id: 'm1', name: 'English Speaking', category: 'Communication', popular: true },
  { id: 'm2', name: 'Public Speaking', category: 'Communication', popular: false },
  { id: 'm3', name: 'Presentation Skills', category: 'Communication', popular: true },

  // Creative
  { id: 'r1', name: 'Canva', category: 'Creative', popular: true },
  { id: 'r2', name: 'Graphic Design', category: 'Creative', popular: true },
  { id: 'r3', name: 'UI/UX Design', category: 'Creative', popular: true },
  { id: 'r4', name: 'Video Editing', category: 'Creative', popular: false },

  // Cloud and DevOps
  { id: 'v1', name: 'AWS', category: 'Cloud and DevOps', popular: true },
  { id: 'v2', name: 'Docker', category: 'Cloud and DevOps', popular: true },
  { id: 'v3', name: 'Kubernetes', category: 'Cloud and DevOps', popular: false },
  { id: 'v4', name: 'Git', category: 'Cloud and DevOps', popular: true },
  { id: 'v5', name: 'GitHub', category: 'Cloud and DevOps', popular: true },
];
