import test from 'node:test'
import assert from 'node:assert/strict'
import {
  COLS,
  ROWS,
  PIECES,
  SHAPES,
  createGame,
  move,
  rotate,
  softDrop,
  hardDrop,
  tick,
  hold,
  getDropInterval,
} from '../src/game.js'

const rngFor = (index) => () => index / PIECES.length
const seqRng = (...values) => {
  let i = 0
  return () => values[i++ % values.length]
}

const newGame = (typeIndex = 3) => createGame(rngFor(typeIndex))

function place(game, type, x, y) {
  game.current = { type, matrix: SHAPES[type].map((row) => row.slice()), x, y }
  game.canHold = true
}

function fillRow(board, row, skip = []) {
  for (let c = 0; c < COLS; c++) {
    if (!skip.includes(c)) board[row][c] = 'O'
  }
}

test('createGame starts empty with a valid piece and next piece', () => {
  const game = newGame()
  assert.equal(game.score, 0)
  assert.equal(game.lines, 0)
  assert.equal(game.level, 1)
  assert.equal(game.gameOver, false)
  assert.ok(PIECES.includes(game.current.type))
  assert.ok(PIECES.includes(game.next))
  assert.equal(game.hold, null)
  assert.equal(game.canHold, true)
  for (const row of game.board) {
    assert.ok(row.every((cell) => cell === 0))
  }
})

test('move left/right and stops at walls', () => {
  const game = newGame(3) // O
  assert.equal(game.current.x, 4)
  assert.equal(move(game, -1), true)
  assert.equal(game.current.x, 3)
  for (let i = 0; i < 5; i++) move(game, -1)
  assert.equal(game.current.x, 0)
  assert.equal(move(game, -1), false)
  assert.equal(game.current.x, 0)
  for (let i = 0; i < 8; i++) move(game, 1)
  assert.equal(game.current.x, 8)
  assert.equal(move(game, 1), false)
  assert.equal(game.current.x, 8)
})

test('move is blocked by settled blocks', () => {
  const game = newGame(3) // O
  game.current.y = 18
  game.board[19][4] = 'O'
  assert.equal(move(game, -1), false)
  assert.equal(game.current.x, 4)
})

test('rotate works and wall-kicks at the right wall', () => {
  const game = newGame(3) // O: rotation is a no-op shape but must succeed
  const before = game.current.matrix.map((row) => row.join(''))
  assert.equal(rotate(game, 1), true)
  assert.deepEqual(game.current.matrix.map((row) => row.join('')), before)

  const j = createGame(rngFor(1)) // J
  place(j, 'J', 8, 17)
  assert.equal(rotate(j, 1), true)
  assert.equal(j.current.x, 7)
})

test('rotate counter-clockwise changes the matrix', () => {
  const game = newGame(5) // T
  const before = game.current.matrix.map((row) => row.join(''))
  assert.equal(rotate(game, -1), true)
  assert.notDeepEqual(game.current.matrix.map((row) => row.join('')), before)
})

test('softDrop moves down one row and stops at the floor', () => {
  const game = newGame(3)
  const startY = game.current.y
  assert.equal(softDrop(game), true)
  assert.equal(game.current.y, startY + 1)
  while (softDrop(game)) {}
  assert.equal(softDrop(game), false)
  assert.equal(game.current.y, 18)
})

test('hardDrop locks the piece, scores the drop and spawns the next', () => {
  const game = newGame(3)
  const scoreBefore = game.score
  const dropped = hardDrop(game)
  assert.equal(dropped, 18)
  assert.equal(game.score, scoreBefore + 36)
  assert.deepEqual(game.board[19].slice(4, 6), ['O', 'O'])
  assert.ok(game.current)
  assert.equal(game.canHold, true)
})

test('clearing one line scores 100 and empties the row', () => {
  const game = newGame(0) // I
  place(game, 'I', 0, 0)
  fillRow(game.board, 19, [0, 1, 2, 3])
  const scoreBefore = game.score
  hardDrop(game)
  assert.equal(game.lines, 1)
  assert.equal(game.score, scoreBefore + 36 + 100)
  assert.ok(game.board[19].every((cell) => cell === 0))
})

test('clearing four lines scores 800', () => {
  const game = newGame(0) // I
  rotate(game, 1) // vertical
  game.current.x = 0
  game.current.y = 16
  for (const row of [16, 17, 18, 19]) fillRow(game.board, row, [2])
  hardDrop(game)
  assert.equal(game.lines, 4)
  assert.equal(game.score, 800)
  assert.ok(game.board[19].every((cell) => cell === 0))
})

test('level increases every 10 lines', () => {
  const game = newGame(0)
  game.lines = 9
  place(game, 'I', 0, 0)
  fillRow(game.board, 19, [0, 1, 2, 3])
  hardDrop(game)
  assert.equal(game.lines, 10)
  assert.equal(game.level, 2)
})

test('tick locks when the piece cannot fall and clears lines', () => {
  const game = newGame(0)
  place(game, 'I', 0, 18)
  fillRow(game.board, 19, [0, 1, 2, 3])
  tick(game)
  assert.equal(game.lines, 1)
  assert.ok(game.board[19].every((cell) => cell === 0))
})

test('game over when a new piece cannot spawn', () => {
  const game = newGame(3)
  for (let r = 0; r < ROWS; r++) {
    for (let c = 1; c < COLS; c++) game.board[r][c] = 'O'
  }
  tick(game)
  assert.equal(game.gameOver, true)
  assert.equal(game.current, null)
})

test('hold swaps pieces once per lock', () => {
  const game = createGame(seqRng(0.1, 0.5, 0.7, 0.1)) // next I, current O
  assert.equal(game.current.type, 'I')
  assert.equal(game.next, 'O')

  assert.equal(hold(game), true)
  assert.equal(game.hold, 'I')
  assert.equal(game.current.type, 'O')
  assert.equal(game.canHold, false)

  assert.equal(hold(game), false) // blocked until the piece locks
  assert.equal(game.hold, 'I')

  hardDrop(game) // locks O, spawns S
  assert.equal(game.canHold, true)
  assert.equal(hold(game), true)
  assert.equal(game.hold, 'S')
  assert.equal(game.current.type, 'I')
})

test('drop interval decreases with level and floors at 80ms', () => {
  assert.equal(getDropInterval(1), 800)
  assert.equal(getDropInterval(10), 170)
  assert.equal(getDropInterval(100), 80)
})
