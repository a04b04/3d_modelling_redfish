import './style.css'

import {
  Engine,
  Scene,
  ArcRotateCamera,
  Vector3,
  HemisphericLight,
  DirectionalLight,
  MeshBuilder,
  StandardMaterial,
  Color3,
  HighlightLayer,
  ActionManager,
  ExecuteCodeAction,
  Animation,
  CubicEase,
  EasingFunction
} from '@babylonjs/core'

const canvas = document.getElementById('renderCanvas')

const engine = new Engine(canvas, true)

const scene = new Scene(engine)

const highlightLayer = new HighlightLayer('highlight', scene)

scene.clearColor = new Color3(0.08, 0.08, 0.1)


// CAMERA

const camera = new ArcRotateCamera(
  'camera',
  Math.PI / 2,
  Math.PI / 3,
  18,
  new Vector3(0, 2, 0),
  scene
)

camera.attachControl(canvas, true)

camera.lowerRadiusLimit = 5
camera.upperRadiusLimit = 30


// LIGHTING

const ambientLight = new HemisphericLight(
  'ambientLight',
  new Vector3(0, 1, 0),
  scene
)

ambientLight.intensity = 0.8

const directionalLight = new DirectionalLight(
  'directionalLight',
  new Vector3(-1, -2, -1),
  scene
)

directionalLight.position = new Vector3(10, 15, 10)
directionalLight.intensity = 0.8


// MATERIALS

const floorMaterial = new StandardMaterial('floorMaterial', scene)
floorMaterial.diffuseColor = new Color3(0.18, 0.18, 0.2)

const rackMaterial = new StandardMaterial('rackMaterial', scene)
rackMaterial.diffuseColor = new Color3(0.12, 0.12, 0.14)

const serverMaterial = new StandardMaterial('serverMaterial', scene)
serverMaterial.diffuseColor = new Color3(0.25, 0.3, 0.35)


// FLOOR

const floor = MeshBuilder.CreateGround(
  'floor',
  {
    width: 24,
    height: 18
  },
  scene
)

floor.material = floorMaterial


// SERVER

function createServer(name, x, y, z) {
  const server = MeshBuilder.CreateBox(
    name,
    {
      width: 1.8,
      height: 0.28,
      depth: 1
    },
    scene
  )

  server.position = new Vector3(x, y, z)
  server.material = serverMaterial

  server.metadata = {
    id: name,
    name: name,
    type: 'Server',
    model: 'Dell PowerEdge R6525',
    group: 'Compute',
    tags: ['GPU', 'Production'],
    memory: '512 GB'
  }

  server.actionManager = new ActionManager(scene)

  server.actionManager.registerAction(
    new ExecuteCodeAction(
      ActionManager.OnPointerOverTrigger,
      () => {
        highlightLayer.addMesh(
          server,
          new Color3(0.1, 0.6, 1)
        )

        canvas.style.cursor = 'pointer'
      }
    )
  )

  server.actionManager.registerAction(
    new ExecuteCodeAction(
      ActionManager.OnPointerOutTrigger,
      () => {
        highlightLayer.removeMesh(server)
        canvas.style.cursor = 'default'
      }
    )
  )

  server.actionManager.registerAction(
    new ExecuteCodeAction(
      ActionManager.OnPickTrigger,
      () => {
        focusOnAsset(server)
        showAssetDetails(server.metadata)
      }
    )
  )

  return server
}


// RACK

function createRack(name, x, z) {
  const rackHeight = 4
  const rackWidth = 2.2
  const rackDepth = 1.4

  const leftPost = MeshBuilder.CreateBox(
    `${name}-left`,
    {
      width: 0.15,
      height: rackHeight,
      depth: rackDepth
    },
    scene
  )

  leftPost.position = new Vector3(
    x - rackWidth / 2,
    rackHeight / 2,
    z
  )

  leftPost.material = rackMaterial


  const rightPost = MeshBuilder.CreateBox(
    `${name}-right`,
    {
      width: 0.15,
      height: rackHeight,
      depth: rackDepth
    },
    scene
  )

  rightPost.position = new Vector3(
    x + rackWidth / 2,
    rackHeight / 2,
    z
  )

  rightPost.material = rackMaterial


  const top = MeshBuilder.CreateBox(
    `${name}-top`,
    {
      width: rackWidth,
      height: 0.15,
      depth: rackDepth
    },
    scene
  )

  top.position = new Vector3(
    x,
    rackHeight,
    z
  )

  top.material = rackMaterial


  const bottom = MeshBuilder.CreateBox(
    `${name}-bottom`,
    {
      width: rackWidth,
      height: 0.15,
      depth: rackDepth
    },
    scene
  )

  bottom.position = new Vector3(
    x,
    0.1,
    z
  )

  bottom.material = rackMaterial


  // Servers inside the rack

  for (let i = 0; i < 8; i++) {
    createServer(
      `${name}-server-${i + 1}`,
      x,
      0.45 + i * 0.42,
      z
    )
  }
}


// MULTIPLE RACKS

createRack('Rack-A', -5, 0)
createRack('Rack-B', -2.5, 0)
createRack('Rack-C', 0, 0)
createRack('Rack-D', 2.5, 0)
createRack('Rack-E', 5, 0)


// SECOND ROW

createRack('Rack-F', -3.75, 4)
createRack('Rack-G', -1.25, 4)
createRack('Rack-H', 1.25, 4)
createRack('Rack-I', 3.75, 4)


// RENDER LOOP

engine.runRenderLoop(() => {
  scene.render()
})

function focusOnAsset(mesh) {
  const frameRate = 60

  const targetAnimation = new Animation(
    'cameraTargetAnimation',
    'target',
    frameRate,
    Animation.ANIMATIONTYPE_VECTOR3,
    Animation.ANIMATIONLOOPMODE_CONSTANT
  )

  targetAnimation.setKeys([
    {
      frame: 0,
      value: camera.target.clone()
    },
    {
      frame: 40,
      value: mesh.position.clone()
    }
  ])

  const radiusAnimation = new Animation(
    'cameraRadiusAnimation',
    'radius',
    frameRate,
    Animation.ANIMATIONTYPE_FLOAT,
    Animation.ANIMATIONLOOPMODE_CONSTANT
  )

  radiusAnimation.setKeys([
    {
      frame: 0,
      value: camera.radius
    },
    {
      frame: 40,
      value: 4
    }
  ])

  const easing = new CubicEase()
  easing.setEasingMode(EasingFunction.EASINGMODE_EASEINOUT)

  targetAnimation.setEasingFunction(easing)
  radiusAnimation.setEasingFunction(easing)

  camera.animations = [
    targetAnimation,
    radiusAnimation
  ]

  scene.beginAnimation(
    camera,
    0,
    40,
    false
  )
}


// RESIZE

window.addEventListener('resize', () => {
  engine.resize()
})


const panel = document.getElementById('assetPanel')

function showAssetDetails(asset) {
  document.getElementById('assetName').textContent = asset.name
  document.getElementById('assetType').textContent = asset.type
  document.getElementById('assetModel').textContent = asset.model
  document.getElementById('assetGroup').textContent = asset.group
  document.getElementById('assetMemory').textContent = asset.memory
  document.getElementById('assetTags').textContent = asset.tags.join(', ')

  panel.classList.remove('hidden')
}

document
  .getElementById('closePanel')
  .addEventListener('click', () => {
    panel.classList.add('hidden')
  })