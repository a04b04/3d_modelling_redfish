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

import {
  AdvancedDynamicTexture,
  TextBlock
} from '@babylonjs/gui'


// ============================================================
// API CONFIG
// ============================================================

const API_BASE_URL =
  'http://10.151.0.48:3000/api/v2'

//token. thing
const API_TOKEN = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIyIiwidHlwZSI6ImFjY2VzcyIsImlhdCI6MTc4NjUzOTQxMywiZXhwIjoxNzg2NTQwMzEzfQ.piB-cWX-GLQcXMqKsAiMfuKrJAgFEXjmRBvvnnQFApg'


// ============================================================
// BABYLON SETUP
// ============================================================

const canvas =
  document.getElementById('renderCanvas')

const engine = new Engine(
  canvas,
  true,
  {
    stencil: true
  }
)

const scene = new Scene(engine)

scene.clearColor =
  new Color3(0.08, 0.08, 0.1)

const highlightLayer =
  new HighlightLayer(
    'highlight',
    scene
  )


// ============================================================
// CAMERA
// ============================================================

const camera = new ArcRotateCamera(
  'camera',
  Math.PI / 2,
  Math.PI / 3,
  18,
  new Vector3(0, 2, 0),
  scene
)

camera.attachControl(
  canvas,
  true
)

camera.lowerRadiusLimit = 4
camera.upperRadiusLimit = 30

function focusOnRack(targetPosition) {
  const frameRate = 60

  const targetAnimation = new Animation(
    'rackTargetAnimation',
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
      value: targetPosition
    }
  ])

  const radiusAnimation = new Animation(
    'rackRadiusAnimation',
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
      value: 6
    }
  ])

  const easing = new CubicEase()

  easing.setEasingMode(
    EasingFunction.EASINGMODE_EASEINOUT
  )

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


// ============================================================
// LIGHTING
// ============================================================

const ambientLight =
  new HemisphericLight(
    'ambientLight',
    new Vector3(0, 1, 0),
    scene
  )

ambientLight.intensity = 0.9


const directionalLight =
  new DirectionalLight(
    'directionalLight',
    new Vector3(-1, -2, -1),
    scene
  )

directionalLight.position =
  new Vector3(10, 15, 10)

directionalLight.intensity = 0.8


// ============================================================
// MATERIALS
// ============================================================

const floorMaterial =
  new StandardMaterial(
    'floorMaterial',
    scene
  )

floorMaterial.diffuseColor =
  new Color3(
    0.18,
    0.18,
    0.2
  )


const rackMaterial =
  new StandardMaterial(
    'rackMaterial',
    scene
  )

rackMaterial.diffuseColor =
  new Color3(
    0.12,
    0.12,
    0.14
  )


function createAssetMaterial(
  name,
  type
) {
  const material =
    new StandardMaterial(
      `${name}-material`,
      scene
    )

  switch (type) {
    case 'Server':
      material.diffuseColor =
        new Color3(
          0.25,
          0.3,
          0.35
        )
      break

    case 'Storage':
      material.diffuseColor =
        new Color3(
          0.25,
          0.45,
          0.65
        )
      break

    case 'UPS':
      material.diffuseColor =
        new Color3(
          0.35,
          0.55,
          0.3
        )
      break

    case 'PDU':
      material.diffuseColor =
        new Color3(
          0.65,
          0.4,
          0.2
        )
      break

    default:
      material.diffuseColor =
        new Color3(
          0.45,
          0.35,
          0.5
        )
  }

  return material
}


// ============================================================
// FLOOR
// ============================================================

const floor =
  MeshBuilder.CreateGround(
    'floor',
    {
      width: 24,
      height: 18
    },
    scene
  )

floor.material =
  floorMaterial


// ============================================================
// DYNAMIC SCENE TRACKING
// ============================================================

let dynamicMeshes = []

function trackMesh(mesh) {
  dynamicMeshes.push(mesh)

  return mesh
}


function clearDynamicScene() {
  highlightLayer.removeAllMeshes()

  dynamicMeshes.forEach(
    mesh => {
      if (!mesh.isDisposed()) {
        mesh.dispose()
      }
    }
  )

  dynamicMeshes = []

  document
    .getElementById('assetPanel')
    .classList
    .add('hidden')
}


