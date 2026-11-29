import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'

type TreeName = 'BST' | 'AVL' | 'Treap'
type TreeNode = {
  value: number
  left: TreeNode | null
  right: TreeNode | null
  height?: number
  priority?: number
}
type EngineState = {
  synchronized: boolean
  trees: Record<TreeName, TreeNode | null>
}

const treeTabs: { name: string; available: boolean }[] = [
  { name: 'BST', available: true },
  { name: 'AVL', available: true },
  { name: 'Red-Black', available: false },
  { name: 'Treap', available: true },
  { name: 'Splay', available: false },
  { name: 'B-Tree', available: false },
]

function getStats(node: TreeNode | null): { count: number; height: number } {
  if (!node) return { count: 0, height: 0 }
  const left = getStats(node.left)
  const right = getStats(node.right)
  return {
    count: left.count + right.count + 1,
    height: Math.max(left.height, right.height) + 1,
  }
}

function collectInOrder(node: TreeNode | null, values: number[] = []): number[] {
  if (!node) return values
  collectInOrder(node.left, values)
  values.push(node.value)
  collectInOrder(node.right, values)
  return values
}

function TreeCanvas({ root, selected, tree, zoom, onSelect, onWheel }: {
  root: TreeNode | null
  selected: number | null
  tree: TreeName
  zoom: number
  onSelect: (value: number) => void
  onWheel: (direction: number) => void
}) {
  const canvasRef = useRef<HTMLDivElement | null>(null)
  const wheelCallback = useRef(onWheel)
  const [scrollPosition, setScrollPosition] = useState({ left: 0, top: 0 })
  const [scrollLimits, setScrollLimits] = useState({ left: 0, top: 0 })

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

    return () => {
      element.removeEventListener('wheel', handleNativeWheel)
    }
  }, [])

  const layout = useMemo(() => {
    const ordered: TreeNode[] = []
    const collect = (node: TreeNode | null) => {
      if (!node) return
      collect(node.left)
      ordered.push(node)
      collect(node.right)
    }
    collect(root)

    const width = Math.max(1000, (ordered.length + 1) * 100)
    const heightInfo = getStats(root)
    const topPadding = 160
    const height = Math.max(550, heightInfo.height * 108 + topPadding + 45)
    const positions = new Map<number, number>()

    ordered.forEach((node, index) => {
      positions.set(node.value, ((index + 1) * width) / (ordered.length + 1))
    })

    const nodes: {
      value: number
      x: number
      y: number
      parentX?: number
      parentY?: number
      priority?: number
    }[] = []

    const walk = (node: TreeNode | null, depth: number, parent?: { x: number; y: number }) => {
      if (!node) return
      const x = positions.get(node.value) ?? width / 2
      const y = topPadding + depth * 108
      nodes.push({
        value: node.value,
        x,
        y,
        parentX: parent?.x,
        parentY: parent?.y,
        priority: node.priority,
      })
      walk(node.left, depth + 1, { x, y })
      walk(node.right, depth + 1, { x, y })
    }

    walk(root, 0)
    return { nodes, width, height }
  }, [root])

  useEffect(() => {
    const element = canvasRef.current
    if (!element) return

    const updateLimits = () => {
      setScrollLimits({
        left: Math.max(0, element.scrollWidth - element.clientWidth),
        top: Math.max(0, element.scrollHeight - element.clientHeight),
      })
      setScrollPosition({ left: element.scrollLeft, top: element.scrollTop })
    }

    updateLimits()
    const observer = new ResizeObserver(updateLimits)
    observer.observe(element)

    return () => observer.disconnect()
  }, [layout.width, layout.height, zoom])

  if (!root) {
    return (
      <div className="empty-tree">
        <div className="empty-tree-mark">⌘</div>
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
        onScroll={event => {
          const element = event.currentTarget
          setScrollPosition({ left: element.scrollLeft, top: element.scrollTop })
          setScrollLimits({
            left: Math.max(0, element.scrollWidth - element.clientWidth),
            top: Math.max(0, element.scrollHeight - element.clientHeight),
          })
        }}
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
          {layout.nodes.filter(node => node.parentX !== undefined).map(node => (
            <line
              key={`edge-${node.value}`}
              x1={node.parentX}
              y1={node.parentY! + 24}
              x2={node.x}
              y2={node.y - 24}
              className="tree-edge"
            />
          ))}
          {layout.nodes.map(node => (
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
              <title>{tree === 'Treap' ? `Key: ${node.value}; priority: ${node.priority}` : `Key: ${node.value}`}</title>
              <circle
                cx={node.x}
                cy={node.y}
                r="24"
                className={selected === node.value ? 'node-circle selected' : 'node-circle'}
              />
              <text x={node.x} y={node.y + 5} className="node-label">{node.value}</text>
              {tree === 'Treap' && (
                <text x={node.x} y={node.y + 39} className="node-meta">{node.priority}</text>
              )}
            </g>
          ))}
        </svg>
      </div>
      </div>
      <div className="tree-sliders">
        <label className="tree-slider-label">
          <span>Horizontal</span>
          <input
            aria-label="Move tree horizontally"
            type="range"
            min="0"
            max={scrollLimits.left}
            step="1"
            value={Math.min(scrollPosition.left, scrollLimits.left)}
            disabled={scrollLimits.left === 0}
            onChange={event => {
              const left = Number(event.target.value)
              if (canvasRef.current) canvasRef.current.scrollLeft = left
              setScrollPosition(position => ({ ...position, left }))
            }}
          />
        </label>
        <label className="tree-slider-label">
          <span>Vertical</span>
          <input
            aria-label="Move tree vertically"
            type="range"
            min="0"
            max={scrollLimits.top}
            step="1"
            value={Math.min(scrollPosition.top, scrollLimits.top)}
            disabled={scrollLimits.top === 0}
            onChange={event => {
              const top = Number(event.target.value)
              if (canvasRef.current) canvasRef.current.scrollTop = top
              setScrollPosition(position => ({ ...position, top }))
            }}
          />
        </label>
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

  const root = engineState?.trees[activeTree] ?? null
  const values = useMemo(() => collectInOrder(root), [root])
  const stats = useMemo(() => getStats(root), [root])

  const updateState = async (payload?: { action: string; tree?: TreeName; value?: number; values?: number[]; enabled?: boolean }) => {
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
      setMessage(engineState?.synchronized ? `Key ${value} inserted into all active trees.` : `Key ${value} inserted into ${activeTree}.`)
    }
  }

  const askDelete = () => {
    if (selected === null || !values.includes(selected)) {
      setMessage('Select a node in the visualization first.')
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

  const clearTree = async () => {
    const ok = await updateState({ action: 'reset', tree: activeTree })
    if (ok) {
      setSelected(null)
      setDeletePrompt(false)
      setMessage(engineState?.synchronized ? 'All synchronized trees cleared.' : `${activeTree} cleared.`)
    }
  }

  const changeSync = async () => {
    if (!engineState) return
    const enabled = !engineState.synchronized
    const ok = await updateState({ action: 'sync', enabled })
    if (ok) {
      setSelected(null)
      setDeletePrompt(false)
      setMessage(enabled ? 'Trees synchronized. All existing keys were merged.' : 'Synchronization disabled. Trees can now change independently.')
    }
  }

  const changeZoom = (value: number) => {
    setZoom(Math.min(2.5, Math.max(0.4, Number(value.toFixed(2)))))
  }

  const handleWheel = (direction: number) => {
    changeZoom(zoom * (direction < 0 ? 1.1 : 0.9))
  }

  const activeTreeName = activeTree === 'BST' ? 'Binary Search Tree' : activeTree === 'AVL' ? 'AVL Tree' : 'Treap'

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TreeLab home">
          <span className="brand-mark"><i /><i /><i /></span>
          <span>TREE<span className="brand-light">LAB</span></span>
        </a>
        <div className="topbar-center"><span className="live-dot" /> DATA STRUCTURES LAB</div>
        <div className="topbar-right">
          <span className="status-pill"><span /> C++ ENGINE</span>
          <span className="avatar">TL</span>
        </div>
      </header>

      <section className="page-intro">
        <div>
          <div className="eyebrow">DATA STRUCTURES / VISUAL LAB</div>
          <h1>Explore tree structures.</h1>
          <p>Build, inspect, and understand how different search trees work.</p>
        </div>
        <div className="intro-index"><span>CONNECTED TREES</span><strong>03 <i>/ 06</i></strong></div>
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
              setActiveTree(tab.name as TreeName)
              setSelected(null)
              setDeletePrompt(false)
              setZoom(1)
              setMessage(`${tab.name} selected. The displayed tree comes from the C++ engine.`)
            }}
          >
            <span className="tab-number">0{index + 1}</span>
            {tab.name}
            {!tab.available && <span className="tab-soon">SOON</span>}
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
            <p>Add a new value to your tree.</p>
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
            <label>DELETE NODE</label>
            <p>Select a node on the canvas first.</p>
            <div className={selected === null ? 'selected-key empty' : 'selected-key'}>
              <span className="selected-key-symbol">◉</span>
              <span>{selected === null ? 'No node selected' : `Key ${selected} selected`}</span>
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
            <p>Generate multiple unique keys.</p>
            <div className="random-row">
              <input id="random-count" type="number" min="1" max="100" value={randomCount} disabled={busy} onChange={event => setRandomCount(event.target.value)} />
              <button className="secondary-button" disabled={busy || !engineState} onClick={() => void addRandom()}>Generate</button>
            </div>
            <span className="field-hint">From 1 to 100 values per action.</span>
          </section>

          <div className="panel-divider" />

          <section className="sync-section">
            <div><strong>Shared keys</strong><span>{engineState?.synchronized ? 'Changes update all connected trees' : 'Changes affect the selected tree only'}</span></div>
            <button className={engineState?.synchronized ? 'sync-toggle enabled' : 'sync-toggle'} disabled={busy || !engineState} onClick={() => void changeSync()} aria-label="Toggle tree synchronization"><i /></button>
          </section>

          <div className="panel-bottom">
            <button className="clear-button" disabled={busy || !engineState} onClick={() => void clearTree()}>↻ &nbsp;Clear tree</button>
            {backendError && <div className="backend-error">{backendError}</div>}
            <div className="message-box"><span>i</span>{message}</div>
          </div>
        </aside>

        <section className="visual-column">
          <div className="tree-title-row">
            <div>
              <div className="eyebrow">CURRENT STRUCTURE / {activeTree.toUpperCase()}</div>
              <h2>{activeTreeName}</h2>
              <p>{activeTree === 'BST'
                ? 'Each node is smaller than the values on its right and larger than the values on its left.'
                : activeTree === 'AVL'
                  ? 'A self-balancing search tree that keeps subtree heights within one.'
                  : 'A randomized search tree that combines BST ordering with heap priorities.'}</p>
            </div>
            <span className="canvas-status"><i /> {busy ? 'UPDATING' : 'C++ READY'}</span>
          </div>

          <div className="stats-row">
            <div className="stat-card"><span>TOTAL NODES</span><strong>{stats.count.toString().padStart(2, '0')}</strong><small>Unique keys</small></div>
            <div className="stat-card"><span>TREE HEIGHT</span><strong>{stats.height.toString().padStart(2, '0')}</strong><small>Number of levels</small></div>
            <div className="stat-card"><span>ROOT VALUE</span><strong>{root ? root.value : '—'}</strong><small>Top-level node</small></div>
            <div className="stat-card"><span>STRUCTURE</span><strong className="stat-tag">{activeTree === 'BST' ? 'BST' : activeTree === 'AVL' ? 'AVL' : 'TREAP'}</strong><small>{activeTree === 'BST' ? 'Not self-balancing' : 'Self-organizing'}</small></div>
          </div>

          <section className="visual-card">
            <div className="visual-card-header">
              <div><h3>Tree visualization</h3><p>Click a node to select it · Scroll to move · Ctrl + scroll to zoom</p></div>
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
                  onWheel={handleWheel}
                  onSelect={value => {
                    setSelected(value)
                    setDeletePrompt(false)
                    setMessage(`Key ${value} selected. Confirm deletion from the panel when ready.`)
                  }}
                />
              )}
            </div>
            <div className="visual-legend"><span><i className="legend-node" /> Tree node</span><span><i className="legend-edge" /> Connection</span><span className="zoom-note">Zoom: 40%–250%</span></div>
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

      <footer className="page-footer"><span>TREELAB <i>/ INTERACTIVE DATA STRUCTURES</i></span><span>DESIGNED TO MAKE STRUCTURES VISIBLE</span></footer>
    </main>
  )
}

export default App
