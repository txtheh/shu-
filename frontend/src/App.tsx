import { useEffect, useMemo, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import './App.css'

type TreeName = 'BST' | 'AVL' | 'Red-Black' | 'Treap' | 'Splay' | 'B-Tree'

type TreeNode = {
  value?: number
  left?: TreeNode | null
  right?: TreeNode | null
  height?: number
  priority?: number
  color?: 'RED' | 'BLACK'
  keys?: number[]
  children?: TreeNode[]
  leaf?: boolean
}

type ColorEvent = {
  value: number
  color: 'RED' | 'BLACK'
}

type EngineState = {
  synchronized: boolean
  trees: Record<TreeName, TreeNode | null>
  colorEvents?: ColorEvent[]
}

type BinaryPosition = {
  value: number
  x: number
  y: number
  parentX?: number
  parentY?: number
  priority?: number
  color?: 'RED' | 'BLACK'
}

type BTreePosition = {
  keys: number[]
  x: number
  y: number
  parentX?: number
  parentY?: number
  width: number
}

type ProjectileStyle = CSSProperties & {
  '--from-x': string
  '--from-y': string
  '--to-x': string
  '--to-y': string
}

const treeTabs: { name: TreeName; available: boolean }[] = [
  { name: 'BST', available: true },
  { name: 'AVL', available: true },
  { name: 'Red-Black', available: true },
  { name: 'Treap', available: true },
  { name: 'Splay', available: true },
  { name: 'B-Tree', available: true },
]

function getStats(node: TreeNode | null): { count: number; height: number } {
  if (!node) return { count: 0, height: 0 }

  if (Array.isArray(node.keys)) {
    const children = node.children ?? []
    const childStats = children.map(getStats)
    return {
      count: node.keys.length + childStats.reduce((sum, item) => sum + item.count, 0),
      height: childStats.length ? 1 + Math.max(...childStats.map(item => item.height)) : 1,
    }
  }

  const left = getStats(node.left ?? null)
  const right = getStats(node.right ?? null)

  return {
    count: left.count + right.count + 1,
    height: Math.max(left.height, right.height) + 1,
  }
}

function collectInOrder(node: TreeNode | null, values: number[] = []): number[] {
  if (!node) return values

  if (Array.isArray(node.keys)) {
    const children = node.children ?? []
    for (let i = 0; i < node.keys.length; i++) {
      if (children[i]) collectInOrder(children[i], values)
      values.push(node.keys[i])
    }
    if (children[node.keys.length]) {
      collectInOrder(children[node.keys.length], values)
    }
    return values
  }

  collectInOrder(node.left ?? null, values)
  if (typeof node.value === 'number') values.push(node.value)
  collectInOrder(node.right ?? null, values)
  return values
}

function TreeCanvas({ root, selected, tree, zoom, colorEvents, onSelect, onWheel }: {
  root: TreeNode | null
  selected: number | null
  tree: TreeName
  zoom: number
  colorEvents: ColorEvent[]
  onSelect: (value: number) => void
  onWheel: (direction: number) => void
}) {
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const wheelCallback = useRef(onWheel)
  const animationId = useRef(0)
  const [activeColorEvent, setActiveColorEvent] = useState<(ColorEvent & { animationId: number }) | null>(null)

  useEffect(() => {
    wheelCallback.current = onWheel
  }, [onWheel])

  useEffect(() => {
    const element = canvasRef.current
    if (!element) return

    const handleNativeWheel = (event: globalThis.WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return
      event.preventDefault()
      wheelCallback.current(event.deltaY < 0 ? -1 : 1)
    }

    element.addEventListener('wheel', handleNativeWheel, { passive: false })
    return () => element.removeEventListener('wheel', handleNativeWheel)
  }, [])

  useEffect(() => {
    if (tree !== 'Red-Black' || colorEvents.length === 0) {
      setActiveColorEvent(null)
      return
    }

    let index = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let cancelled = false

    const playNext = () => {
      if (cancelled || index >= colorEvents.length) {
        setActiveColorEvent(null)
        return
      }

      setActiveColorEvent({
        ...colorEvents[index],
        animationId: ++animationId.current,
      })

      timer = setTimeout(() => {
        index++
        playNext()
      }, 820)
    }

    playNext()

    return () => {
      cancelled = true
      if (timer) clearTimeout(timer)
    }
  }, [colorEvents, tree])

  const layout = useMemo(() => {
    const topPadding = 160
    const verticalGap = 108
    const heightInfo = getStats(root)
    const height = Math.max(550, heightInfo.height * verticalGap + topPadding + 50)

    if (tree === 'B-Tree') {
      const leafSlots = (node: TreeNode | null): number => {
        if (!node) return 1
        const children = node.children ?? []
        if (!children.length) return Math.max(1, (node.keys ?? []).length)
        return children.reduce((sum, child) => sum + leafSlots(child), 0)
      }

      const unit = 150
      const width = Math.max(1000, leafSlots(root) * unit + 120)
      const bNodes: BTreePosition[] = []
      const edges: { x1: number; y1: number; x2: number; y2: number }[] = []

      const walk = (node: TreeNode | null, depth: number, start: number, parent?: { x: number; y: number }) => {
        if (!node) return
        const children = node.children ?? []
        const span = leafSlots(node)
        const x = start + span * unit / 2
        const y = topPadding + depth * verticalGap
        const keys = node.keys ?? []
        const nodeWidth = Math.max(54, keys.length * 48 + 8)
        bNodes.push({ keys, x, y, parentX: parent?.x, parentY: parent?.y, width: nodeWidth })

        let childStart = start
        children.forEach(child => {
          const childSpan = leafSlots(child)
          const childX = childStart + childSpan * unit / 2
          const childY = topPadding + (depth + 1) * verticalGap
          edges.push({ x1: x, y1: y + 23, x2: childX, y2: childY - 23 })
          walk(child, depth + 1, childStart, { x, y })
          childStart += childSpan * unit
        })
      }

      walk(root, 0, 60)
      return { width, height, binaryNodes: [] as BinaryPosition[], bNodes, edges }
    }

    const ordered = collectInOrder(root)
    const width = Math.max(1000, (ordered.length + 1) * 100)
    const positions = new Map<number, number>()

    ordered.forEach((value, index) => {
      positions.set(value, ((index + 1) * width) / (ordered.length + 1))
    })

    const binaryNodes: BinaryPosition[] = []
    const edges: { x1: number; y1: number; x2: number; y2: number }[] = []

    const walk = (node: TreeNode | null, depth: number, parent?: { x: number; y: number }) => {
      if (!node || typeof node.value !== 'number') return
      const x = positions.get(node.value) ?? width / 2
      const y = topPadding + depth * verticalGap
      binaryNodes.push({
        value: node.value,
        x,
        y,
        parentX: parent?.x,
        parentY: parent?.y,
        priority: node.priority,
        color: node.color,
      })
      if (parent) {
        edges.push({ x1: parent.x, y1: parent.y + 24, x2: x, y2: y - 24 })
      }
      walk(node.left ?? null, depth + 1, { x, y })
      walk(node.right ?? null, depth + 1, { x, y })
    }

    walk(root, 0)
    return { width, height, binaryNodes, bNodes: [] as BTreePosition[], edges }
  }, [root, tree])

  if (!root) {
    return (
      <div className="empty-tree">
        {tree === 'Red-Black' && (
          <svg className="rb-mascot-empty" viewBox="0 0 120 150" aria-label="Mixue-inspired snowman mascot">
            <g className="rb-mascot">
              <ellipse cx="60" cy="111" rx="31" ry="33" fill="#fff" stroke="#bfd0df" strokeWidth="2" />
              <circle cx="60" cy="58" r="25" fill="#fff" stroke="#bfd0df" strokeWidth="2" />
              <path d="M37 49 L41 25 L79 25 L83 49 Z" fill="#d94b55" stroke="#9e2935" strokeWidth="2" />
              <path d="M40 26 L49 10 L58 25 L68 8 L79 26 Z" fill="#e3545d" stroke="#9e2935" strokeWidth="2" />
              <path d="M37 80 Q60 94 83 80 L80 91 Q60 104 40 91 Z" fill="#d94b55" />
              <circle cx="51" cy="57" r="2.8" fill="#17283c" /><circle cx="69" cy="57" r="2.8" fill="#17283c" />
              <path d="M55 68 Q60 72 65 68" fill="none" stroke="#17283c" strokeWidth="2" strokeLinecap="round" />
              <circle cx="43" cy="66" r="4" fill="#f3a5a5" /><circle cx="77" cy="66" r="4" fill="#f3a5a5" />
              <path d="M31 105 L17 90 M89 105 L103 88" stroke="#d4e0ea" strokeWidth="6" strokeLinecap="round" />
              <circle cx="60" cy="104" r="3" fill="#9cb1c7" /><circle cx="60" cy="117" r="3" fill="#9cb1c7" />
            </g>
          </svg>
        )}
        <strong>Your tree is empty</strong>
        <span>Insert a key from the left panel to start building your {tree} tree.</span>
      </div>
    )
  }

  return (
    <div className="tree-navigation">
      <div
        className="canvas-scroll"
        ref={canvasRef}
      >
        <div
          className="tree-zoom-layer"
          style={{ width: `${layout.width * zoom}px`, height: `${layout.height * zoom}px` }}
        >
          <svg
            className="tree-svg"
            viewBox={`0 0 ${layout.width} ${layout.height}`}
            role="img"
            aria-label={`${tree} tree visualization`}
            style={{ width: `${layout.width * zoom}px`, height: `${layout.height * zoom}px` }}
          >
            {layout.edges.map((edge, index) => (
              <line key={`edge-${index}`} {...edge} className="tree-edge" />
            ))}

            {tree === 'B-Tree'
              ? layout.bNodes.map((node, index) => {
                  const cellWidth = 48
                  const blockWidth = node.keys.length * cellWidth + 8
                  const startX = node.x - blockWidth / 2
                  return (
                    <g key={`bnode-${index}`}>
                      <rect
                        x={startX}
                        y={node.y - 21}
                        width={blockWidth}
                        height="42"
                        rx="7"
                        className="btree-block"
                      />
                      {node.keys.map((value, keyIndex) => (
                        <g
                          key={value}
                          className="btree-key"
                          onClick={() => onSelect(value)}
                          role="button"
                          tabIndex={0}
                          aria-label={`Select key ${value}`}
                          onKeyDown={event => {
                            if (event.key === 'Enter' || event.key === ' ') onSelect(value)
                          }}
                        >
                          <rect
                            x={startX + 4 + keyIndex * cellWidth}
                            y={node.y - 17}
                            width={cellWidth}
                            height="34"
                            rx="3"
                            className={selected === value ? 'btree-key-cell selected' : 'btree-key-cell'}
                          />
                          <text
                            x={startX + 4 + keyIndex * cellWidth + cellWidth / 2}
                            y={node.y + 5}
                            className="btree-key-label"
                          >{value}</text>
                        </g>
                      ))}
                    </g>
                  )
                })
              : layout.binaryNodes.map(node => (
                  <g
                    key={node.value}
                    className="tree-node"
                    onClick={() => onSelect(node.value)}
                    role="button"
                    tabIndex={0}
                    aria-label={`Select node ${node.value}`}
                    onKeyDown={event => {
                      if (event.key === 'Enter' || event.key === ' ') onSelect(node.value)
                    }}
                  >
                    <title>
                      {tree === 'Treap'
                        ? `Key: ${node.value}; priority: ${node.priority}`
                        : tree === 'Red-Black'
                          ? `Key: ${node.value}; color: ${node.color}`
                          : `Key: ${node.value}`}
                    </title>
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r="24"
                      className={[
                        'node-circle',
                        selected === node.value ? 'selected' : '',
                        tree === 'Red-Black' && node.color === 'RED' ? 'rb-red' : '',
                        activeColorEvent?.value === node.value ? 'rb-recolor-target' : '',
                      ].filter(Boolean).join(' ')}
                    />
                    <text x={node.x} y={node.y + 5} className="node-label">{node.value}</text>
                    {tree === 'Treap' && (
                      <text x={node.x} y={node.y + 39} className="node-meta">{node.priority}</text>
                    )}
                  </g>
                ))}

            {tree === 'Red-Black' && (
              <>
                <g className="rb-mascot" transform="translate(74 292)" aria-label="Mixue-inspired snowman">
                  <ellipse cx="0" cy="31" rx="24" ry="29" fill="#fff" stroke="#b9c9d8" strokeWidth="2" />
                  <circle cx="0" cy="-13" r="20" fill="#fff" stroke="#b9c9d8" strokeWidth="2" />
                  <path d="M-19 -19 L-16 -42 L16 -42 L19 -19 Z" fill="#d94b55" stroke="#9e2935" strokeWidth="2" />
                  <path d="M-16 -42 L-8 -55 L0 -42 L9 -56 L16 -42 Z" fill="#e3545d" stroke="#9e2935" strokeWidth="2" />
                  <path d="M-21 7 Q0 20 21 7 L18 17 Q0 29 -18 17 Z" fill="#d94b55" />
                  <circle cx="-7" cy="-14" r="2.5" fill="#17283c" />
                  <circle cx="7" cy="-14" r="2.5" fill="#17283c" />
                  <path d="M-4 -5 Q0 -1 4 -5" fill="none" stroke="#17283c" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="-14" cy="-4" r="3.5" fill="#f3a5a5" />
                  <circle cx="14" cy="-4" r="3.5" fill="#f3a5a5" />
                  <path d="M-22 25 L-38 10 M22 25 L38 9" stroke="#d4e0ea" strokeWidth="5" strokeLinecap="round" />
                  <circle cx="0" cy="27" r="2.7" fill="#9cb1c7" />
                  <circle cx="0" cy="38" r="2.7" fill="#9cb1c7" />
                  <text x="0" y="78" textAnchor="middle" className="rb-mascot-label">MIXUE</text>
                </g>

                {activeColorEvent && (() => {
                  const target = layout.binaryNodes.find(node => node.value === activeColorEvent.value)
                  const targetX = target?.x ?? Math.min(layout.width - 80, 430)
                  const targetY = target?.y ?? 160
                  return (
                    <>
                      <circle
                        key={`target-${activeColorEvent.animationId}`}
                        cx={targetX}
                        cy={targetY}
                        r="34"
                        className={activeColorEvent.color === 'RED' ? 'rb-target-pulse strawberry-pulse' : 'rb-target-pulse chocolate-pulse'}
                      />
                      <g
                        key={activeColorEvent.animationId}
                        className="rb-projectile"
                        style={{
                          '--from-x': '112px',
                          '--from-y': '300px',
                          '--to-x': `${targetX - 112}px`,
                          '--to-y': `${targetY - 300}px`,
                        } as ProjectileStyle}
                      >
                        {activeColorEvent.color === 'RED' ? (
                          <g className="rb-strawberry">
                            <path d="M-11 -7 Q0 -18 11 -7 Q10 7 0 15 Q-10 7 -11 -7 Z" fill="#e53950" stroke="#9e2335" strokeWidth="1.5" />
                            <path d="M-8 -9 L-13 -15 L-3 -12 L0 -18 L3 -12 L13 -15 L8 -8" fill="#3c965e" stroke="#267344" strokeWidth="1.2" />
                            <g fill="#ffe5a2"><circle cx="-5" cy="-2" r="1.2"/><circle cx="4" cy="1" r="1.2"/><circle cx="-2" cy="7" r="1.2"/><circle cx="6" cy="-6" r="1.1"/></g>
                          </g>
                        ) : (
                          <g className="rb-chocolate">
                            <rect x="-13" y="-10" width="26" height="20" rx="3" fill="#75432e" stroke="#42261d" strokeWidth="1.6" />
                            <path d="M-4 -10 V10 M5 -10 V10 M-13 0 H13" stroke="#c28b63" strokeWidth="1.2" />
                            <path d="M-11 -7 H-6 M-2 -7 H3 M7 -7 H11" stroke="#e0b48d" strokeWidth="1" />
                          </g>
                        )}
                      </g>
                    </>
                  )
                })()}
              </>
            )}
          </svg>
        </div>
      </div>
    </div>
  )
}

function App() {
  const [engineState, setEngineState] = useState<EngineState | null>(null)
  const [activeTree, setActiveTree] = useState<TreeName>('BST')
  const [keyInput, setKeyInput] = useState('')
  const [randomCount, setRandomCount] = useState('5')
  const [selected, setSelected] = useState<number | null>(null)
  const [deletePrompt, setDeletePrompt] = useState(false)
  const [zoom, setZoom] = useState(1)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('Select a node or insert a key to explore the tree.')
  const [backendError, setBackendError] = useState('')
  const [colorEvents, setColorEvents] = useState<ColorEvent[]>([])

  const root = engineState?.trees[activeTree] ?? null
  const values = useMemo(() => collectInOrder(root), [root])
  const stats = useMemo(() => getStats(root), [root])

  const updateState = async (payload?: {
    action: string
    tree?: TreeName
    value?: number
    values?: number[]
    enabled?: boolean
  }) => {
    setBusy(true)
    try {
      const response = payload
        ? await fetch('/api/operation', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          })
        : await fetch('/api/state')

      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not contact the C++ backend.')
      setEngineState(data as EngineState)
      setColorEvents(Array.isArray(data.colorEvents) ? data.colorEvents : [])
      setBackendError('')
      return true
    } catch (error) {
      setBackendError(error instanceof Error ? error.message : 'Backend is unavailable.')
      setMessage('Start the C++ backend in a second terminal, then reload the page.')
      return false
    } finally {
      setBusy(false)
    }
  }

  useEffect(() => {
    void updateState()
  }, [])

  const addKey = async () => {
    const value = Number(keyInput)
    if (!keyInput.trim() || !Number.isInteger(value) || value < 0 || value > 10000) {
      setMessage('Enter a whole number between 0 and 10,000.')
      return
    }
    if (values.includes(value)) {
      setMessage(`Key ${value} already exists in this tree.`)
      return
    }
    const ok = await updateState({ action: 'insert', tree: activeTree, value })
    if (ok) {
      setSelected(value)
      setKeyInput('')
      setDeletePrompt(false)
      setMessage(engineState?.synchronized
        ? `Key ${value} inserted into all six trees.`
        : `Key ${value} inserted into ${activeTree}.`)
    }
  }

  const askDelete = () => {
    if (selected === null || !values.includes(selected)) {
      setMessage('Select a key in the visualization first.')
      return
    }
    setDeletePrompt(true)
    setMessage(`Confirm that you want to delete key ${selected}.`)
  }

  const confirmDelete = async () => {
    if (selected === null) return
    const deleted = selected
    const ok = await updateState({ action: 'erase', tree: activeTree, value: deleted })
    if (ok) {
      setSelected(null)
      setDeletePrompt(false)
      setMessage(`Key ${deleted} deleted.`)
    }
  }

  const clearTree = async () => {
    const ok = await updateState({ action: 'reset', tree: activeTree })
    if (ok) {
      setSelected(null)
      setDeletePrompt(false)
      setMessage(engineState?.synchronized
        ? 'All synchronized trees cleared.'
        : `${activeTree} cleared.`)
    }
  }

  const addRandom = async () => {
    const amount = Number(randomCount)
    if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
      setMessage('Choose a number between 1 and 100.')
      return
    }
    const used = new Set(values)
    const generated: number[] = []
    while (generated.length < amount && used.size < 10001) {
      const value = Math.floor(Math.random() * 10001)
      if (!used.has(value)) {
        used.add(value)
        generated.push(value)
      }
    }
    const ok = await updateState({ action: 'insertBatch', tree: activeTree, values: generated })
    if (ok) {
      setSelected(null)
      setDeletePrompt(false)
      setMessage(`Added ${generated.length} random keys.`)
    }
  }

  const changeZoom = (value: number) => {
    setZoom(Math.min(2.5, Math.max(0.4, Number(value.toFixed(2)))))
  }

  const handleWheel = (direction: number) => {
    changeZoom(zoom * (direction < 0 ? 1.1 : 0.9))
  }

  return (
    <main className="app-shell">

      <section className="page-intro">
        <div>
          <div className="eyebrow">树 <span>·</span> FORMULA 1 <span>·</span> MCLAREN</div>
          <h1>Oscar Piastri <span className="hero-versus">vs.</span> Mixue</h1>
        </div>
      </section>

      <nav className="tree-tabs" aria-label="Choose a tree structure">
        <span className="tabs-label">STRUCTURE</span>
        {treeTabs.map((tab, index) => (
          <button
            key={tab.name}
            disabled={!tab.available}
            className={activeTree === tab.name ? 'tree-tab active' : 'tree-tab'}
            onClick={() => {
              if (!tab.available) return
              setActiveTree(tab.name)
              setColorEvents([])
              setSelected(null)
              setDeletePrompt(false)
              setZoom(1)
              setMessage(`${tab.name} selected. This view uses the C++ implementation.`)
            }}
          >
            <span className="tab-number">0{index + 1}</span>
            {tab.name}
          </button>
        ))}
      </nav>

      <main className="workspace">
        <aside className="operations-panel">
          <div className="panel-heading">
            <div><span className="panel-kicker">CONTROL PANEL</span><h2>Operations</h2></div>
            <span className="panel-heading-icon">⌘</span>
          </div>

          <section className="operation-section">
            <label htmlFor="key-input">INSERT KEY</label>
            <input
              id="key-input"
              type="number"
              min="0"
              max="10000"
              placeholder="Enter a key"
              value={keyInput}
              disabled={busy}
              onChange={event => setKeyInput(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && void addKey()}
            />
            <button className="primary-button" disabled={busy || !engineState} onClick={() => void addKey()}>+ Insert key</button>
          </section>

          <div className="panel-divider" />

          <section className="operation-section">
            <label>DELETE KEY</label>
            <div className={selected === null ? 'selected-key empty' : 'selected-key'}>
              <span className="selected-key-symbol">◉</span>
              <span>{selected === null ? 'No key selected' : `Key ${selected} selected`}</span>
            </div>
            {!deletePrompt ? (
              <button className="delete-button" disabled={busy || selected === null} onClick={askDelete}>Delete selected</button>
            ) : (
              <div className="delete-confirm">
                <span>Delete key {selected}?</span>
                <div><button onClick={() => setDeletePrompt(false)}>Cancel</button><button disabled={busy} onClick={() => void confirmDelete()}>Confirm</button></div>
              </div>
            )}
          </section>

          <div className="panel-divider" />

          <section className="operation-section">
            <label htmlFor="random-count">RANDOM INSERTION</label>
            <div className="random-row">
              <input id="random-count" type="number" min="1" max="100" value={randomCount} disabled={busy} onChange={event => setRandomCount(event.target.value)} />
              <button className="secondary-button" disabled={busy || !engineState} onClick={() => void addRandom()}>Generate</button>
            </div>
          </section>


          <div className="panel-bottom">
            <button className="clear-button" disabled={busy || !engineState} onClick={() => void clearTree()}>↻ &nbsp;Clear tree</button>
            {backendError && <div className="backend-error">{backendError}</div>}
            <div className="message-box"><span>i</span>{message}</div>
          </div>
        </aside>

        <section className="visual-column">
          <div className="stats-row">
            <div className="stat-card"><span>TOTAL KEYS</span><strong>{stats.count.toString().padStart(2, '0')}</strong><small>Unique keys</small></div>
            <div className="stat-card"><span>TREE HEIGHT</span><strong>{stats.height.toString().padStart(2, '0')}</strong><small>Number of levels</small></div>
            <div className="stat-card"><span>ROOT</span><strong className="root-value">{root ? (Array.isArray(root.keys) ? root.keys.join(' · ') : root.value) : '—'}</strong><small>Top-level key{activeTree === 'B-Tree' ? 's' : ''}</small></div>
          </div>

          <section className="visual-card">
            <div className="visual-card-header">
              <div><h3>Tree visualization</h3></div>
              <div className="zoom-controls">
                <button disabled={zoom <= 0.4} onClick={() => changeZoom(zoom - 0.1)} aria-label="Zoom out">−</button>
                <span>{Math.round(zoom * 100)}%</span>
                <button disabled={zoom >= 2.5} onClick={() => changeZoom(zoom + 0.1)} aria-label="Zoom in">+</button>
                <button className="zoom-reset" onClick={() => changeZoom(1)}>Reset</button>
              </div>
            </div>
            <div className="canvas-wrap">
              <div className="canvas-grid" />
              {backendError && !engineState ? (
                <div className="empty-tree"><strong>C++ backend is not connected</strong><span>Run <code>npm run backend</code> in a second terminal, then reload.</span></div>
              ) : (
                <TreeCanvas
                  root={root}
                  selected={selected}
                  tree={activeTree}
                  zoom={zoom}
                  colorEvents={colorEvents}
                  onWheel={handleWheel}
                  onSelect={value => {
                    setSelected(value)
                    setDeletePrompt(false)
                    setMessage(`Key ${value} selected. Confirm deletion from the panel when ready.`)
                  }}
                />
              )}
            </div>
          </section>

          <section className="sequence-card">
            <div className="sequence-heading"><div><h3>In-order traversal</h3><p>Keys in ascending order</p></div><span>{values.length} KEYS</span></div>
            <div className="sequence-values">
              {values.length ? values.map(value => (
                <button key={value} className={selected === value ? 'sequence-value selected-value' : 'sequence-value'} onClick={() => {
                  setSelected(value)
                  setDeletePrompt(false)
                  setMessage(`Key ${value} selected.`)
                }}>{value}</button>
              )) : <span className="sequence-empty">No keys in the tree yet.</span>}
            </div>
          </section>
        </section>
      </main>

    </main>
  )
}

export default App
