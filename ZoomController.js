/**
 * ZoomController - Manages zoom level state and viewport transformations with smooth animations
 * 
 * Validates Requirements: 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.4, 10.3
 */
class ZoomController {
  /**
   * Create a ZoomController
   * @param {Object} initialViewport - Initial viewport configuration
   * @param {number} initialViewport.centerReal - Center of viewport (real axis)
   * @param {number} initialViewport.centerImag - Center of viewport (imaginary axis)
   * @param {number} initialViewport.width - Width of viewport in complex plane units
   * @param {number} initialViewport.height - Height of viewport in complex plane units
   */
  constructor(initialViewport) {
    this.currentViewport = { ...initialViewport };
    this.targetViewport = null;
    this.animationProgress = 0;
    this.animationDuration = 300; // milliseconds
    this.isAnimating = false;
    this.precisionLimit = 1e-15;
  }
  
  /**
   * Initiate zoom operation centered on cursor position
   * @param {string} direction - 'in' or 'out'
   * @param {Object} cursorComplex - Cursor position in complex plane coordinates
   * @param {number} cursorComplex.real - Real component
   * @param {number} cursorComplex.imag - Imaginary component
   * @param {number} zoomFactor - Zoom factor (typically 1.1 to 1.3)
   * @returns {Object} Result object with success status and optional message
   */
  zoom(direction, cursorComplex, zoomFactor) {
    // Clamp zoom factor to valid range [1.1, 1.3]
    if (zoomFactor < 1.1 || zoomFactor > 1.3) {
      console.warn(`ZoomController: Invalid zoom factor ${zoomFactor}, clamping to valid range [1.1, 1.3]`);
      zoomFactor = Math.max(1.1, Math.min(1.3, zoomFactor));
    }
    
    // Get the base viewport for calculation (use current if not animating, otherwise use target)
    const baseViewport = this.isAnimating && this.targetViewport ? this.targetViewport : this.currentViewport;
    
    // Calculate new viewport dimensions
    let newWidth, newHeight;
    if (direction === 'in') {
      newWidth = baseViewport.width / zoomFactor;
      newHeight = baseViewport.height / zoomFactor;
    } else {
      newWidth = baseViewport.width * zoomFactor;
      newHeight = baseViewport.height * zoomFactor;
    }
    
    // Check precision limit for zoom in operations
    if (direction === 'in' && newWidth < this.precisionLimit) {
      return {
        success: false,
        message: 'Maximum zoom level reached - further zooming may cause precision errors'
      };
    }
    
    // Calculate new center to keep cursor position fixed
    // The cursor position in complex plane should map to the same screen position
    // before and after zoom
    //
    // Before zoom: cursor is at some offset from current center
    // After zoom: cursor should still be at the same offset (in screen space)
    //
    // offsetReal = cursorReal - currentCenterReal
    // offsetImag = cursorImag - currentCenterImag
    //
    // In the new viewport, the cursor should still be at the same relative position
    // newCenterReal = cursorReal - offsetReal * (newWidth / currentWidth)
    // newCenterImag = cursorImag - offsetImag * (newHeight / currentHeight)
    //
    // Simplifying:
    // newCenterReal = cursorReal - (cursorReal - currentCenterReal) * (newWidth / currentWidth)
    // newCenterReal = cursorReal * (1 - newWidth/currentWidth) + currentCenterReal * (newWidth/currentWidth)
    
    const widthRatio = newWidth / baseViewport.width;
    const heightRatio = newHeight / baseViewport.height;
    
    const newCenterReal = cursorComplex.real * (1 - widthRatio) + 
                          baseViewport.centerReal * widthRatio;
    const newCenterImag = cursorComplex.imag * (1 - heightRatio) + 
                          baseViewport.centerImag * heightRatio;
    
    // Cancel any in-progress animation
    this.cancelAnimation();
    
    // Set up new animation
    this.targetViewport = {
      centerReal: newCenterReal,
      centerImag: newCenterImag,
      width: newWidth,
      height: newHeight
    };
    
    this.animationProgress = 0;
    this.isAnimating = true;
    
    return { success: true };
  }
  
  /**
   * Get current viewport (may be mid-animation)
   * @returns {Object} Current viewport with interpolation during animation
   */
  getCurrentViewport() {
    if (!this.isAnimating || !this.targetViewport) {
      return { ...this.currentViewport };
    }
    
    // Linear interpolation between current and target viewport
    const t = this.animationProgress;
    
    return {
      centerReal: this.currentViewport.centerReal * (1 - t) + this.targetViewport.centerReal * t,
      centerImag: this.currentViewport.centerImag * (1 - t) + this.targetViewport.centerImag * t,
      width: this.currentViewport.width * (1 - t) + this.targetViewport.width * t,
      height: this.currentViewport.height * (1 - t) + this.targetViewport.height * t
    };
  }
  
  /**
   * Update animation state and return whether animation is active
   * @param {number} deltaTime - Time elapsed since last update in milliseconds
   * @returns {boolean} True if animation is still in progress
   */
  updateAnimation(deltaTime) {
    if (!this.isAnimating) {
      return false;
    }
    
    // Update animation progress
    this.animationProgress += deltaTime / this.animationDuration;
    
    // Check if animation is complete
    if (this.animationProgress >= 1.0) {
      this.animationProgress = 1.0;
      this.currentViewport = { ...this.targetViewport };
      this.isAnimating = false;
      this.targetViewport = null;
      return false;
    }
    
    return true;
  }
  
  /**
   * Cancel any in-progress animation
   */
  cancelAnimation() {
    if (this.isAnimating) {
      // Set current viewport to the interpolated position
      this.currentViewport = this.getCurrentViewport();
      this.isAnimating = false;
      this.targetViewport = null;
      this.animationProgress = 0;
    }
  }
}

// Export for use in other modules
export { ZoomController };
