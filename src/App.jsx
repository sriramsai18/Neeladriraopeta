import { Component, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import Scene from './scene/Scene.jsx'
import Drawer from './ui/Drawer.jsx'
import FriendCard from './ui/FriendCard.jsx'
import Hud from './ui/Hud.jsx'
import IdCard from './ui/IdCard.jsx'
import Splash from './ui/Splash.jsx'
import Tools from './ui/Tools.jsx'
import { VIEWS } from './config/views.js'
import { toggleMoving, useStore } from './lib/store.js'

/** Ask the browser for a WebGL 2 drawing surface, then hand it straight back so the village has the graphics card to itself. */
function hasWebGL() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return Boolean(gl)
  } catch {
    return false
  }
}

const Reload = () => (
  <button type="button" onClick={() => location.reload()} style={{ display: 'block', minHeight: 44, marginTop: 14, padding: '0 18px', border: 0, borderRadius: 6, background: '#f4b400', color: '#1b2350', font: 'inherit', fontWeight: 600, cursor: 'pointer' }}>Try again</button>
)

/** The browser gives no 3D graphics at all. Nothing on this site can change that, so say what the visitor can do. */
const NoWebGL = () => (
  <div className="no-scene">
    This browser is not giving the page any 3D graphics (WebGL 2). Turn on graphics or hardware acceleration in the browser's settings, close the browser completely and open it again. If every browser on this device shows this, restart the device and update its graphics driver.
    <Reload />
  </div>
)

/** The 3D scene itself broke. This is a fault in the site, not in the visitor's settings, so it shows the error. */
class SceneBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="no-scene">
        The 3D village stopped because of an error on this page. Your browser's settings are fine.
        <code style={{ display: 'block', marginTop: 10, fontSize: '0.85em', overflowWrap: 'anywhere' }}>{String(this.state.error?.message ?? this.state.error)}</code>
        <Reload />
      </div>
    )
  }
}

const phone = window.matchMedia('(pointer: coarse)').matches

export default function App() {
  const [supported] = useState(hasWebGL)
  const entered = useStore((s) => s.entered)
  const playing = useStore((s) => s.playing)
  const moving = useStore((s) => s.landmarks.find((l) => l.id === s.moving))
  const drawerOpen = useStore((s) => s.drawerOpen)
  return (
    <div className="app" data-moving={Boolean(moving)} data-drawer={drawerOpen} data-playing={playing}>
      <main inert={!entered}>
        {supported ? (
          <SceneBoundary>
            <div className="stage">
              <Canvas shadows dpr={[1, phone ? 1.5 : 1.75]} camera={{ position: VIEWS.overview.position, fov: 42, near: 1, far: 7000 }} aria-label="3D model of the village">
                <Scene />
              </Canvas>
            </div>
          </SceneBoundary>
        ) : <NoWebGL />}
        <header className="title">
          <h1>Neeladriraopeta at Sankranti</h1>
          <p lang="te">నీలాద్రిరావుపేట సంక్రాంతి</p>
        </header>
        {supported && <Hud />}
        <IdCard />
        <FriendCard />
        {moving && (
          <p className="moving" role="status">
            {phone ? 'Tap' : 'Click'} the ground where {moving.name} stands.
            <button type="button" onClick={() => toggleMoving(moving.id)}>Cancel</button>
          </p>
        )}
        <Drawer />
        {supported && <Tools />}
      </main>
      <Splash />
    </div>
  )
}