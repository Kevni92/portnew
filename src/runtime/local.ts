import { RealTimeClock } from './clock';
import { advance, createGame, dispatch } from '../sim/simulation';
import { playerId } from '../sim/model';
import type { Command, GameView } from '../sim/model';

export function startLocalGame(onChange: (state: GameView) => void) {
  const state = createGame();
  const clock = new RealTimeClock();
  let lastTime = performance.now();
  let hidden = document.hidden;
  function step(now: number): boolean {
    const elapsed = now - lastTime;
    lastTime = now;
    if (hidden) return false;
    const hours = clock.elapse(elapsed, state.clock.speed);
    if (!hours) return false;
    advance(state, hours);
    return true;
  }
  document.addEventListener('visibilitychange', () => {
    if (step(performance.now())) onChange(state);
    hidden = document.hidden;
    lastTime = performance.now();
  });
  window.setInterval(() => {
    if (document.hidden) return;
    if (step(performance.now())) onChange(state);
  }, 33);
  return {
    read: (): GameView => state,
    dispatch(command: Command) {
      const advanced = command.type === 'speed' && step(performance.now());
      const result = dispatch(state, command, playerId);
      if (advanced || result.ok) onChange(state);
      return result;
    },
  };
}
