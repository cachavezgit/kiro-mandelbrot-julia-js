/**
 * Unit tests for JuliaRenderer
 * Validates Requirements: 2.1, 2.2, 2.3, 2.5
 */

import { JuliaRenderer } from './JuliaRenderer.js';
import { ColorMapper } from './ColorMapper.js';

// Mock canvas for testing
class MockCanvas {
  constructor(width = 800, height = 600) {
    this.width = width;
    this.height = height;
    this._imageData = null;
  }
  
  getContext(type) {
    if (type === '2d') {
      return {
        createImageData: (width, height) => {
          const data = new Uint8ClampedArray(width * height * 4);
          return { data, width, height };
        },
        putImageData: (imageData, x, y) => {
          this._imageData = imageData;
        }
      };
    }
    return null;
  }
  
  getImageData() {
    return this._imageData;
  }
}

describe('JuliaRenderer', () => {
  let canvas;
  let colorMapper;
  let renderer;
  
  beforeEach(() => {
    canvas = new MockCanvas(800, 600);
    colorMapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
    renderer = new JuliaRenderer(canvas, colorMapper, 256);
  });
  
  describe('constructor', () => {
    test('initializes with canvas, colorMapper, and maxIterations', () => {
      expect(renderer.canvas).toBe(canvas);
      expect(renderer.colorMapper).toBe(colorMapper);
      expect(renderer.maxIterations).toBe(256);
      expect(renderer.escapeRadius).toBe(2.0);
    });
    
    test('throws error when canvas is null', () => {
      expect(() => {
        new JuliaRenderer(null, colorMapper);
      }).toThrow('Canvas initialization failed');
    });
    
    test('throws error when canvas context is unavailable', () => {
      const badCanvas = {
        getContext: () => null
      };
      
      expect(() => {
        new JuliaRenderer(badCanvas, colorMapper);
      }).toThrow('Canvas initialization failed');
    });
    
    test('uses default maxIterations of 256', () => {
      const defaultRenderer = new JuliaRenderer(canvas, colorMapper);
      expect(defaultRenderer.maxIterations).toBe(256);
    });
  });
  
  describe('computeIterations', () => {
    test('returns maxIterations for point in Julia set (c=0,0, z=0,0)', () => {
      // For c=(0,0), the point z=(0,0) is in the Julia set
      const iterations = renderer.computeIterations(0, 0, 0, 0);
      expect(iterations).toBe(256);
    });
    
    test('returns less than maxIterations for point outside Julia set', () => {
      // For c=(0,0), the point z=(2,2) escapes quickly
      const iterations = renderer.computeIterations(2, 2, 0, 0);
      expect(iterations).toBeLessThan(256);
    });
    
    test('computes correct iterations for various points', () => {
      // Test with c = (-0.7, 0.27) - a classic Julia set parameter
      const c_real = -0.7;
      const c_imag = 0.27;
      
      // Point that should escape
      const iter1 = renderer.computeIterations(1.5, 1.5, c_real, c_imag);
      expect(iter1).toBeLessThan(256);
      
      // Point closer to the set
      const iter2 = renderer.computeIterations(0.1, 0.1, c_real, c_imag);
      expect(iter2).toBeGreaterThan(0);
    });
    
    test('never exceeds maxIterations', () => {
      // Test multiple points to ensure iteration count is bounded
      for (let i = 0; i < 10; i++) {
        const z_real = Math.random() * 4 - 2;
        const z_imag = Math.random() * 4 - 2;
        const c_real = Math.random() * 2 - 1;
        const c_imag = Math.random() * 2 - 1;
        
        const iterations = renderer.computeIterations(z_real, z_imag, c_real, c_imag);
        expect(iterations).toBeLessThanOrEqual(256);
        expect(iterations).toBeGreaterThanOrEqual(0);
      }
    });
  });
  
  describe('render', () => {
    test('renders Julia set for default parameter (0, 0)', () => {
      const viewport = {
        centerReal: 0,
        centerImag: 0,
        width: 4,
        height: 3
      };
      
      renderer.render(0, 0, viewport);
      
      const imageData = canvas.getImageData();
      expect(imageData).not.toBeNull();
      expect(imageData.data.length).toBe(800 * 600 * 4);
      
      // Verify some pixels have been painted (not all transparent)
      let hasColor = false;
      for (let i = 3; i < imageData.data.length; i += 4) {
        if (imageData.data[i] > 0) {
          hasColor = true;
          break;
        }
      }
      expect(hasColor).toBe(true);
    });
    
    test('renders Julia set with different parameter', () => {
      const viewport = {
        centerReal: 0,
        centerImag: 0,
        width: 4,
        height: 3
      };
      
      // Classic Julia set parameter
      renderer.render(-0.7, 0.27, viewport);
      
      const imageData = canvas.getImageData();
      expect(imageData).not.toBeNull();
      
      // Verify canvas has been painted
      let hasColor = false;
      for (let i = 3; i < imageData.data.length; i += 4) {
        if (imageData.data[i] > 0) {
          hasColor = true;
          break;
        }
      }
      expect(hasColor).toBe(true);
    });
    
    test('processes all pixels in the canvas', () => {
      const viewport = {
        centerReal: 0,
        centerImag: 0,
        width: 4,
        height: 3
      };
      
      renderer.render(0, 0, viewport);
      
      const imageData = canvas.getImageData();
      
      // Check that all pixels have alpha = 255 (fully opaque)
      for (let i = 3; i < imageData.data.length; i += 4) {
        expect(imageData.data[i]).toBe(255);
      }
    });
    
    test('renders different Julia sets for different parameters', () => {
      const viewport = {
        centerReal: 0,
        centerImag: 0,
        width: 4,
        height: 3
      };
      
      // Render with first parameter
      renderer.render(0, 0, viewport);
      const imageData1 = canvas.getImageData();
      const pixel1 = imageData1.data[0]; // First red component
      
      // Render with different parameter
      renderer.render(-0.7, 0.27, viewport);
      const imageData2 = canvas.getImageData();
      const pixel2 = imageData2.data[0]; // First red component
      
      // The rendered images should be different
      // (This is a simple check - in practice they will differ in many pixels)
      let isDifferent = false;
      for (let i = 0; i < imageData1.data.length; i++) {
        if (imageData1.data[i] !== imageData2.data[i]) {
          isDifferent = true;
          break;
        }
      }
      expect(isDifferent).toBe(true);
    });
  });
  
  describe('setMaxIterations', () => {
    test('updates maxIterations when value is positive', () => {
      renderer.setMaxIterations(512);
      expect(renderer.maxIterations).toBe(512);
    });
    
    test('does not update maxIterations when value is zero', () => {
      renderer.setMaxIterations(0);
      expect(renderer.maxIterations).toBe(256);
    });
    
    test('does not update maxIterations when value is negative', () => {
      renderer.setMaxIterations(-100);
      expect(renderer.maxIterations).toBe(256);
    });
  });
});
