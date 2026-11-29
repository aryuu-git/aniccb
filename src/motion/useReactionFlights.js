import { useCallback, useEffect, useReducer } from 'react';
import {
  advanceReactions,
  createReactionQueue,
  nextReactionWake,
  receiveReaction,
} from './reactionQueue.js';

function reduce(queue, action) {
  if (action.type === 'clear') return createReactionQueue(queue.launchGap);
  if (action.type === 'receive')
    return receiveReaction(queue, action.item, action.now);
  return advanceReactions(queue, action.now);
}

export function useReactionFlights(launchGap) {
  const [queue, dispatch] = useReducer(reduce, launchGap, createReactionQueue);
  const receive = useCallback((item) => {
    dispatch({ type: 'receive', item, now: Date.now() });
  }, []);
  const clear = useCallback(() => dispatch({ type: 'clear' }), []);
  const wake = nextReactionWake(queue);
  useEffect(() => {
    if (!Number.isFinite(wake)) return;
    const timer = setTimeout(
      () => dispatch({ type: 'wake', now: Date.now() }),
      Math.max(1, wake - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [wake, queue]);
  return {
    lines: queue.active,
    receive,
    clear,
  };
}
