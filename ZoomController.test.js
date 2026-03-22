/**
 * Unit tests for ZoomController
 */

import { ZoomController } from './ZoomController.js';

describe('ZoomController', () => {
  const defaultViewport = {
    centerReal: -0.5,
    centerImag: 0,
    width: 3.5,
    height: 2.0
  };
  
  describe('Constructor', () => {
    test('initializes with provided viewport', () => {
      const controller = new ZoomController(defaultViewport);
      const viewport = controller.getCurrentViewport();
      
      expect(viewport.centerReal).toBe(-0.5);
      expect(viewport.centerImag).toBe(0);
      expect(viewport.width).toBe(3.5);
      expect(viewport.height).toBe(2.0);
    });
    
    test('is not animating initially', () => {
      const controller = new ZoomController(defaultViewport);
      expect(controller.isAnimating).toBe(false);
    });
  });
  
  describe('zoom() method', () => {
    test('zooms in by reducing viewport dimensions', () => {
      const controller = new ZoomController(defaultViewport);
      const zoomFactor = 1.2;
      
      controller.zoom('in', { real: 0, imag: 0 }, zoomFactor);
      
      // Animation should be in progress
      expect(controller.isAnimating).toBe(true);
      
      // Target viewport should have smaller dimensions
      expect(controller.targetViewport.width).toBeCloseTo(3.5 / 1.2, 5);
      expect(controller.targetViewport.height).toBeCloseTo(2.0 / 1.2, 5);
    });
    
    test('zooms out by increasing viewport dimensions', () => {
      const controller = new ZoomController(defaultViewport);
      const zoomFactor = 1.2;
      
      controller.zoom('out', { real: 0, imag: 0 }, zoomFactor);
      
      expect(controller.isAnimating).toBe(true);
      expect(controller.targetViewport.width).toBeCloseTo(3.5 * 1.2, 5);
      expect(controller.targetViewport.height).toBeCloseTo(2.0 * 1.2, 5);
    });
    
    test('keeps cursor position fixed in complex plane', () => {
      const controller = new ZoomController(defaultViewport);
      const cursorComplex = { real: 0.5, imag: 0.3 };
      const zoomFactor = 1.2;
      
      controller.zoom('in', cursorComplex, zoomFactor);
      
      // The cursor position should remain at the same complex coordinate
      // This is verified by checking that the center adjusts appropriately
      const widthRatio = (3.5 / 1.2) / 3.5;
      const expectedCenterReal = cursorComplex.real * (1 - widthRatio) + 
                                 defaultViewport.centerReal * widthRatio;
      
      expect(controller.targetViewport.centerReal).toBeCloseTo(expectedCenterReal, 5);
    });
    
    test('clamps zoom factor to valid range [1.1, 1.3]', () => {
      const controller = new ZoomController(defaultViewport);
      
      // Test zoom factor too small
      controller.zoom('in', { real: 0, imag: 0 }, 1.0);
      expect(controller.targetViewport.width).toBeCloseTo(3.5 / 1.1, 5);
      
      // Reset
      controller.cancelAnimation();
      controller.currentViewport = { ...defaultViewport };
      
      // Test zoom factor too large
      controller.zoom('in', { real: 0, imag: 0 }, 2.0);
      expect(controller.targetViewport.width).toBeCloseTo(3.5 / 1.3, 5);
    });
    
    test('prevents zoom beyond precision limits', () => {
      const tinyViewport = {
        centerReal: 0,
        centerImag: 0,
        width: 1.1e-15,
        height: 1.1e-15
      };
      
      const controller = new ZoomController(tinyViewport);
      const result = controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      
      expect(result.success).toBe(false);
      expect(result.message).toContain('Maximum zoom level reached');
      expect(controller.isAnimating).toBe(false);
    });
    
    test('cancels in-progress animation on new zoom', () => {
      const controller = new ZoomController(defaultViewport);
      
      // Start first zoom
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      expect(controller.isAnimating).toBe(true);
      
      const firstTarget = { ...controller.targetViewport };
      
      // Start second zoom before first completes
      controller.zoom('out', { real: 0, imag: 0 }, 1.2);
      
      // Should still be animating but with new target
      expect(controller.isAnimating).toBe(true);
      expect(controller.targetViewport).not.toEqual(firstTarget);
      expect(controller.animationProgress).toBe(0);
    });
  });
  
  describe('getCurrentViewport()', () => {
    test('returns current viewport when not animating', () => {
      const controller = new ZoomController(defaultViewport);
      const viewport = controller.getCurrentViewport();
      
      expect(viewport).toEqual(defaultViewport);
    });
    
    test('returns interpolated viewport during animation', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      
      // Manually set animation progress to 50%
      controller.animationProgress = 0.5;
      
      const viewport = controller.getCurrentViewport();
      
      // Viewport should be halfway between current and target
      const expectedWidth = defaultViewport.width * 0.5 + controller.targetViewport.width * 0.5;
      expect(viewport.width).toBeCloseTo(expectedWidth, 5);
    });
    
    test('interpolation stays within bounds', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      
      // Test at various animation progress points
      for (let progress = 0; progress <= 1.0; progress += 0.1) {
        controller.animationProgress = progress;
        const viewport = controller.getCurrentViewport();
        
        // Width should be between target and original
        expect(viewport.width).toBeGreaterThanOrEqual(controller.targetViewport.width - 0.001);
        expect(viewport.width).toBeLessThanOrEqual(defaultViewport.width + 0.001);
      }
    });
  });
  
  describe('updateAnimation()', () => {
    test('returns false when not animating', () => {
      const controller = new ZoomController(defaultViewport);
      const result = controller.updateAnimation(16);
      
      expect(result).toBe(false);
    });
    
    test('updates animation progress based on deltaTime', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      
      // Update with 150ms (half of 300ms duration)
      controller.updateAnimation(150);
      
      expect(controller.animationProgress).toBeCloseTo(0.5, 5);
      expect(controller.isAnimating).toBe(true);
    });
    
    test('completes animation after full duration', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      const targetViewport = { ...controller.targetViewport };
      
      // Update with full 300ms duration
      const result = controller.updateAnimation(300);
      
      expect(result).toBe(false);
      expect(controller.isAnimating).toBe(false);
      expect(controller.animationProgress).toBe(1.0);
      expect(controller.currentViewport).toEqual(targetViewport);
    });
    
    test('handles multiple small updates', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      
      // Simulate 60fps updates (16.67ms per frame)
      let totalTime = 0;
      let frameCount = 0;
      
      while (controller.updateAnimation(16.67)) {
        totalTime += 16.67;
        frameCount++;
        
        // Safety check to prevent infinite loop
        if (frameCount > 100) break;
      }
      
      // Should complete in approximately 300ms (about 18 frames at 60fps)
      expect(totalTime).toBeGreaterThanOrEqual(283);
      expect(totalTime).toBeLessThan(350);
      expect(controller.isAnimating).toBe(false);
    });
  });
  
  describe('cancelAnimation()', () => {
    test('stops animation and sets current viewport to interpolated position', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      
      // Advance animation to 50%
      controller.updateAnimation(150);
      
      const interpolatedViewport = controller.getCurrentViewport();
      
      controller.cancelAnimation();
      
      expect(controller.isAnimating).toBe(false);
      expect(controller.targetViewport).toBeNull();
      expect(controller.animationProgress).toBe(0);
      expect(controller.currentViewport).toEqual(interpolatedViewport);
    });
    
    test('does nothing when not animating', () => {
      const controller = new ZoomController(defaultViewport);
      
      controller.cancelAnimation();
      
      expect(controller.isAnimating).toBe(false);
      expect(controller.currentViewport).toEqual(defaultViewport);
    });
  });
  
  describe('Edge cases', () => {
    test('handles zoom at viewport edge', () => {
      const controller = new ZoomController(defaultViewport);
      
      // Cursor at far edge of viewport
      const cursorComplex = { 
        real: defaultViewport.centerReal + defaultViewport.width / 2,
        imag: defaultViewport.centerImag + defaultViewport.height / 2
      };
      
      const result = controller.zoom('in', cursorComplex, 1.2);
      
      expect(result.success).toBe(true);
      expect(controller.isAnimating).toBe(true);
    });
    
    test('handles multiple zoom operations in sequence', () => {
      const controller = new ZoomController(defaultViewport);
      
      // Zoom in
      controller.zoom('in', { real: 0, imag: 0 }, 1.2);
      controller.updateAnimation(300);
      
      const afterZoomIn = controller.getCurrentViewport();
      
      // Zoom out
      controller.zoom('out', { real: 0, imag: 0 }, 1.2);
      controller.updateAnimation(300);
      
      const afterZoomOut = controller.getCurrentViewport();
      
      // Should be approximately back to original (within floating point precision)
      expect(afterZoomOut.width).toBeCloseTo(afterZoomIn.width * 1.2, 5);
    });
  });
});
