import { useLayoutEffect, useRef } from 'react';

const compactRail = '(max-width: 640px)';
const reduceMotion = '(prefers-reduced-motion: reduce)';

export function closestRailItem(midpoint, centers) {
  let nearest = -1;
  let distance = Infinity;
  centers.forEach((center, index) => {
    const difference = Math.abs(center - midpoint);
    if (difference < distance) {
      nearest = index;
      distance = difference;
    }
  });
  return nearest;
}

export function useMascotRail(selectedIndex, choose) {
  const viewport = useRef(null);
  const buttons = useRef([]);
  const selected = useRef(selectedIndex);
  const programmatic = useRef(false);
  const timer = useRef(null);
  selected.current = selectedIndex;

  function center(index, behavior) {
    const rail = viewport.current;
    const button = buttons.current[index];
    if (!rail || !button) return;
    const bounds = rail.getBoundingClientRect();
    const item = button.getBoundingClientRect();
    const compact = matchMedia(compactRail).matches;
    const distance =
      item.left + item.width / 2 - (bounds.left + bounds.width / 2);
    if (!compact && item.left >= bounds.left && item.right <= bounds.right)
      return;
    if (Math.abs(distance) < 1) return;
    programmatic.current = true;
    rail.scrollBy({ left: distance, behavior });
  }

  useLayoutEffect(() => {
    const rail = viewport.current;
    if (!rail) return;
    center(selected.current, 'instant');
    const observer = new ResizeObserver(() =>
      center(selected.current, 'instant'),
    );
    observer.observe(rail);
    return () => {
      observer.disconnect();
      clearTimeout(timer.current);
    };
  }, []);

  function jump(index, focus = false) {
    choose(index);
    if (focus) buttons.current[index]?.focus({ preventScroll: true });
    center(index, matchMedia(reduceMotion).matches ? 'instant' : 'smooth');
  }

  function settle() {
    clearTimeout(timer.current);
    if (programmatic.current) {
      programmatic.current = false;
      return;
    }
    const rail = viewport.current;
    if (!rail || !matchMedia(compactRail).matches) return;
    const bounds = rail.getBoundingClientRect();
    const centers = buttons.current.map((button) => {
      const item = button?.getBoundingClientRect();
      return item ? item.left + item.width / 2 : Infinity;
    });
    const index = closestRailItem(bounds.left + bounds.width / 2, centers);
    if (index >= 0 && index !== selected.current) choose(index);
  }

  function onScroll() {
    clearTimeout(timer.current);
    timer.current = setTimeout(settle, 160);
  }

  function manualScroll() {
    programmatic.current = false;
  }

  return { viewport, buttons, jump, onScroll, manualScroll };
}
