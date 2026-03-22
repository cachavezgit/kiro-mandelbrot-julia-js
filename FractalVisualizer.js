/**
 * FractalVisualizer - Main application controller that orchestrates all components
 * 
 * Validates Requirements: 3.2, 3.4, 4.1, 4.2, 4.3, 4.4, 7.3, 8.3, 8.4, 
 *                         9.1, 9.2, 9.3, 9.4, 9.5, 10.1, 10.2, 10.4
 */

import { ColorMapper } from './ColorMapper.js';
import { CoordinateTracker } from './CoordinateTracker.js';
import { MandelbrotRenderer } from './MandelbrotRenderer.js';
import { JuliaRenderer } from './JuliaRenderer.js';
import { ZoomController } from './ZoomController.js';

class FractalVisualizer {
  /**
   * Create a FractalVisualizer
   * @param {string} mandelbrotCanvasId - ID of the Mandelbrot canvas element
   * @param {string} juliaCanvasId - ID of the Julia canvas element
   */
  constructor(mandelbrotCanvasId, juliaCanvasId) {
    // Get canvas elements
    this.mandelbrotCanvas = document.getElementById(mandelbrotCanvasId);
    this.juliaCanvas = document.getElementById(juliaCanvasId);
    
    // Validate canvas elements
    if (!this.mandelbrotCanvas || !this.juliaCanvas) {
      throw new Error('Canvas initialization failed: Canvas elements not found');
    }
    
    // Configuration
    this.config = {
      maxIterations: 256,
      zoomFactor: 1.2,
      throttleInterval: 100, // milliseconds (10 updates per second)
      debounceDelay: 250, // milliseconds for resize
      loadingThreshold: 5000 // milliseconds
    };
    
    // Default viewports
    this.mandelbrotViewport = {
      centerReal: -0.5,
      centerImag: 0,
      width: 3.5,
      height: 2.0
    };
    
    this.juliaViewport = {
      centerReal: 0,
      centerImag: 0,
      width: 4.0,
      height: 4.0
    };
    
    // Current Julia parameter
    this.juliaParameter = { real: 0, imag: 0 };
    
    // Throttling state
    this.lastJuliaUpdate = 0;
    this.pendingJuliaUpdate = null;
    
    // Debouncing state
    this.resizeTimeout = null;
    
    // Loading indicator state
    this.loadingTimeout = null;
    this.isLoading = false;
    
    // Animation state
    this.animationFrameId = null;
    this.lastFrameTime = 0;
    this.frameCount = 0;
    this.fpsUpdateTime = 0;
    this.currentFps = 0;
    
    // Components (initialized in initialize())
    this.colorMapper = null;
    this.mandelbrotTracker = null;
    this.juliaTracker = null;
    this.mandelbrotRenderer = null;
    this.juliaRenderer = null;
    this.zoomController = null;
  }
  
  /**
   * Initialize all components and start rendering
   */
  initialize() {
    try {
      // Set initial canvas dimensions (50/50 split)
      this.setCanvasDimensions();
      
      // Initialize ColorMapper
      this.colorMapper = new ColorMapper(
        ['#0000FF', '#FFFFFF', '#FF0000'],
        this.config.maxIterations
      );
      
      // Initialize coordinate trackers
      this.mandelbrotTracker = new CoordinateTracker(
        this.mandelbrotViewport,
        this.mandelbrotCanvas.width,
        this.mandelbrotCanvas.height
      );
      
      this.juliaTracker = new CoordinateTracker(
        this.juliaViewport,
        this.juliaCanvas.width,
        this.juliaCanvas.height
      );
      
      // Initialize renderers
      this.mandelbrotRenderer = new MandelbrotRenderer(
        this.mandelbrotCanvas,
        this.colorMapper,
        this.config.maxIterations
      );
      
      this.juliaRenderer = new JuliaRenderer(
        this.juliaCanvas,
        this.colorMapper,
        this.config.maxIterations
      );
      
      // Initialize zoom controller
      this.zoomController = new ZoomController(this.mandelbrotViewport);
      
      // Set up event handlers
      this.setupEventHandlers();
      
      // Initial render
      this.renderMandelbrot();
      this.renderJulia();
      
      // Start animation loop
      this.startAnimationLoop();
      
      console.log('FractalVisualizer initialized successfully');
    } catch (error) {
      const errorMessage = `Canvas initialization failed: ${error.message}`;
      console.error(errorMessage);
      this.displayError(errorMessage);
      throw error;
    }
  }
  
