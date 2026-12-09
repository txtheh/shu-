import { createServer } from 'node:http'
import { spawn } from 'node:child_process'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const backendDir = dirname(fileURLToPath(import.meta.url))
const binaryPath = join(backendDir, process.platform === 'win32' ? 'tree-engine.exe' : 'tree-engine')
const sourcePath = join(backendDir, 'tree_engine.cpp')
const port = Number(process.env.BACKEND_PORT || 4174)

function compileEngine() {
  return new Promise((resolve, reject) => {
    const compiler = spawn(process.env.CXX || 'c++', ['-std=c++17', '-O2', sourcePath, '-o', binaryPath], {
      cwd: backendDir,
    })

    let errorOutput = ''

    compiler.stderr.on('data', chunk => {
      errorOutput += chunk.toString()
    })

    compiler.on('error', reject)
    compiler.on('close', code => {
      if (code === 0) {
        resolve()
      } else {
        reject(new Error(errorOutput || `C++ compiler exited with code ${code}`))
      }
    })
  })
}

await compileEngine()

const engine = spawn(binaryPath, [], { cwd: backendDir })
const reader = createInterface({ input: engine.stdout })
let nextResponse = null
let commandQueue = Promise.resolve()

reader.on('line', line => {
  if (nextResponse) {
    const resolve = nextResponse
    nextResponse = null
    resolve(line)
  }
})

engine.stderr.on('data', chunk => {
  process.stderr.write(chunk)
})

engine.on('exit', code => {
  if (nextResponse) {
    const reject = nextResponse
    nextResponse = null
    reject(new Error(`C++ engine stopped with exit code ${code}`))
  }
})

function sendCommand(command) {
  const result = commandQueue.then(() => new Promise((resolve, reject) => {
    if (engine.exitCode !== null) {
      reject(new Error('C++ engine is not running'))
      return
    }

    nextResponse = resolve
    engine.stdin.write(command + '\n', error => {
      if (error) {
        nextResponse = null
        reject(error)
      }
    })
  }))

  commandQueue = result.then(() => undefined, () => undefined)
  return result
}

function sendJson(response, status, data) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  })
  response.end(JSON.stringify(data))
}

async function readBody(request) {
  let body = ''

  for await (const chunk of request) {
    body += chunk.toString()

    if (body.length > 200000) {
      throw new Error('Request body is too large')
    }
  }

  return JSON.parse(body || '{}')
}

const server = createServer(async (request, response) => {
  try {
    if (request.method === 'GET' && request.url === '/api/state') {
      const state = await sendCommand('SNAPSHOT')
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      response.end(state)
      return
    }

    if (request.method === 'POST' && request.url === '/api/operation') {
      const body = await readBody(request)
      const tree = ['BST', 'AVL', 'Red-Black', 'Treap', 'Splay', 'B-Tree'].includes(body.tree) ? body.tree : 'BST'
      let command = ''

      if (body.action === 'insert') {
        if (!Number.isInteger(body.value) || body.value < 0 || body.value > 10000) {
          sendJson(response, 400, { error: 'Key must be an integer from 0 to 10,000.' })
          return
        }

        command = `INSERT ${tree} ${body.value}`
      } else if (body.action === 'insertBatch') {
        if (!Array.isArray(body.values) || body.values.length > 10000 ||
            body.values.some(value => !Number.isInteger(value) || value < 0 || value > 10000)) {
          sendJson(response, 400, { error: 'Provide up to 10,000 integer keys from 0 to 10,000.' })
          return
        }

        command = `INSERT_BATCH ${tree} ${body.values.length} ${body.values.join(' ')}`
      } else if (body.action === 'erase') {
        if (!Number.isInteger(body.value)) {
          sendJson(response, 400, { error: 'Select a valid key to delete.' })
          return
        }

        command = `ERASE ${tree} ${body.value}`
      } else if (body.action === 'reset') {
        command = `RESET ${tree}`
      } else if (body.action === 'sync') {
        command = `SYNC ${body.enabled ? 1 : 0}`
      } else {
        sendJson(response, 400, { error: 'Unknown operation.' })
        return
      }

      const state = await sendCommand(command)
      response.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
      })
      response.end(state)
      return
    }

    sendJson(response, 404, { error: 'Not found.' })
  } catch (error) {
    sendJson(response, 500, {
      error: error instanceof Error ? error.message : 'Backend error.',
    })
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`TreeLab C++ backend running at http://127.0.0.1:${port}`)
})

function shutdown() {
  server.close()
  engine.kill()
}

process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
