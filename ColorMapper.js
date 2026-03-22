/**
 * ColorMapper - Maps iteration counts to RGB color values using gradient interpolation
 * 
 * Validates Requirements: 6.1, 6.2, 6.3, 6.4, 6.5
 */
class ColorMapper {
  /**
   * Create a ColorMapper
   * @param {string[]} gradientColors - Array of hex color strings (e.g., ['#0000FF', '#FFFFFF', '#FF0000'])
   * @param {number} maxIterations - Maximum iteration count for normalization
   */
  constructor(gradientColors, maxIterations) {
    this.maxIterations = maxIterations;
    
    // Validate gradient colors - must have at least 2 colors
    if (!gradientColors || gradientColors.length < 2) {
      console.warn('ColorMapper: Invalid gradient configuration. Using default gradient.');
      this.gradientColors = ['#0000FF', '#FFFFFF', '#FF0000']; // Default: blue → white → red
    } else {
      this.gradientColors = gradientColors;
    }
    
    // Parse hex colors to RGB
    this.colorStops = this.gradientColors.map(hex => this.hexToRgb(hex));
  }
  
  /**
   * Convert hex color string to RGB object
   * @param {string} hex - Hex color string (e.g., '#FF0000')
   * @returns {{r: number, g: number, b: number}} RGB color object
   */
  hexToRgb(hex) {
    // Remove # if present
    hex = hex.replace('#', '');
    
    // Parse hex values
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    
    return { r, g, b };
  }
  
  /**
   * Map iteration count to RGB color
   * @param {number} iterations - Iteration count (0 to maxIterations)
   * @param {number} [zMagnitude] - Optional: magnitude of z for smooth coloring
   * @returns {{r: number, g: number, b: number}} RGB color object
   */
  getColor(iterations, zMagnitude = null) {
    // Clamp iteration count to valid range
    iterations = Math.max(0, Math.min(iterations, this.maxIterations));
    
    // Points that don't escape (in the set) are black
    if (iterations === this.maxIterations) {
      return { r: 0, g: 0, b: 0 };
    }
    
    // Apply smooth iteration count formula if z magnitude is provided
    let smoothIter = iterations;
    if (zMagnitude !== null && zMagnitude > 0) {
      // Smooth coloring formula: iterations + 1 - log2(log2(|z|))
      smoothIter = iterations + 1 - Math.log2(Math.log2(zMagnitude));
    }
    
    // Normalize to [0, 1] range
    const normalizedValue = smoothIter / this.maxIterations;
    
    // Interpolate through gradient color stops
    return this.interpolateGradient(normalizedValue);
  }
  
  /**
   * Interpolate color from gradient based on normalized value
   * @param {number} t - Normalized value (0 to 1)
   * @returns {{r: number, g: number, b: number}} Interpolated RGB color
   */
  interpolateGradient(t) {
    // Clamp t to [0, 1]
    t = Math.max(0, Math.min(1, t));
    
    const numStops = this.colorStops.length;
    
    // Calculate which color stops to interpolate between
    const scaledT = t * (numStops - 1);
    const index = Math.floor(scaledT);
    const localT = scaledT - index;
    
    // Handle edge case: t = 1.0
    if (index >= numStops - 1) {
      return this.colorStops[numStops - 1];
    }
    
    // Get the two color stops to interpolate between
    const color1 = this.colorStops[index];
    const color2 = this.colorStops[index + 1];
    
    // Linear interpolation between the two colors
    const r = Math.round(color1.r + (color2.r - color1.r) * localT);
    const g = Math.round(color1.g + (color2.g - color1.g) * localT);
    const b = Math.round(color1.b + (color2.b - color1.b) * localT);
    
    // Ensure values are in valid range [0, 255]
    return {
      r: Math.max(0, Math.min(255, r)),
      g: Math.max(0, Math.min(255, g)),
      b: Math.max(0, Math.min(255, b))
    };
  }
  
  /**
   * Update gradient configuration
   * @param {string[]} colors - Array of hex color strings
   */
  setGradient(colors) {
    if (!colors || colors.length < 2) {
      console.warn('ColorMapper: Invalid gradient configuration. Keeping current gradient.');
      return;
    }
    
    this.gradientColors = colors;
    this.colorStops = this.gradientColors.map(hex => this.hexToRgb(hex));
  }
  
  /**
   * Update maximum iteration count for normalization
   * @param {number} maxIter - New maximum iteration count
   */
  setMaxIterations(maxIter) {
    if (maxIter > 0) {
      this.maxIterations = maxIter;
    }
  }
}

// Export for use in other modules
export { ColorMapper };