  /**
   * Set up event handlers for user interactions
   */
  setupEventHandlers() {
    // Mouse move handler with throttling
    this.mandelbrotCanvas.addEventListener('mousemove', (event) => {
      this.onMouseMove(event);
    });
    
    // Mouse leave handler
    this.mandelbrotCanvas.addEventListener('mouseleave', () => {
      // Julia set persists when cursor leaves (Requirement 10.1)
      // No action needed - just don't clear the Julia canvas
    });
    
    // Scroll handler for zoom
    this.mandelbrotCanvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      this.onScroll(event);
    });
    
    // Window resize handler with debouncing
    window.addEventListener('resize', () => {
      this.onResize();
    });
  }
  
  /**
   * Handle mouse move events with throttling
   * @param {MouseEvent} event - Mouse move event
   */
  onMouseMove(event) {
    const currentTime = Date.now();
    
    // Get mouse position relative to canvas
    const rect = this.mandelbrotCanvas.getBoundingClientRect();
    const pixelX = event.clientX - rect.left;
    const pixelY = event.clientY - rect.top;
    
    // Convert to complex coordinates
    const complex = this.mandelbrotTracker.pixelToComplex(pixelX, pixelY);
    
    // Update coordinate display immediately (Requirement 9.3: within 50ms)
    this.updateCoordinateDisplay(complex, this.getCurrentZoomLevel());
    
    // Throttle Julia updates to 100ms interval (10 updates per second)
    if (currentTime - this.lastJuliaUpdate >= this.config.throttleInterval) {
      // Update Julia set immediately
      this.juliaParameter = complex;
      this.renderJulia();
      this.lastJuliaUpdate = currentTime;
      this.pendingJuliaUpdate = null;
    } else {
      // Store pending update (most recent cursor position)
      this.pendingJuliaUpdate = complex;
    }
  }
  
  /**
   * Handle scroll events for zoom operations
   * @param {WheelEvent} event - Wheel event
   */
  onScroll(event) {
    // Determine zoom direction
    const direction = event.deltaY < 0 ? 'in' : 'out';
    
    // Get cursor position in complex plane
    const rect = this.mandelbrotCanvas.getBoundingClientRect();
    const pixelX = event.clientX - rect.left;
    const pixelY = event.clientY - rect.top;
    const cursorComplex = this.mandelbrotTracker.pixelToComplex(pixelX, pixelY);
    
    // Perform zoom
    const result = this.zoomController.zoom(
      direction,
      cursorComplex,
      this.config.zoomFactor
    );
    
    // Handle zoom result
    if (!result.success) {
      // Display notification for precision limit
      this.displayNotification(result.message);
    } else {
      // Update zoom display
      this.updateCoordinateDisplay(cursorComplex, this.getCurrentZoomLevel());
    }
  }
  
  /**
   * Set canvas dimensions to 50/50 split
   */
  setCanvasDimensions() {
    const width = Math.floor(window.innerWidth / 2);
    const height = window.innerHeight;
    
    this.mandelbrotCanvas.width = width;
    this.mandelbrotCanvas.height = height;
    this.juliaCanvas.width = width;
    this.juliaCanvas.height = height;
    
    console.log(`Canvas dimensions set to ${width}x${height}`);
  }
  
  /**
   * Handle window resize events with debouncing
   */
  onResize() {
    // Clear existing timeout
    if (this.resizeTimeout) {
      clearTimeout(this.resizeTimeout);
    }
    
    // Set new timeout (250ms debounce)
    this.resizeTimeout = setTimeout(() => {
      this.performResize();
    }, this.config.debounceDelay);
  }
  
  /**
   * Perform actual resize operation
   * Maintains viewport center and zoom level (Requirement 7.4)
   */
  performResize() {
    // Get current viewport before resize to preserve it
    const currentViewport = this.zoomController.getCurrentViewport();
    const currentZoomLevel = this.getCurrentZoomLevel();
    
    // Update canvas dimensions (50/50 split)
    const width = Math.floor(window.innerWidth / 2);
    const height = window.innerHeight;
    
    this.mandelbrotCanvas.width = width;
    this.mandelbrotCanvas.height = height;
    this.juliaCanvas.width = width;
    this.juliaCanvas.height = height;
    
    // Calculate new viewport height to maintain aspect ratio
    // while preserving the zoom level and center
    const aspectRatio = height / width;
    const newViewportHeight = currentViewport.width * aspectRatio;
    
    // Update viewport with new height (preserving center and zoom level)
    const updatedViewport = {
      centerReal: currentViewport.centerReal,
      centerImag: currentViewport.centerImag,
      width: currentViewport.width,
      height: newViewportHeight
    };
    
    // Update zoom controller with new viewport
    this.zoomController.currentViewport = updatedViewport;
    if (this.zoomController.targetViewport) {
      // If animating, update target viewport as well
      this.zoomController.targetViewport.height = newViewportHeight;
    }
    
    // Update coordinate trackers with new dimensions
    this.mandelbrotTracker.updateDimensions(width, height);
    this.mandelbrotTracker.updateViewport(updatedViewport);
    this.juliaTracker.updateDimensions(width, height);
    
    // Re-render both canvases (Requirement 7.3)
    this.renderMandelbrot();
    this.renderJulia();
    
    console.log(`Canvases resized to ${width}x${height}, zoom level maintained at ${currentZoomLevel.toFixed(2)}x`);
  }
  
  /**
   * Update coordinate display with 6 decimal places precision
   * @param {Object} complex - Complex coordinate
   * @param {number} zoomLevel - Current zoom level
   */
  updateCoordinateDisplay(complex, zoomLevel) {
    // Format coordinates with 6 decimal places (Requirement 9.5)
    const realStr = complex.real.toFixed(6);
    const imagStr = Math.abs(complex.imag).toFixed(6);
    const imagSign = complex.imag >= 0 ? '+' : '-';
    
    // Update coordinate display
    const coordDisplay = document.getElementById('coordinates-display');
    if (coordDisplay) {
      coordDisplay.textContent = `${realStr} ${imagSign} ${imagStr}i`;
    }
    
    // Update zoom display
    const zoomDisplay = document.getElementById('zoom-display');
    if (zoomDisplay) {
      zoomDisplay.textContent = `${zoomLevel.toFixed(2)}x`;
    }
  }
  
  /**
   * Get current zoom level
   * @returns {number} Zoom level as magnification factor
   */
  getCurrentZoomLevel() {
    const currentViewport = this.zoomController.getCurrentViewport();
    // Zoom level is the ratio of initial width to current width
    return this.mandelbrotViewport.width / currentViewport.width;
  }
  
  /**
   * Start the animation loop
   */
  startAnimationLoop() {
    this.lastFrameTime = performance.now();
    this.animate(this.lastFrameTime);
  }
  
  /**
   * Main animation loop
   * Coordinates rendering updates and maintains 30+ fps during zoom animations
   * @param {number} timestamp - Current timestamp from requestAnimationFrame
   */
  animate(timestamp) {
    // Calculate delta time
    const deltaTime = timestamp - this.lastFrameTime;
    this.lastFrameTime = timestamp;
    
    // Track frame rate (for monitoring 30+ fps requirement)
    this.frameCount++;
    if (timestamp - this.fpsUpdateTime >= 1000) {
      this.currentFps = this.frameCount;
      this.frameCount = 0;
      this.fpsUpdateTime = timestamp;
      
      // Log FPS during zoom animations to verify 30+ fps requirement
      if (this.zoomController.isAnimating) {
        console.log(`Animation FPS: ${this.currentFps}`);
      }
    }
    
    // Update zoom animation state
    const isAnimating = this.zoomController.updateAnimation(deltaTime);
    
    if (isAnimating) {
      // Get current viewport during animation
      const currentViewport = this.zoomController.getCurrentViewport();
      
      // Update Mandelbrot tracker and render
      this.mandelbrotTracker.updateViewport(currentViewport);
      this.renderMandelbrot();
      
      // Update zoom display
      const zoomLevel = this.getCurrentZoomLevel();
      const zoomDisplay = document.getElementById('zoom-display');
      if (zoomDisplay) {
        zoomDisplay.textContent = `${zoomLevel.toFixed(2)}x`;
      }
    }
    
    // Check for pending Julia update (throttling)
    if (this.pendingJuliaUpdate) {
      const currentTime = Date.now();
      if (currentTime - this.lastJuliaUpdate >= this.config.throttleInterval) {
        this.juliaParameter = this.pendingJuliaUpdate;
        this.renderJulia();
        this.lastJuliaUpdate = currentTime;
        this.pendingJuliaUpdate = null;
      }
    }
    
    // Continue animation loop
    this.animationFrameId = requestAnimationFrame((ts) => this.animate(ts));
  }
  
  /**
   * Render the Mandelbrot set
   */
  renderMandelbrot() {
    const startTime = Date.now();
    
    // Show loading indicator if render takes too long
    this.startLoadingIndicator('mandelbrot');
    
    try {
      const viewport = this.zoomController.getCurrentViewport();
      this.mandelbrotRenderer.render(viewport);
      
      // Clear loading indicator
      this.clearLoadingIndicator();
    } catch (error) {
      console.error('Error rendering Mandelbrot set:', error);
      this.clearLoadingIndicator();
    }
    
    const renderTime = Date.now() - startTime;
    if (renderTime > 100) {
      console.log(`Mandelbrot render time: ${renderTime}ms`);
    }
  }
  
  /**
   * Render the Julia set
   */
  renderJulia() {
    const startTime = Date.now();
    
    // Show loading indicator if render takes too long
    this.startLoadingIndicator('julia');
    
    try {
      this.juliaRenderer.render(
        this.juliaParameter.real,
        this.juliaParameter.imag,
        this.juliaViewport
      );
      
      // Clear loading indicator
      this.clearLoadingIndicator();
    } catch (error) {
      console.error('Error rendering Julia set:', error);
      this.clearLoadingIndicator();
    }
    
    const renderTime = Date.now() - startTime;
    if (renderTime > 100) {
      console.log(`Julia render time: ${renderTime}ms`);
    }
  }
  
  /**
   * Start loading indicator for renders exceeding 5 seconds
   * @param {string} canvasType - 'mandelbrot' or 'julia'
   */
  startLoadingIndicator(canvasType) {
    // Clear any existing timeout
    if (this.loadingTimeout) {
      clearTimeout(this.loadingTimeout);
    }
    
    // Set timeout for 5 seconds
    this.loadingTimeout = setTimeout(() => {
      this.showLoadingIndicator(canvasType);
    }, this.config.loadingThreshold);
  }
  
  /**
   * Show loading indicator overlay
   * @param {string} canvasType - 'mandelbrot' or 'julia'
   */
  showLoadingIndicator(canvasType) {
    this.isLoading = true;
    
    // Create or update loading indicator
    let indicator = document.getElementById(`${canvasType}-loading`);
    if (!indicator) {
      indicator = document.createElement('div');
      indicator.id = `${canvasType}-loading`;
      indicator.className = 'loading-indicator';
      indicator.textContent = 'Rendering...';
      
      const canvas = canvasType === 'mandelbrot' ? 
        this.mandelbrotCanvas : this.juliaCanvas;
      canvas.parentElement.appendChild(indicator);
    }
    
    indicator.style.display = 'block';
  }
  
  /**
   * Clear loading indicator
   */
  clearLoadingIndicator() {
    if (this.loadingTimeout) {
      clearTimeout(this.loadingTimeout);
      this.loadingTimeout = null;
    }
    
    if (this.isLoading) {
      const indicators = document.querySelectorAll('.loading-indicator');
      indicators.forEach(indicator => {
        indicator.style.display = 'none';
      });
      this.isLoading = false;
    }
  }
  
  /**
   * Display error message
   * @param {string} message - Error message to display
   */
  displayError(message) {
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.textContent = message;
    document.body.appendChild(errorDiv);
  }
  
  /**
   * Display notification message
   * @param {string} message - Notification message to display
   */
  displayNotification(message) {
    console.log('Notification:', message);
    
    // Create notification element
    const notification = document.createElement('div');
    notification.className = 'notification';
    notification.textContent = message;
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
      notification.remove();
    }, 3000);
  }
}

// Export for use in other modules
export { FractalVisualizer };