// ============================================================
// ASSET MESH
// ============================================================

function createAssetMesh(
  asset,
  type,
  x,
  y,
  z,
  meshHeight = ONE_U
) {


  const mesh =
    MeshBuilder.CreateBox(
      `${type}-${asset.id}`,
      {
        width: 1.8,
        height: meshHeight,
        depth: 1
      },
      scene
    )

  mesh.position =
    new Vector3(
      x,
      y,
      z
    )

  mesh.material =
    createAssetMaterial(
      `${type}-${asset.id}`,
      type
    )

  mesh.metadata = {
    ...asset,
    visualType: type
  }

  mesh.actionManager =
    new ActionManager(scene)


  mesh.actionManager.registerAction(
    new ExecuteCodeAction(
      ActionManager.OnPointerOverTrigger,
      () => {
        highlightLayer.addMesh(
          mesh,
          new Color3(
            0.1,
            0.6,
            1
          )
        )

        canvas.style.cursor =
          'pointer'
      }
    )
  )


  mesh.actionManager.registerAction(
    new ExecuteCodeAction(
      ActionManager.OnPointerOutTrigger,
      () => {
        highlightLayer.removeMesh(
          mesh
        )

        canvas.style.cursor =
          'default'
      }
    )
  )


  mesh.actionManager.registerAction(
    new ExecuteCodeAction(
      ActionManager.OnPickTrigger,
      () => {
        focusOnAsset(mesh)

        showAssetDetails(
          mesh.metadata
        )
      }
    )
  )

  return trackMesh(mesh)
}


// ============================================================
// RACK
// ============================================================

function showRackDetails(rack) {
  const contents = rack.contents || []

  const serverCount =
    contents.filter(
      asset => asset.type === 'Server'
    ).length

  const storageCount =
    contents.filter(
      asset => asset.type === 'Storage'
    ).length

  const upsCount =
    contents.filter(
      asset => asset.type === 'UPS'
    ).length

  const pduCount =
    contents.filter(
      asset => asset.type === 'PDU'
    ).length

  document
    .getElementById('assetName')
    .textContent =
    rack.name || `Rack ${rack.id}`

  document
    .getElementById('assetType')
    .textContent =
    'Rack'

  document
    .getElementById('assetModel')
    .textContent =
    `Top-level storage — ID ${rack.id}`

  document
    .getElementById('assetGroup')
    .textContent =
    rack.group?.name || 'No group'

  document
    .getElementById('assetStorage')
    .textContent =
    'Top level'

  document
    .getElementById('assetPosition')
    .textContent =
    rack.position ?? 'Not set'

  document
    .getElementById('assetTags')
    .textContent =
    rack.tags?.length
      ? rack.tags
          .map(tag => tag.navigation || tag.name)
          .join(', ')
      : 'No tags'

  const pathsContainer =
    document.getElementById(
      'assetPaths'
    )

  pathsContainer.innerHTML = `
    <div class="path-row">
      <span class="path-name">Total assets</span>
      <span class="path-value">${contents.length}</span>
    </div>

    <div class="path-row">
      <span class="path-name">Servers</span>
      <span class="path-value">${serverCount}</span>
    </div>

    <div class="path-row">
      <span class="path-name">Storage / Chassis</span>
      <span class="path-value">${storageCount}</span>
    </div>

    <div class="path-row">
      <span class="path-name">UPS</span>
      <span class="path-value">${upsCount}</span>
    </div>

    <div class="path-row">
      <span class="path-name">PDU</span>
      <span class="path-value">${pduCount}</span>
    </div>
  `

  panel.classList.remove(
    'hidden'
  )
}

const DEFAULT_RACK_UNITS = 42
const ONE_U = 0.13

function getAssetSize(wrapper){
  const asset = wrapper.data
  const type = wrapper.type

  if (asset.size && asset.size > 0){
    return asset.size
  }

  switch (type){
    case 'Server':
      return 1
    case 'Storage':
      return 2
    case 'UPS':
      return 2
    case 'PDU':
      return 1
    default:
      return 1
  }
}

