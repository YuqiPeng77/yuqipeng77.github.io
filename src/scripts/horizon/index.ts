import { mountScene } from './scene.js'

const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-scene]')
if (canvas) mountScene(canvas, { mode: canvas.dataset.scene })
