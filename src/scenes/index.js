import airport from './airport.js';
import bus from './bus.js';
import calltaxi from './calltaxi.js';
import rental from './rental.js';
import museum from './museum.js';
import art from './art.js';
import marathon from './marathon.js';
import festival from './festival.js';
import beach from './beach.js';
import seongsan from './tours/seongsan.js';
import falls from './tours/falls.js';
import cave from './tours/cave.js';
import sky from './tours/sky.js';
import park from './tours/park.js';
import water from './tours/water.js';
/** 앞의 아홉 곳은 차례로 이어지는 여행, 그 뒤는 지도에서 골라 가는 관광지 */
export const MAIN = 9;
export default [airport, bus, calltaxi, rental, museum, art, marathon, festival, beach, seongsan, falls, cave, sky, park, water];
