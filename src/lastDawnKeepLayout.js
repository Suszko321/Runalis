import {TILE} from './data.js';
import {ACT1_LANDMARKS} from './overworldUtils.js';

export const KEEP_ENTRANCE_ID = 'emberVeilLairEntrance';
export const KEEP_DESCENT = [0,14];
const hall = {x:-8,y:8,w:17,h:9};
const court = {x:-14,y:0,w:30,h:21};
export const LAST_DAWN_KEEP = {hall,court};

// The ward widens around the ritual court, then steps back into the bedrock.
// Spans, walls and roofs all use tiles relative to the same landmark.
export const KEEP_COURT_BANDS = [
  [-9,0,19,2], [-12,2,24,2], [-14,4,30,7],
  [-14,11,28,4], [-11,15,25,3], [-9,18,20,3]
];
export const KEEP_CURTAIN = [
  [-9,0,7,2], [3,0,7,2],
  [-12,2,4,1], [9,2,3,1], [-12,3,1,1], [11,3,1,1],
  [-14,4,3,1], [11,4,5,1], [-14,5,1,9], [15,5,1,5],
  [13,10,3,1], [13,11,1,6], [-14,14,4,1], [-11,15,1,2],
  [-11,17,3,1], [10,17,4,1], [-9,18,1,2], [10,18,1,2], [-9,20,20,1]
];
export const KEEP_HALL_AREAS = [
  [-4,8,9,3], [-8,11,17,3], [-5,14,11,3]
];
export const KEEP_HALL_WALLS = [
  [-4,8,3,1], [2,8,3,1], [-4,9,1,2], [4,9,1,2],
  [-8,11,5,1], [4,11,5,1], [-8,12,1,1], [8,12,1,1],
  [-8,13,4,1], [5,13,4,1], [-5,14,1,2], [5,14,1,2], [-5,16,11,1]
];
export const KEEP_BUTTRESSES = [
  [-8,11,2,1], [7,11,2,1], [-5,15,1,2], [5,15,1,2]
];
export const KEEP_PIERS = [[-2,10], [2,10], [-2,12], [2,12]];
export const KEEP_RELIQUARIES = [[-10,6], [11,6]];
export const KEEP_BLOCKERS = [...KEEP_CURTAIN,...KEEP_HALL_WALLS,...KEEP_BUTTRESSES,
  ...[...KEEP_PIERS,...KEEP_RELIQUARIES].map(([x,y])=>[x,y,1,1])];

export function keepPoint(x,y){
  const [tx,ty]=ACT1_LANDMARKS.demonCultLair;
  return {x:(tx+x+.5)*TILE,y:(ty+y+.5)*TILE};
}

export function keepRect({x,y,w,h}){
  const [tx,ty]=ACT1_LANDMARKS.demonCultLair;
  return {x:tx+x,y:ty+y,w,h};
}

export function insideKeepBounds(x,y,room){
  return x>=room.x*TILE&&x<(room.x+room.w)*TILE&&y>=room.y*TILE&&y<(room.y+room.h)*TILE;
}

const hallRooms=KEEP_HALL_AREAS.map(([x,y,w,h])=>keepRect({x,y,w,h}));
export function insideKeepHall(x,y){
  return hallRooms.some(room=>insideKeepBounds(x,y,room));
}
