/// <reference lib="webworker" />
import { chooseMove, makeRng, type BotLevel, type MatchState } from '@ccn/engine';

self.onmessage = (e: MessageEvent<{ id: number; state: MatchState; level: BotLevel; seed: number }>) => {
  const { id, state, level, seed } = e.data;
  self.postMessage({ id, pieceId: chooseMove(state, level, makeRng(seed)) });
};