function calculateRackPlacements(
  assets,
  rackUnits = DEFAULT_RACK_UNITS
) {
  const occupied = new Array(rackUnits + 1).fill(false)

  const placed = []
  const unplaced = []

  const normalAssets = []
  const specialAssets = []

  assets.forEach(assetWrapper => {
    const asset = assetWrapper.data

    if (
      assetWrapper.type === 'PDU' &&
      Number(asset.position) === 0
    ) {
      specialAssets.push({
        ...assetWrapper,
        placementType: 'side-pdu'
      })

      return
    }

    if (
      assetWrapper.type === 'UPS' &&
      Number(asset.position) === 0
    ) {
      specialAssets.push({
        ...assetWrapper,
        placementType: 'floor-ups'
      })

      return
    }

    normalAssets.push(assetWrapper)
  })


  // Explicit positions first

  const positionedAssets = normalAssets.filter(
    wrapper =>
      Number(wrapper.data.position) > 0
  )

  const automaticAssets = normalAssets.filter(
    wrapper =>
      !wrapper.data.position ||
      Number(wrapper.data.position) <= 0
  )


  positionedAssets.forEach(wrapper => {
    const position =
      Number(wrapper.data.position)

    const size =
      getAssetSize(wrapper)

    const endPosition =
      position + size - 1


    if (
      position < 1 ||
      endPosition > rackUnits
    ) {
      unplaced.push({
        wrapper,
        reason:
          `Requires U${position}-U${endPosition}, rack only has ${rackUnits}U`
      })

      return
    }


    let collision = false

    for (
      let slot = position;
      slot <= endPosition;
      slot++
    ) {
      if (occupied[slot]) {
        collision = true
        break
      }
    }


    if (collision) {
      unplaced.push({
        wrapper,
        reason:
          `Rack units U${position}-U${endPosition} are already occupied`
      })

      return
    }


    for (
      let slot = position;
      slot <= endPosition;
      slot++
    ) {
      occupied[slot] = true
    }


    placed.push({
      wrapper,
      position,
      size
    })
  })


  // Auto-place anything without a position

  automaticAssets.forEach(wrapper => {
    const size =
      getAssetSize(wrapper)

    let foundPosition = null


    for (
      let start = 1;
      start <= rackUnits - size + 1;
      start++
    ) {
      let available = true

      for (
        let slot = start;
        slot < start + size;
        slot++
      ) {
        if (occupied[slot]) {
          available = false
          break
        }
      }


      if (available) {
        foundPosition = start
        break
      }
    }


    if (foundPosition === null) {
      unplaced.push({
        wrapper,
        reason:
          `No ${size}U space available`
      })

      return
    }


    for (
      let slot = foundPosition;
      slot < foundPosition + size;
      slot++
    ) {
      occupied[slot] = true
    }


    placed.push({
      wrapper,
      position: foundPosition,
      size
    })
  })


  return {
    placed,
    specialAssets,
    unplaced
  }
}

function rackPositionToY(position, size) {
  const bottom =
    0.2

  const height =
    size * ONE_U

  const startY =
    bottom +
    (position - 1) * ONE_U

  return startY + height / 2
}


