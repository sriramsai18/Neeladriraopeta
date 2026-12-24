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

function hasWebGL() {
  try {
    return Boolean(document.createElement('canvas').getContext('webgl2'))
  } catch {
    return false
  }
}
const NoScene = () => <p className="no-scene">The 3D village needs WebGL 2, which this browser has turned off. Turn on hardware acceleration, or open the page in a recent Chrome, Edge, Firefox or Safari.</p>

class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? <NoScene /> : this.props.children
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
        ) : <NoScene />}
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
