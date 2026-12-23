import { FESTIVAL } from '../lib/geo.js'
import { VIEWS } from './views.js'

const [fx, fz] = FESTIVAL
// The scroll tour, in order. position and target are [x, y, z] in metres: x east, y up, z south.
// via lists the points the camera passes on its way in to a stop, so it follows the lane instead of cutting across roofs.
// room is how far an upright phone may step back to fit the view in (1.3 if not given: houses stand close behind).
// aside turns an upright phone's view that many metres west, to centre something that a wide screen shows off to the left.
// route offers a side trip from that stop; it starts only if the visitor picks it.
export const TOUR = [
  { name: 'Overview', room: 1.9, ...VIEWS.overview },
  { name: 'Highway Entry', landmark: 'highway-entry', route: 'highway', position: [0, 27, 330], target: [19, 2, 246] },
  {
    name: 'Bhageeratha Bomma', landmark: 'bhageeratha', position: [25.5, 7.5, 281], target: [12, 3.6, 262.5],
    via: [{ position: [16, 17, 306], target: [15, 3, 256] }],
  },
  {
    name: 'Sri Kodhanda Ramalayam & Sri Venkateswara Swami Temple', landmark: 'ramalayam', ...VIEWS.temple,
    via: [{ position: [19.5, 10, 258], target: [18.5, 4, 214] }, { position: [18.6, 8.5, 172], target: [18, 4, 128] }],
  },
  {
    name: 'Sri Krishnalayam', landmark: 'krishnalayam', position: [15, 14, -64], target: [43, 5, -49],
    via: [{ position: [14.5, 10, 26], target: [12, 5, -14] }, { position: [10.5, 11, -24], target: [14, 5, -56] }],
  },
  {
    name: 'KV MALLESWARA RAO HOUSE', landmark: 'my-house', route: 'house', room: 1.75, aside: 9.5, position: [7, 18.5, -62], target: [25.5, 0.5, -102],
    via: [{ position: [10, 15.5, -58], target: [17, 3, -90] }],
  },
  {
    name: 'Pushkar Lift Canal Bridge', landmark: 'pushkar-bridge', room: 1.6, position: [-106, 16, -128], target: [-141, 1, -177],
    via: [
      { position: [3, 17, -98], target: [-5, 3, -140] }, { position: [-9, 13, -142], target: [-10, 2, -190] },
      { position: [2, 14, -188], target: [-44, 2, -196] }, { position: [-34, 13, -188], target: [-92, 1, -176] }, { position: [-78, 14, -163], target: [-126, 1, -160] },
    ],
  },
  {
    name: 'Kodi Pandhalu and Sankranti celebrations', landmark: 'arena', room: 1.8, position: [fx - 41, 38, fz + 64], target: [fx + 2, 2, fz - 6],
    via: [{ position: [-126, 14, -142], target: [-141, 1, -198] }],
  },
]

/** Side trips by the Sivalayam. from is [east, south] and the way to the temple follows the lanes; path gives a way by hand.
 *  position and target are the opening view, and back is the tour stop to return to. */
export const ROUTES = {
  house: { name: 'House to Sivalayam and celebrations', short: 'From house', offer: 'Route to Sivalayam', from: [17.4, -99.2], back: 5, position: [9.5, 19, -70], target: [3, 1, -122] },
  highway: { name: 'Highway to Sivalayam and celebrations', short: 'From highway', offer: 'Straight road to Sivalayam', from: [381.8, 149], back: 1, position: [390, 23, 205], target: [380, 2, 122] },
  // The way on from the temple: along the canal track and over the Pushkar Lift Canal Bridge. The two above carry on into it.
  celebrations: {
    name: 'Sivalayam to celebrations', short: 'To the celebrations', back: TOUR.length - 1, end: TOUR[TOUR.length - 1], position: [384, 22, -300], target: [337, 8, -280],
    path: [[352.6, -276], [358.8, -276], [356.5, -300.7], [259.3, -287], [122.6, -259.6], [22.3, -220.4], [-39.9, -196.6], [-86.9, -179.1], [-111.9, -163.1], [-124.9, -152.6], [-132.3, -156.6], [-138.5, -170.3], [-146.9, -188.5], [-144.4, -195.6], [-133.9, -196.9]],
  },
}
export const SIVALAYAM = { name: 'Sivalayam', position: [378, 21, -238], target: [337, 8.5, -276] }