function createRack(
  rackStorage,
  x,
  z,
  assets
) {
  const name =
  rackStorage.name ||
  `Rack ${rackStorage.id}`

  const rackUnits =
  Number(rackStorage.size) > 0
    ? Number(rackStorage.size)
    : DEFAULT_RACK_UNITS

  const rackHeight =
  rackUnits * ONE_U + 0.2


  const rackWidth = 2.2
  const rackDepth = 1.4

  const pieces = []

  function makeRackPiece(pieceName, options, position) {
    const piece = MeshBuilder.CreateBox(
      `${name}-${pieceName}`,
      options,
      scene
    )

    piece.position = position
    piece.material = rackMaterial

    piece.metadata = {
      ...rackStorage,
      visualType: 'Rack',
      contents: assets
    }

    piece.actionManager = new ActionManager(scene)

    piece.actionManager.registerAction(
      new ExecuteCodeAction(
        ActionManager.OnPointerOverTrigger,
        () => {
          pieces.forEach(rackPiece => {
            highlightLayer.addMesh(
              rackPiece,
              new Color3(0.8, 0.8, 1)
            )
          })

          canvas.style.cursor = 'pointer'
        }
      )
    )

    piece.actionManager.registerAction(
      new ExecuteCodeAction(
        ActionManager.OnPointerOutTrigger,
        () => {
          pieces.forEach(rackPiece => {
            highlightLayer.removeMesh(rackPiece)
          })

          canvas.style.cursor = 'default'
        }
      )
    )

    piece.actionManager.registerAction(
      new ExecuteCodeAction(
        ActionManager.OnPickTrigger,
        () => {
          focusOnRack(
            new Vector3(
              x,
              rackHeight / 2,
              z
            )
          )

          showRackDetails(
            piece.metadata
          )
        }
      )
    )

    pieces.push(piece)

    return piece
  }

  makeRackPiece(
    'left',
    {
      width: 0.15,
      height: rackHeight,
      depth: rackDepth
    },
    new Vector3(
      x - rackWidth / 2,
      rackHeight / 2,
      z
    )
  )

  makeRackPiece(
    'right',
    {
      width: 0.15,
      height: rackHeight,
      depth: rackDepth
    },
    new Vector3(
      x + rackWidth / 2,
      rackHeight / 2,
      z
    )
  )

  makeRackPiece(
    'top',
    {
      width: rackWidth,
      height: 0.15,
      depth: rackDepth
    },
    new Vector3(
      x,
      rackHeight,
      z
    )
  )

  makeRackPiece(
    'bottom',
    {
      width: rackWidth,
      height: 0.15,
      depth: rackDepth
    },
    new Vector3(
      x,
      0.1,
      z
    )
  )

  pieces.forEach(trackMesh)


const placements =
  calculateRackPlacements(
    assets,
    rackUnits
  )


  placements.placed.forEach(
    placement => {
      const wrapper =
        placement.wrapper

      const meshHeight =
        placement.size * ONE_U

      const y =
        rackPositionToY(
          placement.position,
          placement.size
        )

      createAssetMesh(
        wrapper.data,
        wrapper.type,
        x,
        y,
        z,
        meshHeight
      )
    }
  )

}
// ============================================================
// DEMO DATA
// ============================================================

function demoServer(
  id,
  name,
  position
) {
  return {
    type: 'Server',

    data: {
      id,
      name,
      size: 2,
      position,

      model: 'Dell PowerEdge R6525',

      group: {
        id: 1,
        name: 'Demo Cluster'
      },

      storage: {
        id: 1
      },

      tags: [
        {
          id: 1,
          name: 'GPU'
        },
        {
          id: 2,
          name: 'Production'
        }
      ],

      paths: [
        {
          id: 1,
          name: 'Memory',
          value: '512 GB'
        },
        {
          id: 2,
          name: 'CPU Count',
          value: '32'
        }
      ]
    }
  }
}


function loadDemoScene() {
  clearDynamicScene()

  document
    .getElementById(
      'modeStatus'
    )
    .textContent =
    'DEMO MODE'


  let counter = 1

  const positions = [
    [-5, 0],
    [-2.5, 0],
    [0, 0],
    [2.5, 0],
    [5, 0],

    [-3.75, 4],
    [-1.25, 4],
    [1.25, 4],
    [3.75, 4]
  ]


  positions.forEach(
    ([x, z], rackIndex) => {
      const assets = []

      for (let i = 0; i < 14; i++) {
        const position = 1 + (i * 3)

        assets.push(
          demoServer(
            counter,
            `node${String(counter).padStart(3, '0')}`,
            position
          )
        )

        counter++
      }

      createRack(
        {
          id: rackIndex + 1,
          name: `Rack-${rackIndex + 1}`,
          group: {
            id: 1,
            name: 'HPC Cluster'
          }
        },
        x,
        z,
        assets
      )
    }
  )
}


// ============================================================
// API HELPERS
// ============================================================

