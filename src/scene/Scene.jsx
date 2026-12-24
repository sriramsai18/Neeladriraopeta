import Ambience from './Ambience.jsx'
import Blueprint from './Blueprint.jsx'
import CameraRig from './CameraRig.jsx'
import FestivalGround from './festival/FestivalGround.jsx'
import FriendsHouses from './FriendsHouses.jsx'
import Ground from './Ground.jsx'
import Highway from './Highway.jsx'
import Houses from './Houses.jsx'
import Landmarks from './Landmarks.jsx'
import Lighting from './Lighting.jsx'
import CrowdLayer from './CrowdLayer.jsx'
import OpenPlot from './OpenPlot.jsx'
import StreetLamps from './StreetLamps.jsx'
import Trees from './Trees.jsx'
import Waterways from './Waterways.jsx'

export default function Scene() {
  return (
    <>
      <Lighting />
      <CameraRig />
      <Ground />
      <Waterways />
      <Highway />
      <Blueprint />
      <OpenPlot />
      <Houses />
      <FriendsHouses />
      <Trees />
      <StreetLamps />
      <Landmarks />
      <FestivalGround />
      <CrowdLayer />
      <Ambience />
    </>
  )
}
