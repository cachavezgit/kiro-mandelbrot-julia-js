/**
 * Unit tests for MandelbrotRenderer
 * 
 * Tests Requirements: 1.1, 1.2, 1.3, 1.5, 10.4, 10.5
 */

import { MandelbrotRenderer } from './MandelbrotRenderer.js';
import { ColorMapper } from './ColorMapper.js';

// Mock canvas for testing
class MockCanvas {
  constructor(width = 800, height = 600) {
    this.width = width;
    this.height = height;
    this.imageData = null;
  }
  
  getContext(type) {
    if (type === '2d') {
      return {
        createImageData: (width, height) => {
          const data = new Uint8ClampedArray(width * height * 4);
          return { data, width, height };
        },
        putImageData: (imageData, x, y) => {
          this.imageData = imageData;
        }
      };
    }
    return null;
  }
}

describe('MandelbrotRenderer', () => {
  let canvas;
  let colorMapper;
  let renderer;
  
  beforeEach(() => {
    canvas = new MockCanvas(800, 600);
    colorMapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
    renderer = new MandelbrotRenderer(canvas, colorMapper, 256);
  });
  
  describe('Constructor', () => {
    test('initializes with valid canvas and color mapper', () => {
      expect(renderer.canvas).toBe(canvas);
      expect(renderer.colorMapper).toBe(colorMapper);
      expect(renderer.maxIterations).toBe(256);
      expect(renderer.escapeRadius).toBe(2.0);
    });
    
    test('throws error when canvas is null', () => {
      expect(() => {
        new MandelbrotRenderer(null, colorMapper);
      }).toThrow('Canvas initialization failed');
    });
    
    test('throws error when canvas context is unavailable', () => {
      const badCanvas = {
        getContext: () => null
      };
      
      expect(() => {
        new MandelbrotRenderer(badCanvas, colorMapper);
      }).toThrow('Canvas initialization failed');
    });
    
    test('uses default maxIterations of 256 when not specified', () => {
      const defaultRenderer = new MandelbrotRenderer(canvas, colorMapper);
      expect(defaultRenderer.maxIterations).toBe(256);
    });
  });
  
  describe('computeIterations', () => {
    test('returns maxIterations for point (0, 0) which is in the set', () => {
      // Point (0, 0) is in the Mandelbrot set
      const iterations = renderer.computeIterations(0, 0);
      expect(iterations).toBe(256);
    });
    
    test('returns low iteration count for point far outside the set', () => {
      // Point (2, 2) is far outside the Mandelbrot set
      const iterations = renderer.computeIterations(2, 2);
      expect(iterations).toBeLessThan(10);
    });
    
    test('returns iteration count less than or equal to maxIterations', () => {
      // Test various points
      const testPoints = [
        [0, 0],
        [-1, 0],
        [0.25, 0],
        [-0.5, 0.5],
        [1, 1]
      ];
      
      testPoints.forEach(([real, imag]) => {
        const iterations = renderer.computeIterations(real, imag);
        expect(iterations).toBeGreaterThanOrEqual(0);
        expect(iterations).toBeLessThanOrEqual(256);
      });
    });
    
    test('uses escape radius of 2.0', () => {
      expect(renderer.escapeRadius).toBe(2.0);
    });
  });
  
  describe('render', () => {
    test('renders default viewport centered at (-0.5, 0) with width 3.5', () => {
      const viewport = {
        centerReal: -0.5,
        centerImag: 0,
        width: 3.5,
        height: 2.0
      };
      
      renderer.render(viewport);
      
      // Verify that imageData was created and set
      expect(canvas.imageData).not.toBeNull();
      expect(canvas.imageData.data.length).toBe(800 * 600 * 4);
    });
    
    test('renders all pixels in the canvas', () => {
      const smallCanvas = new MockCanvas(10, 10);
      const smallRenderer = new MandelbrotRenderer(smallCanvas, colorMapper, 256);
      
      const viewport = {
        centerReal: -0.5,
        centerImag: 0,
        width: 3.5,
        height: 2.0
      };
      
      smallRenderer.render(viewport);
      
      // Verify all pixels have been set (alpha channel should be 255)
      const data = smallCanvas.imageData.data;
      for (let i = 3; i < data.length; i += 4) {
        expect(data[i]).toBe(255); // Alpha channel
      }
    });
    
    test('assigns black color to points in the set', () => {
      const smallCanvas = new MockCanvas(1, 1);
      const smallRenderer = new MandelbrotRenderer(smallCanvas, colorMapper, 256);
      
      // Viewport centered exactly at (0, 0) with tiny width
      const viewport = {
        centerReal: 0,
        centerImag: 0,
        width: 0.001,
        height: 0.001
      };
      
      smallRenderer.render(viewport);
      
      const data = smallCanvas.imageData.data;
      // Point (0, 0) should be black
      expect(data[0]).toBe(0);  // Red
      expect(data[1]).toBe(0);  // Green
      expect(data[2]).toBe(0);  // Blue
      expect(data[3]).toBe(255); // Alpha
    });
    
    test('uses color mapper for visualization', () => {
      const viewport = {
        centerReal: -0.5,
        centerImag: 0,
        width: 3.5,
        height: 2.0
      };
      
      renderer.render(viewport);
      
      // Verify that colors are in valid RGB range
      const data = canvas.imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        expect(data[i]).toBeGreaterThanOrEqual(0);     // Red
        expect(data[i]).toBeLessThanOrEqual(255);
        expect(data[i + 1]).toBeGreaterThanOrEqual(0); // Green
        expect(data[i + 1]).toBeLessThanOrEqual(255);
        expect(data[i + 2]).toBeGreaterThanOrEqual(0); // Blue
        expect(data[i + 2]).toBeLessThanOrEqual(255);
        expect(data[i + 3]).toBe(255);                 // Alpha
      }
    });
  });
  
  describe('setMaxIterations', () => {
    test('updates maxIterations when given valid value', () => {
      renderer.setMaxIterations(512);
      expect(renderer.maxIterations).toBe(512);
    });
    
    test('ignores invalid maxIterations (zero or negative)', () => {
      renderer.setMaxIterations(0);
      expect(renderer.maxIterations).toBe(256); // Should remain unchanged
      
      renderer.setMaxIterations(-10);
      expect(renderer.maxIterations).toBe(256); // Should remain unchanged
    });
  });
});
