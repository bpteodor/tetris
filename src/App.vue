<template>
  <div class="game">
    <aside class="panel left">
      <div class="box">
        <h2>Hold</h2>
        <div class="mini">
          <div
            v-for="index in 16"
            :key="index"
            class="mini-cell"
            :class="colorClass(holdMatrix[index - 1])"
          />
        </div>
      </div>
      <div class="box">
        <h2>Next</h2>
        <div class="mini">
          <div
            v-for="index in 16"
            :key="index"
            class="mini-cell"
            :class="colorClass(nextMatrix[index - 1])"
          />
        </div>
      </div>
    </aside>

    <main class="stage">
      <div class="board-wrap">
        <div class="board">
          <div v-for="(row, r) in displayBoard" :key="r" class="board-row">
            <div
              v-for="(cell, c) in row"
              :key="c"
              class="cell"
              :class="colorClass(cell)"
            />
          </div>
        </div>

        <div v-if="status !== 'playing'" class="overlay">
          <template v-if="status === 'ready'">
            <h2>Tetris</h2>
            <p>Press Enter or Start to play</p>
            <button type="button" @click="start">Start</button>
          </template>
          <template v-else-if="status === 'paused'">
            <h2>Paused</h2>
            <p>Press P or Resume to continue</p>
            <button type="button" @click="togglePause">Resume</button>
          </template>
          <template v-else>
            <h2>Game Over</h2>
            <p>Score: {{ game.score }} · Lines: {{ game.lines }}</p>
            <button type="button" @click="start">Play Again</button>
          </template>
        </div>
      </div>
    </main>

    <aside class="panel right">
      <div class="box">
        <h2>Score</h2>
        <p class="value">{{ game.score }}</p>
      </div>
      <div class="box">
        <h2>Lines</h2>
        <p class="value">{{ game.lines }}</p>
      </div>
      <div class="box">
        <h2>Level</h2>
        <p class="value">{{ game.level }}</p>
      </div>
      <div class="box">
        <h2>Controls</h2>
        <ul class="keys">
          <li>&lt;- -&gt; Move</li>
          <li>Down Soft drop</li>
          <li>Up / X Rotate</li>
          <li>Z Rotate CCW</li>
          <li>Space Hard drop</li>
          <li>C / Shift Hold</li>
          <li>P Pause</li>
          <li>Enter Start / Restart</li>
        </ul>
      </div>
    </aside>
  </div>
</template>

<script>
import {
  COLS,
  ROWS,
  SHAPES,
  createGame,
  move,
  rotate,
  softDrop,
  hardDrop,
  tick,
  hold,
  getDropInterval,
} from './game.js'

export default {
  name: 'App',
  data() {
    return {
      game: createGame(),
      status: 'ready',
      accumulator: 0,
      lastFrame: 0,
      rafId: null,
    }
  },
  computed: {
    displayBoard() {
      const board = this.game.board.map((row) => row.slice())
      const piece = this.game.current
      if (piece && !this.game.gameOver) {
        for (let r = 0; r < piece.matrix.length; r++) {
          for (let c = 0; c < piece.matrix[r].length; c++) {
            if (!piece.matrix[r][c]) continue
            const x = piece.x + c
            const y = piece.y + r
            if (y >= 0 && y < ROWS && x >= 0 && x < COLS) board[y][x] = piece.type
          }
        }
      }
      return board
    },
    nextMatrix() {
      return this.previewMatrix(this.game.next)
    },
    holdMatrix() {
      return this.game.hold ? this.previewMatrix(this.game.hold) : Array(16).fill(0)
    },
  },
  watch: {
    'game.gameOver'(isOver) {
      if (isOver) this.status = 'over'
    },
  },
  mounted() {
    window.addEventListener('keydown', this.onKeyDown)
    this.rafId = requestAnimationFrame(this.loop)
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.onKeyDown)
    cancelAnimationFrame(this.rafId)
  },
  methods: {
    previewMatrix(type) {
      const shape = SHAPES[type]
      const cells = Array(16).fill(0)
      const width = shape[0].length
      const height = shape.length
      const offsetX = Math.floor((4 - width) / 2)
      const offsetY = Math.floor((4 - height) / 2)
      for (let r = 0; r < height; r++) {
        for (let c = 0; c < width; c++) {
          if (shape[r][c]) cells[(r + offsetY) * 4 + (c + offsetX)] = type
        }
      }
      return cells
    },
    colorClass(cell) {
      return cell ? cell.toLowerCase() : 'empty'
    },
    start() {
      this.game = createGame()
      this.status = 'playing'
      this.accumulator = 0
      this.lastFrame = 0
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    },
    togglePause() {
      if (this.status === 'playing') this.status = 'paused'
      else if (this.status === 'paused') this.status = 'playing'
    },
    loop(timestamp) {
      if (!this.lastFrame) this.lastFrame = timestamp
      const dt = Math.min(timestamp - this.lastFrame, 250)
      this.lastFrame = timestamp

      if (this.status === 'playing' && this.game.current && !this.game.gameOver) {
        this.accumulator += dt
        const interval = getDropInterval(this.game.level)
        while (this.accumulator >= interval) {
          this.accumulator -= interval
          tick(this.game)
          if (this.status !== 'playing' || this.game.gameOver) break
        }
      }
      this.rafId = requestAnimationFrame(this.loop)
    },
    onKeyDown(event) {
      const handled = [
        'ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp',
        'KeyX', 'KeyZ', 'Space', 'KeyC', 'ShiftLeft', 'ShiftRight', 'KeyP',
      ]
      if (handled.includes(event.code)) event.preventDefault()

      if (event.code === 'Enter') {
        if (this.status === 'ready' || this.status === 'over') this.start()
        else if (this.status === 'paused') this.togglePause()
        return
      }
      if (event.code === 'KeyP') {
        if (this.status === 'playing' || this.status === 'paused') this.togglePause()
        return
      }
      if (this.status !== 'playing') return

      switch (event.code) {
        case 'ArrowLeft': move(this.game, -1); break
        case 'ArrowRight': move(this.game, 1); break
        case 'ArrowDown': softDrop(this.game); break
        case 'ArrowUp':
        case 'KeyX': rotate(this.game, 1); break
        case 'KeyZ': rotate(this.game, -1); break
        case 'Space': hardDrop(this.game); break
        case 'KeyC':
        case 'ShiftLeft':
        case 'ShiftRight': hold(this.game); break
        default: break
      }
    },
  },
}
</script>
