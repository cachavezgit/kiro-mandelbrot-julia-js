/**
 * Unit tests for FractalVisualizer
 */

import { FractalVisualizer } from './FractalVisualizer.js';
import { ColorMapper } from './ColorMapper.js';
import { CoordinateTracker } from './CoordinateTracker.js';
import { MandelbrotRenderer } from './MandelbrotRenderer.js';
import { JuliaRenderer } from './JuliaRenderer.js';
import { ZoomController } from './ZoomController.js';

// Mock DOM elements
class MockCanvas {
  constructor() {
    this.width = 800;
    this.height = 600;
    this.parentElement = {
      appendChild: jest.fn()
    };
  }
  
  getContext() {
    return {
      createImageData: (w, h) => ({
        data: new Uint8ClampedArray(w * h * 4),
        width: w,
        height: h
      }),
      putImageData: jest.fn()
    };
  }
  
  addEventListener() {}
  getBoundingClientRect() {
    return {
      left: 0,
      top: 0,
      width: this.width,
      height: this.height
    };
  }
}

describe('FractalVisualizer', () => {
  let visualizer;
  let mandelbrotCanvas;
  let juliaCanvas;
  
  beforeEach(() => {
    // Set up DOM mocks
    mandelbrotCanvas = new MockCanvas();
    juliaCanvas = new MockCanvas();
    
    global.document = {
      getElementById: jest.fn((id) => {
        if (id === 'mandelbrot-canvas') return mandelbrotCanvas;
        if (id === 'julia-canvas') return juliaCanvas;
        return null;
      }),
      createElement: jest.fn(() => ({
        style: {},
        remove: jest.fn()
      })),
      querySelectorAll: jest.fn(() => []),
      body: {
        appendChild: jest.fn()
      }
    };
    
    global.window = {
      innerWidth: 1600,
      innerHeight: 900,
      addEventListener: jest.fn()
    };
    
    global.performance = {
      now: jest.fn(() => 0)
    };
    
    global.requestAnimationFrame = jest.fn();
    global.setTimeout = jest.fn((fn) => fn());
    global.clearTimeout = jest.fn();
    global.Date = {
      now: jest.fn(() => 0)
    };
    
    global.console = {
      log: jest.fn(),
      warn: jest.fn(),
      error: jest.fn()
    };
  });
  
  afterEach(() => {
    if (visualizer && visualizer.animationFrameId) {
      // Clean up animation frame
      visualizer.animationFrameId = null;
    }
  });
  
  describe('Constructor', () => {
    test('creates FractalVisualizer with valid canvas IDs', () => {
      expect(() => {
        visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      }).not.toThrow();
      
      expect(visualizer.mandelbrotCanvas).toBe(mandelbrotCanvas);
      expect(visualizer.juliaCanvas).toBe(juliaCanvas);
    });
    
    test('throws error when canvas elements not found', () => {
      global.document.getElementById = jest.fn(() => null);
      
      expect(() => {
        new FractalVisualizer('invalid-id', 'invalid-id');
      }).toThrow('Canvas initialization failed');
    });
    
    test('initializes with correct default configuration', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      expect(visualizer.config.maxIterations).toBe(256);
      expect(visualizer.config.zoomFactor).toBe(1.2);
      expect(visualizer.config.throttleInterval).toBe(100);
      expect(visualizer.config.debounceDelay).toBe(250);
      expect(visualizer.config.loadingThreshold).toBe(5000);
    });
    
    test('initializes with correct default viewports', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      expect(visualizer.mandelbrotViewport).toEqual({
        centerReal: -0.5,
        centerImag: 0,
        width: 3.5,
        height: 2.0
      });
      
      expect(visualizer.juliaViewport).toEqual({
        centerReal: 0,
        centerImag: 0,
        width: 4.0,
        height: 4.0
      });
    });
    
    test('initializes Julia parameter to (0, 0)', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      expect(visualizer.juliaParameter).toEqual({ real: 0, imag: 0 });
    });
  });
  
  describe('initialize()', () => {
    test('initializes all components successfully', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      expect(() => {
        visualizer.initialize();
      }).not.toThrow();
      
      expect(visualizer.colorMapper).toBeInstanceOf(ColorMapper);
      expect(visualizer.mandelbrotTracker).toBeInstanceOf(CoordinateTracker);
      expect(visualizer.juliaTracker).toBeInstanceOf(CoordinateTracker);
      expect(visualizer.mandelbrotRenderer).toBeInstanceOf(MandelbrotRenderer);
      expect(visualizer.juliaRenderer).toBeInstanceOf(JuliaRenderer);
      expect(visualizer.zoomController).toBeInstanceOf(ZoomController);
    });
    
    test('displays error message on initialization failure', () => {
      // Create visualizer with invalid canvas that will fail during rendering
      mandelbrotCanvas.getContext = jest.fn(() => null);
      
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      expect(() => {
        visualizer.initialize();
      }).toThrow('Canvas initialization failed');
      
      expect(global.document.body.appendChild).toHaveBeenCalled();
    });
  });
  
  describe('updateCoordinateDisplay()', () => {
    test('formats coordinates with 6 decimal places', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      const coordDisplay = { textContent: '' };
      const zoomDisplay = { textContent: '' };
      
      global.document.getElementById = jest.fn((id) => {
        if (id === 'mandelbrot-canvas') return mandelbrotCanvas;
        if (id === 'julia-canvas') return juliaCanvas;
        if (id === 'coordinates-display') return coordDisplay;
        if (id === 'zoom-display') return zoomDisplay;
        return null;
      });
      
      visualizer.initialize();
      
      const complex = { real: -0.123456789, imag: 0.987654321 };
      visualizer.updateCoordinateDisplay(complex, 2.5);
      
      expect(coordDisplay.textContent).toBe('-0.123457 + 0.987654i');
      expect(zoomDisplay.textContent).toBe('2.50x');
    });
    
    test('handles negative imaginary part correctly', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      const coordDisplay = { textContent: '' };
      const zoomDisplay = { textContent: '' };
      
      global.document.getElementById = jest.fn((id) => {
        if (id === 'mandelbrot-canvas') return mandelbrotCanvas;
        if (id === 'julia-canvas') return juliaCanvas;
        if (id === 'coordinates-display') return coordDisplay;
        if (id === 'zoom-display') return zoomDisplay;
        return null;
      });
      
      visualizer.initialize();
      
      const complex = { real: 0.5, imag: -0.25 };
      visualizer.updateCoordinateDisplay(complex, 1.0);
      
      expect(coordDisplay.textContent).toBe('0.500000 - 0.250000i');
    });
  });
  
  describe('getCurrentZoomLevel()', () => {
    test('calculates zoom level correctly', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      const zoomLevel = visualizer.getCurrentZoomLevel();
      
      // Initial zoom level should be 1.0
      expect(zoomLevel).toBeCloseTo(1.0, 5);
    });
  });
  
  describe('onMouseMove() throttling', () => {
    test('stores pending update when within throttle interval', () => {
      let currentTime = 0;
      global.Date.now = jest.fn(() => currentTime);
      
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      // Set lastJuliaUpdate to simulate a recent update
      visualizer.lastJuliaUpdate = 0;
      visualizer.pendingJuliaUpdate = null;
      
      // First update at time 0
      currentTime = 0;
      visualizer.onMouseMove({ clientX: 100, clientY: 100 });
      
      // Second update at time 50ms (within 100ms throttle interval)
      currentTime = 50;
      visualizer.onMouseMove({ clientX: 200, clientY: 200 });
      
      // Pending update should be stored (validates throttling is working)
      expect(visualizer.pendingJuliaUpdate).not.toBeNull();
    });
    
    test('updates immediately when outside throttle interval', () => {
      let currentTime = 0;
      global.Date.now = jest.fn(() => currentTime);
      
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      // Set lastJuliaUpdate to a time in the past
      visualizer.lastJuliaUpdate = 0;
      visualizer.pendingJuliaUpdate = null;
      
      // Update at time 150ms (outside 100ms throttle interval)
      currentTime = 150;
      visualizer.onMouseMove({ clientX: 100, clientY: 100 });
      
      // Should have updated lastJuliaUpdate
      expect(visualizer.lastJuliaUpdate).toBe(150);
      // Should not have pending update
      expect(visualizer.pendingJuliaUpdate).toBeNull();
    });
  });
  
  describe('onResize() debouncing', () => {
    test('debounces resize events with 250ms delay', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      const performResizeSpy = jest.spyOn(visualizer, 'performResize');
      
      // Mock setTimeout to not execute immediately
      const timeouts = [];
      global.setTimeout = jest.fn((fn, delay) => {
        const id = timeouts.length;
        timeouts.push({ fn, delay, id });
        return id;
      });
      
      global.clearTimeout = jest.fn((id) => {
        if (id < timeouts.length) {
          timeouts[id] = null;
        }
      });
      
      // Call onResize multiple times
      visualizer.onResize();
      visualizer.onResize();
      visualizer.onResize();
      
      // Should have cleared previous timeouts (first call has no previous, so 2 clears)
      expect(global.clearTimeout).toHaveBeenCalled();
      
      // Execute the last timeout
      const lastTimeout = timeouts[timeouts.length - 1];
      if (lastTimeout) {
        lastTimeout.fn();
      }
      
      // performResize should only be called once
      expect(performResizeSpy).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('performResize()', () => {
    test('maintains viewport center and zoom level during resize', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      // Zoom in to change the viewport
      const cursorComplex = { real: -0.5, imag: 0 };
      visualizer.zoomController.zoom('in', cursorComplex, 2.0);
      
      // Get viewport and zoom level before resize
      const viewportBefore = visualizer.zoomController.getCurrentViewport();
      const zoomLevelBefore = visualizer.getCurrentZoomLevel();
      
      // Change window size
      global.window.innerWidth = 2000;
      global.window.innerHeight = 1000;
      
      // Perform resize
      visualizer.performResize();
      
      // Get viewport and zoom level after resize
      const viewportAfter = visualizer.zoomController.getCurrentViewport();
      const zoomLevelAfter = visualizer.getCurrentZoomLevel();
      
      // Viewport center should be maintained
      expect(viewportAfter.centerReal).toBeCloseTo(viewportBefore.centerReal, 5);
      expect(viewportAfter.centerImag).toBeCloseTo(viewportBefore.centerImag, 5);
      
      // Zoom level should be maintained
      expect(zoomLevelAfter).toBeCloseTo(zoomLevelBefore, 5);
      
      // Viewport width should be maintained (zoom level is based on width)
      expect(viewportAfter.width).toBeCloseTo(viewportBefore.width, 5);
    });
    
    test('updates canvas dimensions to 50/50 split', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      // Change window size
      global.window.innerWidth = 2000;
      global.window.innerHeight = 1000;
      
      // Perform resize
      visualizer.performResize();
      
      // Canvas dimensions should be 50/50 split
      expect(mandelbrotCanvas.width).toBe(1000);
      expect(mandelbrotCanvas.height).toBe(1000);
      expect(juliaCanvas.width).toBe(1000);
      expect(juliaCanvas.height).toBe(1000);
    });
    
    test('triggers re-render of both canvases', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      const renderMandelbrotSpy = jest.spyOn(visualizer, 'renderMandelbrot');
      const renderJuliaSpy = jest.spyOn(visualizer, 'renderJulia');
      
      // Clear previous calls from initialization
      renderMandelbrotSpy.mockClear();
      renderJuliaSpy.mockClear();
      
      // Perform resize
      visualizer.performResize();
      
      // Both render methods should be called
      expect(renderMandelbrotSpy).toHaveBeenCalledTimes(1);
      expect(renderJuliaSpy).toHaveBeenCalledTimes(1);
    });
  });
  
  describe('setCanvasDimensions()', () => {
    test('sets initial canvas dimensions to 50/50 split', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      global.window.innerWidth = 1600;
      global.window.innerHeight = 900;
      
      visualizer.setCanvasDimensions();
      
      expect(mandelbrotCanvas.width).toBe(800);
      expect(mandelbrotCanvas.height).toBe(900);
      expect(juliaCanvas.width).toBe(800);
      expect(juliaCanvas.height).toBe(900);
    });
  });
  
  describe('Loading indicator', () => {
    test('shows loading indicator after 5 seconds', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      const showLoadingSpy = jest.spyOn(visualizer, 'showLoadingIndicator');
      
      // Start loading indicator
      visualizer.startLoadingIndicator('mandelbrot');
      
      // setTimeout mock calls the function immediately
      expect(showLoadingSpy).toHaveBeenCalledWith('mandelbrot');
    });
    
    test('clears loading indicator on render complete', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      visualizer.initialize();
      
      visualizer.isLoading = true;
      visualizer.clearLoadingIndicator();
      
      expect(visualizer.isLoading).toBe(false);
    });
  });
  
  describe('Error handling', () => {
    test('displays error message', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      const errorDiv = { className: '', textContent: '' };
      global.document.createElement = jest.fn(() => errorDiv);
      
      visualizer.displayError('Test error message');
      
      expect(errorDiv.className).toBe('error-message');
      expect(errorDiv.textContent).toBe('Test error message');
      expect(global.document.body.appendChild).toHaveBeenCalledWith(errorDiv);
    });
    
    test('displays notification message', () => {
      visualizer = new FractalVisualizer('mandelbrot-canvas', 'julia-canvas');
      
      const notification = { 
        className: '', 
        textContent: '',
        remove: jest.fn()
      };
      global.document.createElement = jest.fn(() => notification);
      
      visualizer.displayNotification('Test notification');
      
      expect(notification.className).toBe('notification');
      expect(notification.textContent).toBe('Test notification');
      expect(global.document.body.appendChild).toHaveBeenCalledWith(notification);
    });
  });
});
