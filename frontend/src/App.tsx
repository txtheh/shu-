import { useMemo, useState } from 'react'
import './App.css'

type TreeNode = {
  value: number
  left: TreeNode | null
  right: TreeNode | null
}

function insertNode(node: TreeNode | null, value: number): TreeNode {
  if (!node) return { value, left: null, right: null }
  if (value < node.value) return { ...node, left: insertNode(node.left, value) }
  if (value > node.value) return { ...node, right: insertNode(node.right, value) }
  return node
}

function findMin(node: TreeNode): TreeNode {
  let current = node
  while (current.left) current = current.left
  return current
}

function eraseNode(node: TreeNode | null, value: number): TreeNode | null {
  if (!node) return null
  if (value < node.value) return { ...node, left: eraseNode(node.left, value) }
  if (value > node.value) return { ...node, right: eraseNode(node.right, value) }
  if (!node.left) return node.right
  if (!node.right) return node.left
  const successor = findMin(node.right)
  return { ...node, value: successor.value, right: eraseNode(node.right, successor.value) }
}

function getStats(node: TreeNode | null): { count: number; height: number } {
  if (!node) return { count: 0, height: 0 }
  const left = getStats(node.left)
  const right = getStats(node.right)
  return { count: left.count + right.count + 1, height: Math.max(left.height, right.height) + 1 }
}

function collectInOrder(node: TreeNode | null, values: number[] = []): number[] {
  if (!node) return values
  collectInOrder(node.left, values)
  values.push(node.value)
  collectInOrder(node.right, values)
  return values
}

function TreeCanvas({ root, selected, onSelect }: {
  root: TreeNode | null
  selected: number | null
  onSelect: (value: number) => void
}) {
  const nodes = useMemo(() => {
    const result: { value: number; x: number; y: number; parentX?: number; parentY?: number }[] = []
    const walk = (
      node: TreeNode | null,
      depth: number,
      min: number,
      max: number,
      parent?: { x: number; y: number },
    ) => {
      if (!node) return
      const x = (min + max) / 2
      const y = 58 + depth * 104
      result.push({ value: node.value, x, y, parentX: parent?.x, parentY: parent?.y })
      walk(node.left, depth + 1, min, x, { x, y })
      walk(node.right, depth + 1, x, max, { x, y })
    }
    walk(root, 0, 55, 945)
    return result
  }, [root])

  if (!root) {
    return (
      <div className="empty-tree">
        <div className="empty-tree-mark">⌘</div>
        <strong>Your tree is empty</strong>
        <span>Insert a key from the left panel to start building your Binary Search Tree.</span>
      </div>
    )
  }

  return (
    <svg className="tree-svg" viewBox="0 0 1000 480" role="img" aria-label="Binary Search Tree">
      {nodes.filter(node => node.parentX !== undefined).map(node => (
        <line
          key={`edge-${node.value}`}
          x1={node.parentX}
          y1={node.parentY! + 24}
          x2={node.x}
          y2={node.y - 24}
          className="tree-edge"
        />
      ))}
      {nodes.map(node => (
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
          <circle
            cx={node.x}
            cy={node.y}
            r="24"
            className={selected === node.value ? 'node-circle selected' : 'node-circle'}
          />
          <text x={node.x} y={node.y + 5} className="node-label">{node.value}</text>
        </g>
      ))}
    </svg>
  )
}

const treeTabs = ['BST', 'AVL', 'Red-Black', 'Treap', 'Splay', 'B-Tree']