async function apiGet(path) {
  const headers = {
    Accept: 'application/json'
  }

  if (API_TOKEN) {
    headers.Authorization =
      `Bearer ${API_TOKEN}`
  }


  const response =
    await fetch(
      `${API_BASE_URL}${path}`,
      {
        headers
      }
    )


  if (!response.ok) {
    let message =
      `${response.status} ${response.statusText}`

    try {
      const body =
        await response.json()

      message =
        body.message || message

    } catch {
      // ignore invalid JSON error response
    }

    throw new Error(message)
  }


  return response.json()
}


// ============================================================
// LIVE API GROUP SELECTION
// ============================================================

async function showGroupSelector() {
  const loading =
    document.getElementById(
      'loadingMessage'
    )

  loading.classList.remove(
    'hidden'
  )


  try {
    const data =
      await apiGet('/groups')

    const groups =
      data.groups || []

    loading.classList.add(
      'hidden'
    )


    if (groups.length === 0) {
      alert(
        'The API returned no groups.'
      )

      return
    }


    const choices =
      document.getElementById(
        'groupChoices'
      )

    choices.innerHTML = ''


    groups.forEach(
      group => {
        const button =
          document.createElement(
            'button'
          )

        button.className =
          'group-choice'

        button.textContent =
          `${group.name} (ID: ${group.id})`


        button.addEventListener(
          'click',
          () => {
            document
              .getElementById(
                'groupModal'
              )
              .classList
              .add('hidden')

            loadLiveGroup(group)
          }
        )


        choices.appendChild(
          button
        )
      }
    )


    document
      .getElementById(
        'groupModal'
      )
      .classList
      .remove('hidden')

  } catch (error) {
    loading.classList.add(
      'hidden'
    )

    console.error(error)

    alert(
      `Could not load groups:\n${error.message}`
    )
  }
}


// ============================================================
// LOAD REAL ASSETS
// ============================================================

async function loadLiveGroup(group) {
  const loading =
    document.getElementById(
      'loadingMessage'
    )

  loading.textContent =
    `Loading ${group.name}...`

  loading.classList.remove(
    'hidden'
  )


  try {
    const [
      allData,
      serverData,
      storageData,
      upsData,
      pduData
    ] = await Promise.all([
      apiGet('/assets'),
      apiGet('/assets/servers'),
      apiGet('/assets/storages'),
      apiGet('/assets/ups'),
      apiGet('/assets/pdu')
    ])


    const servers =
      serverData.servers || []
      console.log('SERVERS FROM API:', servers)

    const storages =
      storageData.storages || []

    const ups =
      upsData.upses || []
      console.log(ups)

    const pdus =
      pduData.pdus || []

    const allAssets =
      allData.assets || []


    const typedIds =
      new Set([
        ...servers.map(
          asset => asset.id
        ),

        ...storages.map(
          asset => asset.id
        ),

        ...ups.map(
          asset => asset.id
        ),

        ...pdus.map(
          asset => asset.id
        )
      ])


    const generic =
      allAssets.filter(
        asset =>
          !typedIds.has(asset.id)
      )


    const groupMatches =
      asset =>
        Number(asset.group?.id) ===
        Number(group.id)


    const liveAssets = [
      ...servers
        .filter(groupMatches)
        .map(
          data => ({
            type: 'Server',
            data
          })
        ),

      ...storages
        .filter(groupMatches)
        .map(
          data => ({
            type: 'Storage',
            data
          })
        ),

      ...ups
        .filter(groupMatches)
        .map(
          data => ({
            type: 'UPS',
            data
          })
        ),

      ...pdus
        .filter(groupMatches)
        .map(
          data => ({
            type: 'PDU',
            data
          })
        ),

      ...generic
        .filter(groupMatches)
        .map(
          data => ({
            type: 'Generic',
            data
          })
        )
    ]


    clearDynamicScene()


    document
      .getElementById(
        'modeStatus'
      )
      .textContent =
      `LIVE API — ${group.name}`


    if (liveAssets.length === 0) {
      loading.classList.add(
        'hidden'
      )

      alert(
        `No assets found in group "${group.name}".`
      )

      return
    }


    buildLiveScene(
      liveAssets,
      group
    )


    loading.classList.add(
      'hidden'
    )

    loading.textContent =
      'Connecting to Asset Rack API...'

  } catch (error) {
    loading.classList.add(
      'hidden'
    )

    console.error(error)

    alert(
      `Could not load live assets:\n${error.message}`
    )
  }
}


