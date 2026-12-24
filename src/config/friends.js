import { TOUR } from './tour.js'

// The Friends Houses Tour. Names, bios and photos are in landmarks.json, under "friend".
// position and target are the view at each stop, [x, y, z] in metres: x east, y up, z south.
// path lists the points the camera flies through on its way in from the stop before. The reverse tour flies them backwards.
const home = TOUR.find((stop) => stop.landmark === 'my-house')

export const FRIENDS = [
  { name: 'SRINIVAS HOUSE', landmark: 'srinivas-house', room: 1.7, position: [633, 14, 59], target: [605, 2.5, 73] },
  { name: 'SRINU HOUSE', landmark: 'srinu-house', room: 1.6, position: [627, 12.5, 104], target: [603.5, 2.5, 84], path: [[640, 16, 82]] },
  { ...home, name: 'KV MALLESWARA RAO HOUSE (MY HOUSE)', route: undefined, via: undefined, path: [[590, 40, 118], [500, 88, 120], [370, 118, 95], [220, 112, 50], [100, 80, 0], [36, 42, -36]] },
  { name: 'SAI GANESH HOUSE', landmark: 'sai-ganesh-house', room: 1.6, position: [6, 15, 104], target: [27, 3.5, 79], path: [[7, 21, -42], [9, 16, 0], [10, 14, 45], [7, 14.5, 84]] },
  { name: 'SURYA HOUSE', landmark: 'surya-house', room: 1.6, position: [-130, 14, 126], target: [-153, 3.5, 107], path: [[-4, 20, 114], [-50, 21, 120], [-100, 19, 124]] },
  { name: 'NAGA SAI (NAKKA SAI) HOUSE', landmark: 'nakka-sai-house', room: 1.6, position: [-88, 16, 230], target: [-112, 2.5, 252.5], path: [[-120, 21, 152], [-104, 21, 190]] },
]

export const FRIENDS_TOURS = {
  friends: { name: 'Friends houses', short: 'Forward', back: 0, other: 'friends-back' },
  'friends-back': { name: 'Friends houses in reverse', short: 'Reverse', back: 0, other: 'friends' },
}

// What stands around the friends' houses, read from the same two maps.
// Houses: x, z, width, depth, rotation, roof (0 concrete, 1 tile, 2 sheet), storeys, roof colour.
export const NEIGHBOURS = [
  [602, 38.5, 7.5, 7, 1.57, 0, 1, 'a9a295'], [603, 48.3, 9, 8, 1.57, 0, 1, 'b3ab9c'], [604, 61, 12, 10, 1.57, 0, 1, '9d978c'],
  [603.3, 94.2, 8, 8, 1.57, 0, 1, 'a39c90'], [603.5, 110.5, 9, 8.5, 1.57, 0, 1, '9f988d'], [620, 112, 8, 12, 3.14, 0, 1, 'c9c2b2'],
  [-111, 239, 15.5, 9.5, 0, 0, 1, 'cfc8b6'],
]
export const LANES = [
  { points: [[626, 16], [629, 56], [631, 75], [630, 100], [629, 125]], width: 5 },
  { points: [[-141, 250], [-120, 248.2], [-102, 247.2], [-86.3, 248.6]], width: 4 },
  { points: [[-86.3, 226], [-86.3, 292]], width: 3 },
]
export const PADDY = [[569, 12], [596.5, 12], [597.5, 118], [569, 121]]
export const SWEPT = [[[598, 26], [634, 26], [636, 122], [598, 124]], [[-121, 249.5], [-89, 249.5], [-89, 267], [-121, 267]]]
// Trees: x, z, kind (0 palm, 1 broadleaf), size.
export const TREES = [
  [617, 52, 0, 1], [622, 45, 0, 0.9], [615, 58, 1, 0.8], [640, 58, 1, 1.1], [646, 78, 1, 1.2], [643, 96, 1, 1], [650, 40, 0, 1], [641, 112, 0, 1],
  [566, 30, 0, 1], [565, 52, 0, 1.1], [566, 76, 0, 0.95], [565, 98, 0, 1.05],
  [-97, 254, 1, 0.8], [-92.5, 259, 1, 0.9], [-98, 263, 0, 0.9], [-91.5, 265.5, 0, 0.8],
]
export const CLEARINGS = [[606, 70, 58], [-146, 123, 9]] // x, z and radius kept free of other trees, so the houses can be seen
