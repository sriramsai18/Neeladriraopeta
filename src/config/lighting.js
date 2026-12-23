// Three moods, in the order the button goes through them. Sun angles are compass bearings: in mid-January the sun sets to the west-south-west here.
export const LIGHTING = {
  day: {
    label: 'Early morning', bearing: 118, elevation: 27, sun: '#ffe7c2', sunPower: 3.5, sky: '#cfe0fa', earth: '#8f8262', fill: 1.95,
    top: '#4f90d2', middle: '#a8cdea', horizon: '#ffe3cc', fog: '#e3dfd8', fogNear: 560, fogFar: 2400, disc: '#fff7dc', glow: 0, water: '#5f9a94',
  },
  golden: {
    label: 'Golden hour', bearing: 243, elevation: 15, sun: '#ffc98c', sunPower: 4.1, sky: '#c4cde2', earth: '#a08462', fill: 1.75,
    top: '#4a6fa8', middle: '#e6c3a2', horizon: '#ffd9a0', fog: '#f0d0a2', fogNear: 560, fogFar: 2700, disc: '#fff0c0', glow: 0.35, water: '#7d8a72',
  },
  evening: {
    label: 'Evening', bearing: 118, elevation: 34, sun: '#8fa6e6', sunPower: 0.75, sky: '#5a68ad', earth: '#3b3340', fill: 0.85,
    top: '#0f1840', middle: '#2f3a78', horizon: '#c4697a', fog: '#4a406e', fogNear: 380, fogFar: 1900, disc: '#f3f0dc', glow: 1, water: '#2c3f6d',
  },
}
