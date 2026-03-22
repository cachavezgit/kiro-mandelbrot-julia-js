/**
 * CoordinateTracker - Converts between pixel coordinates and complex plane coordinates
 * 
 * Validates Requirements: 3.1, 3.3
 */
class CoordinateTracker {
  /**
   * Create a CoordinateTracker
   * @param {Object} viewport - Viewport configuration
   * @param {number} viewport.centerReal - Center of viewport (real axis)
   * @param {number} viewport.centerImag - Center of viewport (imaginary axis)
   * @param {number} viewport.width - Width of viewport in complex plane units
   * @param {number} viewport.height - Height of viewport in complex plane units
   * @param {number} canvasWidth - Canvas width in pixels
   * @param {number} canvasHeight - Canvas height in pixels
   */
  constructor(viewport, canvasWidth, canvasHeight) {
    this.viewport = viewport;
    this.canvasWidth = canvasWidth;
    this.canvasHeight = canvasHeight;
  }
  
  /**
   * Convert pixel coordinates to complex plane coordinates
   * @param {number} pixelX - X coordinate in pixels
   * @param {number} pixelY - Y coordinate in pixels
   * @returns {{real: number, imag: number}} Complex plane coordinates
   */
  pixelToComplex(pixelX, pixelY) {
    // Clamp pixel coordinates to canvas bounds
    pixelX = Math.max(0, Math.min(this.canvasWidth, pixelX));
    pixelY = Math.max(0, Math.min(this.canvasHeight, pixelY));
    
    // Transform pixel coordinates to complex plane coordinates
    // Formula: real = centerReal + (pixelX - canvasWidth/2) * (viewport.width / canvasWidth)
    const real = this.viewport.centerReal + 
                 (pixelX - this.canvasWidth / 2) * (this.viewport.width / this.canvasWidth);
    
    // Formula: imag = centerImag + (pixelY - canvasHeight/2) * (viewport.height / canvasHeight)
    const imag = this.viewport.centerImag + 
                 (pixelY - this.canvasHeight / 2) * (this.viewport.height / this.canvasHeight);
    
    return { real, imag };
  }
  
  /**
   * Convert complex plane coordinates to pixel coordinates (inverse transformation)
   * @param {number} real - Real component of complex coordinate
   * @param {number} imag - Imaginary component of complex coordinate
   * @returns {{x: number, y: number}} Pixel coordinates
   */
  complexToPixel(real, imag) {
    // Inverse transformation: pixelX = (real - centerReal) * (canvasWidth / viewport.width) + canvasWidth/2
    const x = (real - this.viewport.centerReal) * (this.canvasWidth / this.viewport.width) + 
              this.canvasWidth / 2;
    
    // Inverse transformation: pixelY = (imag - centerImag) * (canvasHeight / viewport.height) + canvasHeight/2
    const y = (imag - this.viewport.centerImag) * (this.canvasHeight / this.viewport.height) + 
              this.canvasHeight / 2;
    
    return { x, y };
  }
  
  /**
   * Update viewport parameters
   * @param {Object} viewport - New viewport configuration
   */
  updateViewport(viewport) {
    if (!viewport || viewport.width <= 0 || viewport.height <= 0) {
      console.error('CoordinateTracker: Invalid viewport dimensions. Viewport not updated.');
      return;
    }
    
    this.viewport = viewport;
  }
  
  /**
   * Update canvas dimensions
   * @param {number} width - New canvas width in pixels
   * @param {number} height - New canvas height in pixels
   */
  updateDimensions(width, height) {
    if (width > 0 && height > 0) {
      this.canvasWidth = width;
      this.canvasHeight = height;
    }
  }
}

// Export for use in other modules
export { CoordinateTracker };
