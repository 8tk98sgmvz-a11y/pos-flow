'use client';

import { useEffect } from 'react';
import { armarFeedback } from '@/lib/feedback';

export function FeedbackBoot() {
  useEffect(() => {
    armarFeedback();
  }, []);
  return null;
}
