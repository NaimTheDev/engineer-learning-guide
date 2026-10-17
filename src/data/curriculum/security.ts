import type { Lesson } from '../types';
import { security01to04 } from './security-01-04';
import { security05to08 } from './security-05-08';

/** Track G: an optional Application Security module alongside the 52 weeks. */
export const SECURITY_TRACK: readonly Lesson[] = [...security01to04, ...security05to08].sort((a, b) => a.week - b.week);
