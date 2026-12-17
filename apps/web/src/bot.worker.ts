/// <reference lib="webworker" />
import { chooseAction, makeRng, type BotLevel, type MatchState } from '@ccn/engine';

self.onmessage = (e: MessageEvent<{ id: number; state: MatchState; level: BotLevel; seed: number }>) => {
  const { id, state, level, seed } = e.data;
  self.postMessage({ id, action: chooseAction(state, level, makeRng(seed)) });
};
