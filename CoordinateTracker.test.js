/**
 * Unit tests for CoordinateTracker
 */

import { CoordinateTracker } from './CoordinateTracker.js';

describe('CoordinateTracker', () => {
  const defaultViewport = {
    centerReal: -0.5,
    centerImag: 0,
    width: 3.5,
    height: 2.0
  };
  
  describe('constructor', () => {
    test('initializes with viewport and canvas dimensions', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      expect(tracker.viewport).toEqual(defaultViewport);
      expect(tracker.canvasWidth).toBe(800);
      expect(tracker.canvasHeight).toBe(600);
    });
  });
  
  describe('pixelToComplex', () => {
    test('converts center pixel to viewport center', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      const complex = tracker.pixelToComplex(400, 300);
      
      expect(complex.real).toBeCloseTo(-0.5, 10);
      expect(complex.imag).toBeCloseTo(0, 10);
    });
    
    test('converts corner pixels correctly', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      // Top-left corner
      const topLeft = tracker.pixelToComplex(0, 0);
      expect(topLeft.real).toBeCloseTo(-0.5 - 3.5/2, 10);
      expect(topLeft.imag).toBeCloseTo(0 - 2.0/2, 10);
      
      // Bottom-right corner
      const bottomRight = tracker.pixelToComplex(800, 600);
      expect(bottomRight.real).toBeCloseTo(-0.5 + 3.5/2, 10);
      expect(bottomRight.imag).toBeCloseTo(0 + 2.0/2, 10);
    });
    
    test('clamps out-of-bounds coordinates', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      // Negative coordinates should be clamped to 0
      const negative = tracker.pixelToComplex(-10, -10);
      const zero = tracker.pixelToComplex(0, 0);
      expect(negative).toEqual(zero);
      
      // Coordinates beyond canvas should be clamped to max
      const beyond = tracker.pixelToComplex(1000, 1000);
      const max = tracker.pixelToComplex(800, 600);
      expect(beyond).toEqual(max);
    });
  });
  
  describe('complexToPixel', () => {
    test('converts viewport center to center pixel', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      const pixel = tracker.complexToPixel(-0.5, 0);
      
      expect(pixel.x).toBeCloseTo(400, 10);
      expect(pixel.y).toBeCloseTo(300, 10);
    });
    
    test('converts complex coordinates to correct pixels', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      // Left edge of viewport
      const leftEdge = tracker.complexToPixel(-0.5 - 3.5/2, 0);
      expect(leftEdge.x).toBeCloseTo(0, 10);
      
      // Right edge of viewport
      const rightEdge = tracker.complexToPixel(-0.5 + 3.5/2, 0);
      expect(rightEdge.x).toBeCloseTo(800, 10);
      
      // Top edge of viewport
      const topEdge = tracker.complexToPixel(-0.5, 0 - 2.0/2);
      expect(topEdge.y).toBeCloseTo(0, 10);
      
      // Bottom edge of viewport
      const bottomEdge = tracker.complexToPixel(-0.5, 0 + 2.0/2);
      expect(bottomEdge.y).toBeCloseTo(600, 10);
    });
  });
  
  describe('coordinate transformation round-trip', () => {
    test('pixelToComplex and complexToPixel are inverse operations', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      // Test various pixel coordinates
      const testPixels = [
        { x: 0, y: 0 },
        { x: 400, y: 300 },
        { x: 800, y: 600 },
        { x: 200, y: 150 },
        { x: 600, y: 450 }
      ];
      
      testPixels.forEach(pixel => {
        const complex = tracker.pixelToComplex(pixel.x, pixel.y);
        const backToPixel = tracker.complexToPixel(complex.real, complex.imag);
        
        expect(backToPixel.x).toBeCloseTo(pixel.x, 5);
        expect(backToPixel.y).toBeCloseTo(pixel.y, 5);
      });
    });
    
    test('complexToPixel and pixelToComplex are inverse operations', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      // Test various complex coordinates
      const testComplex = [
        { real: -0.5, imag: 0 },
        { real: -2.25, imag: -1.0 },
        { real: 1.25, imag: 1.0 },
        { real: 0, imag: 0.5 },
        { real: -1.0, imag: -0.5 }
      ];
      
      testComplex.forEach(complex => {
        const pixel = tracker.complexToPixel(complex.real, complex.imag);
        const backToComplex = tracker.pixelToComplex(pixel.x, pixel.y);
        
        expect(backToComplex.real).toBeCloseTo(complex.real, 5);
        expect(backToComplex.imag).toBeCloseTo(complex.imag, 5);
      });
    });
  });
  
  describe('updateViewport', () => {
    test('updates viewport parameters', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      const newViewport = {
        centerReal: 0,
        centerImag: 0,
        width: 2.0,
        height: 2.0
      };
      
      tracker.updateViewport(newViewport);
      expect(tracker.viewport).toEqual(newViewport);
      
      // Verify transformation uses new viewport
      const complex = tracker.pixelToComplex(400, 300);
      expect(complex.real).toBeCloseTo(0, 10);
      expect(complex.imag).toBeCloseTo(0, 10);
    });
    
    test('rejects invalid viewport with zero dimensions', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const invalidViewport = {
        centerReal: 0,
        centerImag: 0,
        width: 0,
        height: 2.0
      };
      
      tracker.updateViewport(invalidViewport);
      
      // Viewport should not be updated
      expect(tracker.viewport).toEqual(defaultViewport);
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });
    
    test('rejects invalid viewport with negative dimensions', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      const invalidViewport = {
        centerReal: 0,
        centerImag: 0,
        width: 2.0,
        height: -1.0
      };
      
      tracker.updateViewport(invalidViewport);
      
      // Viewport should not be updated
      expect(tracker.viewport).toEqual(defaultViewport);
      expect(consoleSpy).toHaveBeenCalled();
      
      consoleSpy.mockRestore();
    });
  });
  
  describe('updateDimensions', () => {
    test('updates canvas dimensions', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      tracker.updateDimensions(1920, 1080);
      
      expect(tracker.canvasWidth).toBe(1920);
      expect(tracker.canvasHeight).toBe(1080);
      
      // Verify transformation uses new dimensions
      const complex = tracker.pixelToComplex(960, 540);
      expect(complex.real).toBeCloseTo(-0.5, 10);
      expect(complex.imag).toBeCloseTo(0, 10);
    });
    
    test('ignores invalid dimensions', () => {
      const tracker = new CoordinateTracker(defaultViewport, 800, 600);
      
      tracker.updateDimensions(0, 600);
      expect(tracker.canvasWidth).toBe(800);
      expect(tracker.canvasHeight).toBe(600);
      
      tracker.updateDimensions(800, -100);
      expect(tracker.canvasWidth).toBe(800);
      expect(tracker.canvasHeight).toBe(600);
    });
  });
  
  describe('coordinate precision', () => {
    test('maintains precision with various viewport sizes', () => {
      const viewports = [
        { centerReal: 0, centerImag: 0, width: 4.0, height: 4.0 },
        { centerReal: -0.5, centerImag: 0, width: 0.001, height: 0.001 },
        { centerReal: 0.25, centerImag: 0.5, width: 0.0001, height: 0.0001 }
      ];
      
      viewports.forEach(viewport => {
        const tracker = new CoordinateTracker(viewport, 800, 600);
        
        // Test center pixel
        const complex = tracker.pixelToComplex(400, 300);
        const backToPixel = tracker.complexToPixel(complex.real, complex.imag);
        
        expect(backToPixel.x).toBeCloseTo(400, 5);
        expect(backToPixel.y).toBeCloseTo(300, 5);
      });
    });
  });
});