function App() {
  const [root, setRoot] = useState<TreeNode | null>(() =>
    [8, 3, 10, 1, 6, 9, 14, 4, 7, 13].reduce<TreeNode | null>(
      (tree, value) => insertNode(tree, value),
      null,
    ),
  )
  const [keyInput, setKeyInput] = useState('')
  const [randomCount, setRandomCount] = useState('5')
  const [selected, setSelected] = useState<number | null>(null)
  const [deletePrompt, setDeletePrompt] = useState(false)
  const [message, setMessage] = useState('Click a node to inspect it, or insert a new key.')
  const [activeTree, setActiveTree] = useState('BST')

  const values = useMemo(() => collectInOrder(root), [root])
  const stats = useMemo(() => getStats(root), [root])

  const addKey = () => {
    const value = Number(keyInput)
    if (!keyInput.trim() || !Number.isInteger(value) || value < 0 || value > 10000) {
      setMessage('Enter a whole number between 0 and 10,000.')
      return
    }
    if (values.includes(value)) {
      setMessage(`Key ${value} already exists in this tree.`)
      return
    }
    setRoot(current => insertNode(current, value))
    setSelected(value)
    setDeletePrompt(false)
    setKeyInput('')
    setMessage(`Key ${value} was inserted successfully.`)
  }

  const askDelete = () => {
    if (selected === null || !values.includes(selected)) {
      setMessage('Select a node in the visualization first.')
      return
    }
    setDeletePrompt(true)
    setMessage(`Confirm that you want to delete key ${selected}.`)
  }

  const confirmDelete = () => {
    if (selected === null) return
    const deleted = selected
    setRoot(current => eraseNode(current, deleted))
    setSelected(null)
    setDeletePrompt(false)
    setMessage(`Key ${deleted} was deleted.`)
  }

  const addRandom = () => {
    const amount = Number(randomCount)
    if (!Number.isInteger(amount) || amount < 1 || amount > 100) {
      setMessage('Choose a number between 1 and 100.')
      return
    }
    setRoot(current => {
      let next = current
      const used = new Set(collectInOrder(current))
      let added = 0
      while (added < amount && used.size < 10001) {
        const value = Math.floor(Math.random() * 10001)
        if (!used.has(value)) {
          next = insertNode(next, value)
          used.add(value)
          added++
        }
      }
      return next
    })
    setSelected(null)
    setDeletePrompt(false)
    setMessage(`Added ${amount} random keys.`)
  }

  const clearTree = () => {
    setRoot(null)
    setSelected(null)
    setDeletePrompt(false)
    setMessage('Tree cleared. Insert a key to begin again.')
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="TreeLab home">
          <span className="brand-mark"><i /><i /><i /></span>
          <span>TREE<span className="brand-light">LAB</span></span>
        </a>
        <div className="topbar-center"><span className="live-dot" /> DATA STRUCTURES LAB</div>
        <div className="topbar-right">
          <span className="status-pill"><span /> INTERACTIVE PREVIEW</span>
          <span className="avatar">TL</span>
        </div>
      </header>

      <section className="page-intro">
        <div>
          <div className="eyebrow">DATA STRUCTURES / VISUAL LAB</div>
          <h1>Explore tree structures.</h1>
          <p>Build, inspect, and understand how different search trees work.</p>
        </div>
        <div className="intro-index"><span>LAB SESSION</span><strong>01 <i>/ 06</i></strong></div>
      </section>

      <nav className="tree-tabs" aria-label="Choose a tree structure">
        <span className="tabs-label">STRUCTURE</span>
        {treeTabs.map((tab, index) => (
          <button
            key={tab}
            className={activeTree === tab ? 'tree-tab active' : 'tree-tab'}
            onClick={() => {
              setActiveTree(tab)
              if (tab !== 'BST') setMessage(`${tab} visualization will be connected after the BST layout is complete.`)
              else setMessage('BST selected. Click a node or use the operations panel.')
            }}
          >
            <span className="tab-number">0{index + 1}</span>
            {tab}
            {tab !== 'BST' && <span className="tab-soon">SOON</span>}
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
              onChange={event => setKeyInput(event.target.value)}
              onKeyDown={event => event.key === 'Enter' && addKey()}
            />
            <button className="primary-button" onClick={addKey}>+ Insert key</button>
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
              <button className="delete-button" onClick={askDelete} disabled={selected === null}>Delete selected</button>
            ) : (
              <div className="delete-confirm">
                <span>Delete key {selected}?</span>
                <div><button onClick={() => setDeletePrompt(false)}>Cancel</button><button onClick={confirmDelete}>Confirm</button></div>
              </div>
            )}
          </section>

          <div className="panel-divider" />

          <section className="operation-section">
            <label htmlFor="random-count">RANDOM INSERTION</label>
            <p>Generate multiple unique keys.</p>
            <div className="random-row">
              <input id="random-count" type="number" min="1" max="100" value={randomCount} onChange={event => setRandomCount(event.target.value)} />
              <button className="secondary-button" onClick={addRandom}>Generate</button>
            </div>
            <span className="field-hint">From 1 to 100 values per action.</span>
          </section>

          <div className="panel-bottom">
            <button className="clear-button" onClick={clearTree}>↻ &nbsp;Clear tree</button>
            <div className="message-box"><span>i</span>{message}</div>
          </div>
        </aside>

        <section className="visual-column">
          <div className="tree-title-row">
            <div>
              <div className="eyebrow">CURRENT STRUCTURE / {activeTree.toUpperCase()}</div>
              <h2>{activeTree === 'BST' ? 'Binary Search Tree' : activeTree}</h2>
              <p>{activeTree === 'BST' ? 'Each node is smaller than the values on its right and larger than the values on its left.' : 'This structure will be available in the next development stage.'}</p>
            </div>
            <span className="canvas-status"><i /> LIVE CANVAS</span>
          </div>

          <div className="stats-row">
            <div className="stat-card"><span>TOTAL NODES</span><strong>{stats.count.toString().padStart(2, '0')}</strong><small>Unique keys</small></div>
            <div className="stat-card"><span>TREE HEIGHT</span><strong>{stats.height.toString().padStart(2, '0')}</strong><small>Number of levels</small></div>
            <div className="stat-card"><span>ROOT VALUE</span><strong>{root ? root.value : '—'}</strong><small>Top-level node</small></div>
            <div className="stat-card"><span>ORDER</span><strong className="stat-tag">BST</strong><small>Not self-balancing</small></div>
          </div>

          <section className="visual-card">
            <div className="visual-card-header">
              <div><h3>Tree visualization</h3><p>Click any node to select it</p></div>
              <span className="canvas-hint">● &nbsp; READY</span>
            </div>
            <div className="canvas-wrap">
              <div className="canvas-grid" />
              <TreeCanvas root={activeTree === 'BST' ? root : null} selected={selected} onSelect={value => {
                setSelected(value)
                setDeletePrompt(false)
                setMessage(`Key ${value} selected. Confirm deletion from the panel when ready.`)
              }} />
            </div>
            <div className="visual-legend"><span><i className="legend-node" /> Tree node</span><span><i className="legend-edge" /> Connection</span><span className="zoom-note">Zoom controls will be added next</span></div>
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
