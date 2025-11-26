
import { useRef, useState, useEffect, useCallback } from 'react';

interface UseAutoScrollOptions {
  threshold?: number;
  initialValue?: boolean;
}

export function useAutoScroll({ threshold = 150, initialValue = true }: UseAutoScrollOptions = {}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [autoScrollEnabled, setAutoScrollEnabled] = useState<boolean>(initialValue);
  const [showScrollButton, setShowScrollButton] = useState<boolean>(false);

  const scrollToBottom = useCallback(() => {
    if (scrollRef.current) {
      const element = scrollRef.current;
      
      // Use smooth scrolling
      element.scrollTo({
        top: element.scrollHeight,
        behavior: 'smooth'
      });
    }
  }, []);

  const handleScroll = useCallback(() => {
    if (!scrollRef.current) return;
    
    const { scrollTop, scrollHeight, clientHeight } = scrollRef.current;
    const distanceFromBottom = scrollHeight - scrollTop - clientHeight;
    
    // If user scrolls up, disable auto scroll
    if (distanceFromBottom > threshold) {
      setAutoScrollEnabled(false);
      setShowScrollButton(true);
    } else {
      setShowScrollButton(false);
      // Only re-enable autoScroll when user is exactly at the bottom
      if (distanceFromBottom < 10) {
        setAutoScrollEnabled(true);
      }
    }
  }, [threshold]);

  const enableAutoScroll = useCallback(() => {
    setAutoScrollEnabled(true);
    scrollToBottom();
  }, [scrollToBottom]);

  useEffect(() => {
    const element = scrollRef.current;
    if (element) {
      element.addEventListener('scroll', handleScroll);
      return () => element.removeEventListener('scroll', handleScroll);
    }
  }, [handleScroll]);

  return {
    scrollRef,
    autoScrollEnabled,
    showScrollButton,
    scrollToBottom,
    enableAutoScroll
  };
}
