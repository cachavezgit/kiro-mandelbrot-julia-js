import { FractalVisualizer } from './FractalVisualizer.js';

document.addEventListener('DOMContentLoaded', () => {
    try {
        const visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
        visualizer.initialize();
    } catch (error) {
        console.error('Failed to initialize application:', error);
    }
});
