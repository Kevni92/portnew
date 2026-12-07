import { mountGlobe } from './render/globe';
import './ui/styles.css';

const canvas = document.querySelector<HTMLCanvasElement>('#world-canvas');
const error = document.querySelector<HTMLParagraphElement>('#world-error');

if (canvas && error) {
  mountGlobe(canvas, (available) => {
    error.textContent = available ? '' : 'Die 3D-Vorschau benötigt eine verfügbare WebGL-2-Grafik.';
    error.hidden = available;
    canvas.hidden = !available;
  });
}
