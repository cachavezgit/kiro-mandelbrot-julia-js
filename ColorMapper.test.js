/**
 * Unit tests for ColorMapper
 * Tests Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
 */

import { ColorMapper } from './ColorMapper.js';

describe('ColorMapper', () => {
  describe('Constructor and Initialization', () => {
    test('accepts gradient colors and max iterations', () => {
      const colors = ['#0000FF', '#FFFFFF', '#FF0000'];
      const mapper = new ColorMapper(colors, 256);
      
      expect(mapper.maxIterations).toBe(256);
      expect(mapper.gradientColors).toEqual(colors);
      expect(mapper.colorStops).toHaveLength(3);
    });
    
    test('uses default gradient when fewer than 2 colors provided', () => {
      const mapper = new ColorMapper(['#FF0000'], 256);
      
      expect(mapper.gradientColors).toEqual(['#0000FF', '#FFFFFF', '#FF0000']);
      expect(mapper.colorStops).toHaveLength(3);
    });
    
    test('uses default gradient when null colors provided', () => {
      const mapper = new ColorMapper(null, 256);
      
      expect(mapper.gradientColors).toEqual(['#0000FF', '#FFFFFF', '#FF0000']);
    });
  });
  
  describe('getColor() method', () => {
    test('returns black for points that do not escape (iteration === maxIterations)', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
      const color = mapper.getColor(256);
      
      expect(color).toEqual({ r: 0, g: 0, b: 0 });
    });
    
    test('returns RGB values in valid range [0, 255]', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
      
      for (let i = 0; i < 256; i++) {
        const color = mapper.getColor(i);
        
        expect(color.r).toBeGreaterThanOrEqual(0);
        expect(color.r).toBeLessThanOrEqual(255);
        expect(color.g).toBeGreaterThanOrEqual(0);
        expect(color.g).toBeLessThanOrEqual(255);
        expect(color.b).toBeGreaterThanOrEqual(0);
        expect(color.b).toBeLessThanOrEqual(255);
      }
    });
    
    test('produces consistent colors for same iteration count (determinism)', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
      
      const color1 = mapper.getColor(128);
      const color2 = mapper.getColor(128);
      const color3 = mapper.getColor(128);
      
      expect(color1).toEqual(color2);
      expect(color2).toEqual(color3);
    });
    
    test('clamps negative iteration counts to 0', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
      
      const color = mapper.getColor(-10);
      const expectedColor = mapper.getColor(0);
      
      expect(color).toEqual(expectedColor);
    });
    
    test('clamps iteration counts exceeding max to maxIterations', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
      
      const color = mapper.getColor(300);
      
      // Should return black (maxIterations behavior)
      expect(color).toEqual({ r: 0, g: 0, b: 0 });
    });
    
    test('uses at least 3 distinct colors in gradient', () => {
      const colors = ['#0000FF', '#00FF00', '#FF0000'];
      const mapper = new ColorMapper(colors, 256);
      
      const color1 = mapper.getColor(0);
      const color2 = mapper.getColor(128);
      const color3 = mapper.getColor(255);
      
      expect(color1).not.toEqual(color2);
      expect(color2).not.toEqual(color3);
      expect(color1).not.toEqual(color3);
    });
  });
  
  describe('Gradient Interpolation', () => {
    test('interpolates correctly between color stops', () => {
      const mapper = new ColorMapper(['#000000', '#FFFFFF'], 100);
      
      // At 0%, should be black
      const color0 = mapper.getColor(0);
      expect(color0.r).toBe(0);
      expect(color0.g).toBe(0);
      expect(color0.b).toBe(0);
      
      // At 50%, should be gray
      const color50 = mapper.getColor(50);
      expect(color50.r).toBeGreaterThan(100);
      expect(color50.r).toBeLessThan(155);
      
      // At 99%, should be close to white (not black since 100 is maxIterations)
      const color99 = mapper.getColor(99);
      expect(color99.r).toBeGreaterThan(200);
      expect(color99.g).toBeGreaterThan(200);
      expect(color99.b).toBeGreaterThan(200);
    });
    
    test('handles multiple color stops correctly', () => {
      const mapper = new ColorMapper(['#FF0000', '#00FF00', '#0000FF'], 200);
      
      // At 0%, should be red
      const color0 = mapper.getColor(0);
      expect(color0.r).toBe(255);
      expect(color0.g).toBe(0);
      expect(color0.b).toBe(0);
      
      // At 50%, should be greenish
      const color100 = mapper.getColor(100);
      expect(color100.g).toBeGreaterThan(100);
      
      // At 99.5%, should be blueish
      const color199 = mapper.getColor(199);
      expect(color199.b).toBeGreaterThan(100);
    });
  });
  
  describe('setGradient() method', () => {
    test('updates gradient colors', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF'], 256);
      
      const colorBefore = mapper.getColor(128);
      
      mapper.setGradient(['#FF0000', '#00FF00']);
      
      const colorAfter = mapper.getColor(128);
      
      expect(colorBefore).not.toEqual(colorAfter);
    });
    
    test('rejects invalid gradient (fewer than 2 colors)', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF'], 256);
      const originalGradient = mapper.gradientColors;
      
      mapper.setGradient(['#FF0000']);
      
      // Should keep original gradient
      expect(mapper.gradientColors).toEqual(originalGradient);
    });
  });
  
  describe('setMaxIterations() method', () => {
    test('updates maximum iteration count', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF'], 256);
      
      mapper.setMaxIterations(512);
      
      expect(mapper.maxIterations).toBe(512);
    });
    
    test('rejects non-positive values', () => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF'], 256);
      
      mapper.setMaxIterations(0);
      expect(mapper.maxIterations).toBe(256);
      
      mapper.setMaxIterations(-10);
      expect(mapper.maxIterations).toBe(256);
    });
  });
  
  describe('hexToRgb() method', () => {
    test('converts hex colors correctly', () => {
      const mapper = new ColorMapper(['#0000FF'], 256);
      
      expect(mapper.hexToRgb('#FF0000')).toEqual({ r: 255, g: 0, b: 0 });
      expect(mapper.hexToRgb('#00FF00')).toEqual({ r: 0, g: 255, b: 0 });
      expect(mapper.hexToRgb('#0000FF')).toEqual({ r: 0, g: 0, b: 255 });
      expect(mapper.hexToRgb('#FFFFFF')).toEqual({ r: 255, g: 255, b: 255 });
      expect(mapper.hexToRgb('#000000')).toEqual({ r: 0, g: 0, b: 0 });
    });
    
    test('handles hex colors without # prefix', () => {
      const mapper = new ColorMapper(['#0000FF'], 256);
      
      expect(mapper.hexToRgb('FF0000')).toEqual({ r: 255, g: 0, b: 0 });
    });
  });
});
