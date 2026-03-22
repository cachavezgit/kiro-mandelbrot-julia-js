/**
 * MandelbrotRenderer - Computes and renders the Mandelbrot set
 * 
 * Validates Requirements: 1.1, 1.2, 1.3, 1.5
 */
class MandelbrotRenderer {
  /**
   * Create a MandelbrotRenderer
   * @param {HTMLCanvasElement} canvas - Canvas element for rendering
   * @param {ColorMapper} colorMapper - Color mapper for visualization
   * @param {number} [maxIterations=256] - Maximum iteration count
   */
  constructor(canvas, colorMapper, maxIterations = 256) {
    if (!canvas) {
      throw new Error('Canvas initialization failed');
    }
    
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    
    if (!this.ctx) {
      throw new Error('Canvas initialization failed');
    }
    
    this.colorMapper = colorMapper;
    this.maxIterations = maxIterations;
    this.escapeRadius = 2.0;
  }
  
  /**
   * Compute iteration count for a single point in the Mandelbrot set
   * Uses the iteration formula: z = z² + c, starting from z = 0
   * @param {number} c_real - Real component of c
   * @param {number} c_imag - Imaginary component of c
   * @returns {number} Iteration count before escape (or maxIterations if doesn't escape)
   */
  computeIterations(c_real, c_imag) {
    let z_real = 0;
    let z_imag = 0;
    let iteration = 0;
    
    const escapeRadiusSquared = this.escapeRadius * this.escapeRadius;
    
    // Iterate z = z² + c until |z| > escapeRadius or max iterations reached
    while (iteration < this.maxIterations) {
      // Calculate z²
      // (a + bi)² = a² - b² + 2abi
      const z_real_squared = z_real * z_real;
      const z_imag_squared = z_imag * z_imag;
      
      // Check escape condition: |z|² = z_real² + z_imag² > escapeRadius²
      if (z_real_squared + z_imag_squared > escapeRadiusSquared) {
        break;
      }
      
      // Compute z² + c
      const new_z_real = z_real_squared - z_imag_squared + c_real;
      const new_z_imag = 2 * z_real * z_imag + c_imag;
      
      z_real = new_z_real;
      z_imag = new_z_imag;
      iteration++;
    }
    
    return iteration;
  }
  
  /**
   * Render the Mandelbrot set for the given viewport
   * @param {Object} viewport - Viewport configuration
   * @param {number} viewport.centerReal - Center of viewport (real axis)
   * @param {number} viewport.centerImag - Center of viewport (imaginary axis)
   * @param {number} viewport.width - Width of viewport in complex plane units
   * @param {number} viewport.height - Height of viewport in complex plane units
   */
  render(viewport) {
    const width = this.canvas.width;
    const height = this.canvas.height;
    
    // Create image data for efficient pixel manipulation
    const imageData = this.ctx.createImageData(width, height);
    const data = imageData.data;
    
    // Iterate over all pixels
    for (let pixelY = 0; pixelY < height; pixelY++) {
      for (let pixelX = 0; pixelX < width; pixelX++) {
        // Convert pixel coordinates to complex plane coordinates
        const c_real = viewport.centerReal + 
                       (pixelX - width / 2) * (viewport.width / width);
        const c_imag = viewport.centerImag + 
                       (pixelY - height / 2) * (viewport.height / height);
        
        // Compute iteration count for this point
        const iterations = this.computeIterations(c_real, c_imag);
        
        // Get color from color mapper
        const color = this.colorMapper.getColor(iterations);
        
        // Set pixel color in image data
        const index = (pixelY * width + pixelX) * 4;
        data[index] = color.r;     // Red
        data[index + 1] = color.g; // Green
        data[index + 2] = color.b; // Blue
        data[index + 3] = 255;     // Alpha (fully opaque)
      }
    }
    
    // Draw the image data to the canvas
    this.ctx.putImageData(imageData, 0, 0);
  }
  
  /**
   * Update maximum iteration count
   * @param {number} maxIter - New maximum iteration count
   */
  setMaxIterations(maxIter) {
    if (maxIter > 0) {
      this.maxIterations = maxIter;
    }
  }
}

// Export for use in other modules
export { MandelbrotRenderer };
