import { FRIENDS } from '../config/friends.js'
import { useSyncExternalStore } from 'react'
import landmarkConfig from '../config/landmarks.json'
import { LIGHTING } from '../config/lighting.js'

const SAVED = 'sankranti-village:landmarks'

function loadLandmarks() {
  try {
    const edits = JSON.parse(localStorage.getItem(SAVED)) ?? {}
    // Only pins can be moved now. Names and notes changed in an earlier version are ignored, so everyone reads the same text.
    return landmarkConfig.landmarks.map((l) => {
      const { name, note, ...moved } = edits[l.id] ?? {}
      return { ...l, ...moved }
    })
  } catch {
    return landmarkConfig.landmarks
  }
}

const MUTED = 'sankranti-village:muted'
function savedMute() {
  try {
    return localStorage.getItem(MUTED) === 'yes'
  } catch {
    return false
  }
}

let state = {
  light: 'day',
  view: { id: 'overview', at: 0 },
  entered: false, // the opening screen is still up
  drawerOpen: false,
  stopsOpen: false,
  playing: false, // the tour is running by itself
  muted: savedMute(),
  grid: false, // the survey grid laid over the ground
  landmarks: loadLandmarks(),
  selected: null,
  moving: null,
  tourStop: 0, // the stop named in the caption
  atStop: null, // the stop of the village tour the camera is standing at, or null on the way
  atPlace: null, // on any other tour, the id of the place it is standing at
  notice: null,
  mode: 'tour', // 'tour': scrolling travels. 'explore': scrolling and one finger move the map.
  route: null, // the tour followed instead of the village tour: a key of ROUTES, or 'friends'
  resume: null, // the route to pick up again after exploring
}
const listeners = new Set()

export const getState = () => state
export function setState(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) }
  listeners.forEach((fn) => fn())
}
const subscribe = (fn) => (listeners.add(fn), () => listeners.delete(fn))
export const useStore = (selector) => useSyncExternalStore(subscribe, () => selector(state))


/** A short message beside the buttons at the top right. */
export const say = (text) => setState((s) => ({ notice: { text, at: (s.notice?.at ?? 0) + 1 } }))

const MOODS = Object.keys(LIGHTING)
export const nextLight = () => {
  const light = MOODS[(MOODS.indexOf(state.light) + 1) % MOODS.length]
  setState({ light })
  say(LIGHTING[light].label)
}

export const toggleGrid = () => {
  setState((s) => ({ grid: !s.grid }))
  say(state.grid ? 'Grid on' : 'Grid off')
}

/** Look straight down on the village, or go back to the view before. */
export const toggleOverhead = () => {
  const down = state.view.id !== 'plan'
  setState((s) => ({ playing: false, stopsOpen: false, view: next(s, down ? 'plan' : 'angled') }))
  say(down ? 'Looking straight down' : 'Angled view')
}

const next = (s, id) => ({ id, at: s.view.at + 1 })
const small = () => window.innerWidth <= 760 || window.innerHeight <= 500

/** Go to a stop or place. Whatever was chosen before is let go, so its card does not come along. */
export const goTo = (id) => setState((s) => ({ selected: null, route: null, resume: null, playing: false, stopsOpen: false, view: next(s, id) }))
export const goToStop = (index) => goTo(`stop:${index}`)
export const setMode = (mode) =>
  setState((s) => (s.mode === mode ? {} : { mode, playing: false, selected: mode === 'tour' ? null : s.selected, route: mode === 'tour' ? s.resume : null, resume: mode === 'tour' ? null : s.route }))

/** Follow a route by the Sivalayam, or leave it. Following is part of the tour, so it also ends free exploring. */
export const toggleRoute = (route) =>
  setState((s) => (s.route === route ? { route: null, playing: false } : { route, resume: null, mode: 'tour', selected: null, moving: null, tourStop: 0, playing: false, stopsOpen: false, view: next(s, `route:${route}`) }))

/** Go to a stop of the Friends Houses Tour, and run the tour on from there if playing is true. */
export const goToFriend = (index = 0, playing = false) =>
  setState((s) => ({
    route: 'friends', resume: null, mode: 'tour', selected: null, moving: null, tourStop: index, playing, stopsOpen: false,
    drawerOpen: s.drawerOpen && !playing && !small(), view: next(s, `at:friends:${index}`),
  }))

/** Standing at the last house of the friends tour, where nothing is left of it to play. */
export const friendsOver = (s) => s.route === 'friends' && s.atPlace === FRIENDS.at(-1).landmark

/** Run the tour like a film. Any scroll, drag or tap takes over again. After the friends tour, the village tour plays from its start. */
export const setPlaying = (playing) =>
  setState((s) => (playing ? {
    ...(friendsOver(s) && { tourStop: 0, view: next(s, 'stop:0') }),
    playing: true, mode: 'tour', route: friendsOver(s) ? null : s.mode === 'tour' ? s.route : s.resume,
    resume: null, selected: null, moving: null, stopsOpen: false, drawerOpen: false,
  } : { playing: false }))

export function setMuted(muted) {
  setState({ muted })
  try {
    localStorage.setItem(MUTED, muted ? 'yes' : 'no')
  } catch {
    /* the choice lasts until the page closes */
  }
}

/** Start or stop moving a pin. Starting looks straight down, so a click lands where it seems to. */
export const toggleMoving = (id) =>
  setState((s) => (s.moving === id ? { moving: null } : { moving: id, route: null, playing: false, view: next(s, `above:${id}`), drawerOpen: s.drawerOpen && !small() }))

// My house and my friends' houses greet visitors with a card, so choosing one does not throw the panel open as well.
const CARDS = new Set(landmarkConfig.landmarks.filter((l) => l.profile || l.friend).map((l) => l.id))
export const hasCard = (id) => CARDS.has(id)

export const selectLandmark = (id, fly = false) =>
  setState((s) => ({
    selected: id, moving: null, playing: false, stopsOpen: false,
    route: fly && id !== 'shivalayam' ? null : s.route,
    drawerOpen: hasCard(id) ? s.drawerOpen && !small() : id ? true : s.drawerOpen,
    view: fly && id ? next(s, `landmark:${id}`) : s.view,
  }))

export function updateLandmark(id, patch) {
  setState((s) => ({ landmarks: s.landmarks.map((l) => (l.id === id ? { ...l, ...patch } : l)) }))
  try {
    const edits = JSON.parse(localStorage.getItem(SAVED)) ?? {}
    localStorage.setItem(SAVED, JSON.stringify({ ...edits, [id]: { ...edits[id], ...patch } }))
  } catch {
    /* private browsing: the edit lasts until the page closes */
  }
}