// ============================================================
// LIVE LAYOUT
// ============================================================

function buildLiveScene(assets, group) {
  const storages = assets.filter(
    asset => asset.type === 'Storage'
  )

  const topLevelStorages = storages.filter(
    storage => !storage.data.storage?.id
  )

  const unassignedAssets = assets.filter(
    asset =>
      asset.type !== 'Storage' &&
      !asset.data.storage?.id
  )

  const rackEntries = topLevelStorages.map(
    storage => ({
      storage,
      children: findStorageChildren(
        storage.data.id,
        assets
      )
    })
  )

  const spacing = 3
  const columns = Math.min(
    rackEntries.length,
    5
  )

  rackEntries.forEach(
    (rack, index) => {
      const row =
        Math.floor(index / columns)

      const column =
        index % columns

      const x =
        (
          column -
          (columns - 1) / 2
        ) * spacing

      const z =
        row * 4

      createRack(
        rack.storage.data,
        x,
        z,
        rack.children
      )
    }
  )

  if (unassignedAssets.length > 0) {
    const z =
      rackEntries.length > 5
        ? 8
        : 4

    createRack(
      {
        id: 'unassigned',
        name: 'Unassigned',
        group
      },
      0,
      z,
      unassignedAssets
    )
  }

  camera.target =
    new Vector3(
      0,
      2,
      rackEntries.length > 5
        ? 2
        : 0
    )

  camera.radius = 16
}


// ============================================================
// MODE BUTTON
// ============================================================

let currentMode = 'demo'


function setMode(mode) {
  currentMode = mode

  if (mode === 'demo') {
    loadDemoScene()

    return
  }


  if (mode === 'api') {
    showGroupSelector()
  }
}


function createModeButton(
  label,
  x,
  z,
  mode
) {
  const material =
    new StandardMaterial(
      `${mode}-button-material`,
      scene
    )


  material.diffuseColor =
    mode === 'demo'
      ? new Color3(
          0.15,
          0.45,
          0.8
        )
      : new Color3(
          0.1,
          0.65,
          0.35
        )


  const button =
    MeshBuilder.CreateBox(
      `${mode}-button`,
      {
        width: 3,
        height: 0.2,
        depth: 1.5
      },
      scene
    )


  button.position =
    new Vector3(
      x,
      0.12,
      z
    )


  button.material =
    material


  const texture =
    AdvancedDynamicTexture
      .CreateForMesh(
        button,
        512,
        256
      )


  const text =
    new TextBlock(
      `${mode}-text`
    )

  text.text = label

  text.color =
    'white'

  text.fontSize = 70

  text.fontWeight =
    'bold'


  texture.addControl(text)


  button.actionManager =
    new ActionManager(scene)


  button.actionManager
    .registerAction(
      new ExecuteCodeAction(
        ActionManager
          .OnPointerOverTrigger,

        () => {
          highlightLayer.addMesh(
            button,
            new Color3(
              1,
              1,
              1
            )
          )

          canvas.style.cursor =
            'pointer'
        }
      )
    )


  button.actionManager
    .registerAction(
      new ExecuteCodeAction(
        ActionManager
          .OnPointerOutTrigger,

        () => {
          highlightLayer.removeMesh(
            button
          )

          canvas.style.cursor =
            'default'
        }
      )
    )


  button.actionManager
    .registerAction(
      new ExecuteCodeAction(
        ActionManager
          .OnPickTrigger,

        () => {
          setMode(mode)
        }
      )
    )
}


// ============================================================
// REGISTERING WHAT GOES INTO A RACK
// ============================================================

function findStorageChildren(storageId, assets) {
  return assets.filter(
    asset =>
      Number(asset.data.storage?.id) ===
      Number(storageId)
  )
}

// ============================================================
// CAMERA FOCUS
// ============================================================

