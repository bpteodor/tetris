export const COLS = 10
export const ROWS = 20
export const EMPTY = 0

export const PIECES = ['I', 'J', 'L', 'O', 'S', 'T', 'Z']

export const SHAPES = {
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
}

const LINE_SCORES = [0, 100, 300, 500, 800]

const SPAWN_X_OFFSET = 0

function randomType(rng) {
  return PIECES[Math.floor(rng() * PIECES.length)]
}

export function getDropInterval(level) {
  return Math.max(80, 800 - (level - 1) * 70)
}

function rotateMatrix(matrix, dir) {
  const n = matrix.length
  const result = Array.from({ length: n }, () => Array(n).fill(0))
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (dir > 0) {
        result[c][n - 1 - r] = matrix[r][c]
      } else {
        result[n - 1 - c][r] = matrix[r][c]
      }
    }
  }
  return result
}

function collides(board, matrix, x, y) {
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue
      const boardX = x + c
      const boardY = y + r
      if (boardX < 0 || boardX >= COLS || boardY >= ROWS) return true
      if (boardY < 0) continue
      if (board[boardY][boardX]) return true
    }
  }
  return false
}

function makePiece(type, rng) {
  const matrix = SHAPES[type].map((row) => row.slice())
  const x = Math.floor((COLS - matrix[0].length) / 2) + SPAWN_X_OFFSET
  return { type, matrix, x, y: 0 }
}

function setCurrent(game, type) {
  game.current = makePiece(type, game.rng)
  if (collides(game.board, game.current.matrix, game.current.x, game.current.y)) {
    game.current = null
    game.gameOver = true
  }
}

function spawnPiece(game) {
  game.current = makePiece(game.next, game.rng)
  game.next = randomType(game.rng)
  game.canHold = true
  if (collides(game.board, game.current.matrix, game.current.x, game.current.y)) {
    game.current = null
    game.gameOver = true
  }
}

function clearLines(board) {
  let cleared = 0
  let row = ROWS - 1
  while (row >= 0) {
    if (board[row].every((cell) => cell !== EMPTY)) {
      board.splice(row, 1)
      board.unshift(Array(COLS).fill(EMPTY))
      cleared += 1
    } else {
      row -= 1
    }
  }
  return cleared
}

function lockPiece(game) {
  const { matrix, x, y, type } = game.current
  for (let r = 0; r < matrix.length; r++) {
    for (let c = 0; c < matrix[r].length; c++) {
      if (!matrix[r][c]) continue
      const boardX = x + c
      const boardY = y + r
      if (boardY >= 0 && boardY < ROWS && boardX >= 0 && boardX < COLS) {
        game.board[boardY][boardX] = type
      }
    }
  }
  const cleared = clearLines(game.board)
  if (cleared > 0) {
    game.score += LINE_SCORES[cleared] * game.level
    game.lines += cleared
    game.level = Math.floor(game.lines / 10) + 1
  }
  spawnPiece(game)
}

export function createGame(rng = Math.random) {
  const game = {
    rng,
    board: Array.from({ length: ROWS }, () => Array(COLS).fill(EMPTY)),
    current: null,
    next: randomType(rng),
    hold: null,
    canHold: true,
    score: 0,
    lines: 0,
    level: 1,
    gameOver: false,
  }
  spawnPiece(game)
  return game
}

export function move(game, dx) {
  if (!game.current || game.gameOver) return false
  const { matrix, x, y } = game.current
  if (collides(game.board, matrix, x + dx, y)) return false
  game.current.x += dx
  return true
}

export function rotate(game, dir = 1) {
  if (!game.current || game.gameOver) return false
  const { matrix, x, y } = game.current
  const rotated = rotateMatrix(matrix, dir)
  for (const dx of [0, -1, 1, -2, 2]) {
    if (!collides(game.board, rotated, x + dx, y)) {
      game.current.matrix = rotated
      game.current.x += dx
      return true
    }
  }
  return false
}

export function softDrop(game) {
  if (!game.current || game.gameOver) return false
  const { matrix, x, y } = game.current
  if (collides(game.board, matrix, x, y + 1)) return false
  game.current.y += 1
  return true
}

export function hardDrop(game) {
  if (!game.current || game.gameOver) return 0
  let dropped = 0
  while (!collides(game.board, game.current.matrix, game.current.x, game.current.y + 1)) {
    game.current.y += 1
    dropped += 1
  }
  game.score += dropped * 2
  lockPiece(game)
  return dropped
}

export function tick(game) {
  if (!game.current || game.gameOver) return false
  if (softDrop(game)) return true
  lockPiece(game)
  return true
}

export function hold(game) {
  if (!game.current || game.gameOver || !game.canHold) return false
  const currentType = game.current.type
  if (game.hold === null) {
    game.hold = currentType
    game.current = makePiece(game.next, game.rng)
    game.next = randomType(game.rng)
  } else {
    const heldType = game.hold
    game.hold = currentType
    game.current = makePiece(heldType, game.rng)
  }
  game.canHold = false
  if (collides(game.board, game.current.matrix, game.current.x, game.current.y)) {
    game.current = null
    game.gameOver = true
  }
  return true
}