function focusOnAsset(mesh) {
  const frameRate = 60


  const targetAnimation =
    new Animation(
      'cameraTargetAnimation',
      'target',
      frameRate,
      Animation.ANIMATIONTYPE_VECTOR3,
      Animation.ANIMATIONLOOPMODE_CONSTANT
    )


  targetAnimation.setKeys([
    {
      frame: 0,
      value:
        camera.target.clone()
    },

    {
      frame: 40,
      value:
        mesh.position.clone()
    }
  ])


  const radiusAnimation =
    new Animation(
      'cameraRadiusAnimation',
      'radius',
      frameRate,
      Animation.ANIMATIONTYPE_FLOAT,
      Animation.ANIMATIONLOOPMODE_CONSTANT
    )


  radiusAnimation.setKeys([
    {
      frame: 0,
      value:
        camera.radius
    },

    {
      frame: 40,
      value: 4
    }
  ])


  const easing =
    new CubicEase()


  easing.setEasingMode(
    EasingFunction
      .EASINGMODE_EASEINOUT
  )


  targetAnimation
    .setEasingFunction(
      easing
    )

  radiusAnimation
    .setEasingFunction(
      easing
    )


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


// ============================================================
// ASSET PANEL
// ============================================================

const panel =
  document.getElementById(
    'assetPanel'
  )


function showAssetDetails(asset) {
  document
    .getElementById(
      'assetName'
    )
    .textContent =
    asset.name || 'Unnamed Asset'


  document
    .getElementById(
      'assetType'
    )
    .textContent =
    asset.visualType || 'Asset'


  document
    .getElementById(
      'assetModel'
    )
    .textContent =
    asset.model || ''


  document
    .getElementById(
      'assetGroup'
    )
    .textContent =
    asset.group?.name ||
    'No group'


  document
    .getElementById(
      'assetStorage'
    )
    .textContent =
    asset.storage?.id
      ? `Storage ${asset.storage.id}`
      : 'No storage'


  document
    .getElementById(
      'assetPosition'
    )
    .textContent =
    asset.position ??
    'Not set'

  document
  .getElementById('assetSize')
  .textContent =
  asset.size
    ? `${asset.size}U`
    : 'Not set'


  document
  .getElementById('assetTags')
  .textContent =
  asset.tags?.length
    ? asset.tags
        .map(tag => tag.navigation || tag.name)
        .join(', ')
    : 'No tags'


  const pathsContainer =
    document.getElementById(
      'assetPaths'
    )


  pathsContainer.innerHTML = ''


  const paths =
    asset.paths || []


  if (paths.length === 0) {
    pathsContainer.textContent =
      'No tracked data'

  } else {
    paths.forEach(
      path => {
        const row =
          document.createElement(
            'div'
          )

        row.className =
          'path-row'


        const name =
          document.createElement(
            'span'
          )

        name.className =
          'path-name'

        name.textContent =
          path.name


        const value =
          document.createElement(
            'span'
          )

        value.className =
          'path-value'

        value.textContent =
          path.value ??
          'Not available'


        row.appendChild(name)
        row.appendChild(value)

        pathsContainer
          .appendChild(row)
      }
    )
  }


  panel.classList.remove(
    'hidden'
  )
}


document
  .getElementById(
    'closePanel'
  )
  .addEventListener(
    'click',
    () => {
      panel.classList.add(
        'hidden'
      )
    }
  )


// ============================================================
// GROUP MODAL
// ============================================================

document
  .getElementById(
    'closeGroupModal'
  )
  .addEventListener(
    'click',
    () => {
      document
        .getElementById(
          'groupModal'
        )
        .classList
        .add('hidden')
    }
  )


// ============================================================
// MODE BUTTONS
// ============================================================

createModeButton(
  'DEMO',
  -2,
  -5,
  'demo'
)

createModeButton(
  'LIVE API',
  2,
  -5,
  'api'
)


// ============================================================
// INITIAL SCENE
// ============================================================

loadDemoScene()


// ============================================================
// RENDER
// ============================================================

engine.runRenderLoop(
  () => {
    scene.render()
  }
)


window.addEventListener(
  'resize',
  () => {
    engine.resize()
  }
)