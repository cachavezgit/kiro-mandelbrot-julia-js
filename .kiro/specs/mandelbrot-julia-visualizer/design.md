# Design Document: Mandelbrot-Julia Visualizer

## Overview

The Mandelbrot-Julia Visualizer is a web-based fractal visualization application that provides an interactive, split-screen view of the Mandelbrot set and corresponding Julia sets. The application enables users to explore the mathematical relationship between these two fractal sets through real-time cursor tracking, smooth zoom interactions, and high-performance rendering.

The system consists of two primary rendering engines that compute fractal sets by iterating complex number equations, a coordinate transformation system that maps between screen space and the complex plane, a zoom controller that manages viewport transformations with smooth animations, and a color mapping system that translates iteration counts into visually appealing gradients.

The application is built as a client-side web application using HTML5 Canvas for rendering, with all computation performed in JavaScript. This architecture ensures broad compatibility across modern browsers while maintaining the performance necessary for real-time fractal exploration.

## Architecture

### System Components

The application follows a modular architecture with clear separation of concerns:

```mermaid
graph TD
    A[User Input] --> B[Event Handler]
    B --> C[Coordinate Tracker]
    B --> D[Zoom Controller]
    C --> E[Mandelbrot Renderer]
    C --> F[Julia Renderer]
    D --> E
    D --> F
    E --> G[Color Mapper]
    F --> G
    G --> H[Canvas Context]
    H --> I[Display]
    J[Animation Loop] --> E
    J --> F
```

### Component Responsibilities

**Event Handler**: Captures mouse movement, scroll events, and window resize events. Delegates to appropriate controllers based on event type.

**Coordinate Tracker**: Converts pixel coordinates to complex plane coordinates, accounting for current viewport offset and zoom level. Maintains the mapping between screen space and mathematical space.

**Zoom Controller**: Manages zoom level state, calculates viewport transformations, and orchestrates smooth zoom animations using interpolation. Ensures zoom operations center on cursor position.

**Mandelbrot Renderer**: Computes the Mandelbrot set for the current viewport by iterating the equation z = z² + c for each pixel. Manages iteration counts and delegates to Color Mapper for visualization.

**Julia Renderer**: Computes Julia sets for a given complex parameter by iterating the equation z = z² + c where c is fixed. Updates in response to cursor position changes.

**Color Mapper**: Transforms iteration count values into RGB colors using a continuous gradient function. Provides consistent coloring across both fractal renderers.

**Animation Loop**: Coordinates rendering updates, manages frame timing, and ensures smooth visual transitions during zoom operations.

### Technology Stack

- **HTML5 Canvas**: Primary rendering surface for both fractal visualizations
- **JavaScript (ES6+)**: Core application logic and computation
- **RequestAnimationFrame API**: Frame timing for smooth animations
- **CSS Grid/Flexbox**: Layout management for split-screen view

## Components and Interfaces

### Coordinate Tracker

```javascript
class CoordinateTracker {
  constructor(viewport, canvasWidth, canvasHeight)
  
  // Convert pixel coordinates to complex plane coordinates
  pixelToComplex(pixelX, pixelY): {real: number, imag: number}
  
  // Update viewport parameters
  updateViewport(viewport): void
  
  // Update canvas dimensions
  updateDimensions(width, height): void
}
```

The Coordinate Tracker maintains the current viewport state (center, width, height in complex plane units) and canvas dimensions. The `pixelToComplex` method performs the transformation:

```
real = viewport.centerX + (pixelX - canvasWidth/2) * (viewport.width / canvasWidth)
imag = viewport.centerY + (pixelY - canvasHeight/2) * (viewport.height / canvasHeight)
```

### Zoom Controller

```javascript
class ZoomController {
  constructor(initialViewport)
  
  // Initiate zoom operation centered on cursor position
  zoom(direction, cursorComplex, zoomFactor): void
  
  // Get current viewport (may be mid-animation)
  getCurrentViewport(): Viewport
  
  // Update animation state and return whether animation is active
  updateAnimation(deltaTime): boolean
  
  // Cancel any in-progress animation
  cancelAnimation(): void
}
```

The Zoom Controller manages viewport state and smooth zoom animations. When a zoom is requested, it calculates the target viewport by:
1. Scaling the viewport width/height by the zoom factor
2. Adjusting the center to keep the cursor position fixed in complex plane coordinates

Animations use linear interpolation over 300ms to transition between viewports.

### Mandelbrot Renderer

```javascript
class MandelbrotRenderer {
  constructor(canvas, colorMapper, maxIterations = 256)
  
  // Render Mandelbrot set for given viewport
  render(viewport): void
  
  // Compute iteration count for a single point
  computeIterations(c_real, c_imag): number
  
  // Update maximum iteration count
  setMaxIterations(maxIter): void
}
```

The Mandelbrot Renderer iterates the equation z = z² + c starting from z = 0 for each pixel. The iteration continues until |z| > 2 (escape condition) or the maximum iteration count is reached. The escape iteration count is passed to the Color Mapper for visualization.

### Julia Renderer

```javascript
class JuliaRenderer {
  constructor(canvas, colorMapper, maxIterations = 256)
  
  // Render Julia set for given parameter
  render(c_real, c_imag, viewport): void
  
  // Compute iteration count for a single point
  computeIterations(z_real, z_imag, c_real, c_imag): number
  
  // Update maximum iteration count
  setMaxIterations(maxIter): void
}
```

The Julia Renderer iterates the equation z = z² + c where c is the fixed parameter (from cursor position) and z starts at each pixel's complex coordinate. The iteration logic is similar to Mandelbrot but with the roles of z and c reversed.

### Color Mapper

```javascript
class ColorMapper {
  constructor(gradientColors, maxIterations)
  
  // Map iteration count to RGB color
  getColor(iterations): {r: number, g: number, b: number}
  
  // Update gradient configuration
  setGradient(colors): void
  
  // Update maximum iteration count for normalization
  setMaxIterations(maxIter): void
}
```

The Color Mapper uses a continuous gradient function that interpolates between multiple color stops. For smooth gradients, it applies a logarithmic or smooth iteration count formula:

```
smoothIter = iterations + 1 - Math.log2(Math.log2(|z|))
normalizedValue = smoothIter / maxIterations
```

The normalized value is then mapped through the gradient color stops.

### Application Controller

```javascript
class FractalVisualizer {
  constructor(mandelbrotCanvasId, juliaCanvasId)
  
  // Initialize all components and start rendering
  initialize(): void
  
  // Handle mouse move events
  onMouseMove(event): void
  
  // Handle scroll events for zooming
  onScroll(event): void
  
  // Handle window resize events
  onResize(): void
  
  // Main animation loop
  animate(timestamp): void
  
  // Update coordinate display
  updateCoordinateDisplay(complex, zoomLevel): void
}
```

The Application Controller orchestrates all components, manages the event loop, and handles user interactions. It implements throttling for Julia set updates (max 10 updates/second) and manages the rendering pipeline.

## Data Models

### Viewport

```javascript
{
  centerReal: number,    // Center of viewport in complex plane (real axis)
  centerImag: number,    // Center of viewport in complex plane (imaginary axis)
  width: number,         // Width of viewport in complex plane units
  height: number         // Height of viewport in complex plane units
}
```

The Viewport represents the visible region of the complex plane being rendered. Initial viewport for Mandelbrot: `{centerReal: -0.5, centerImag: 0, width: 3.5, height: 2.0}`.

### Complex Coordinate

```javascript
{
  real: number,          // Real component
  imag: number           // Imaginary component
}
```

Represents a point in the complex plane. Used for cursor positions, Julia set parameters, and fractal computations.

### Color

```javascript
{
  r: number,             // Red component (0-255)
  g: number,             // Green component (0-255)
  b: number              // Blue component (0-255)
}
```

RGB color representation for pixel rendering.

### Zoom State

```javascript
{
  currentViewport: Viewport,
  targetViewport: Viewport,
  animationProgress: number,    // 0.0 to 1.0
  animationDuration: number,    // milliseconds
  isAnimating: boolean
}
```

Tracks the state of zoom animations, including current and target viewports and animation progress.

### Render Configuration

```javascript
{
  maxIterations: number,         // Maximum iteration count (default: 256)
  escapeRadius: number,          // Escape threshold (default: 2.0)
  zoomFactor: number,            // Zoom step size (default: 1.2)
  animationDuration: number,     // Zoom animation time (default: 300ms)
  throttleInterval: number       // Julia update throttle (default: 100ms)
}
```

Configuration parameters for rendering and interaction behavior.


## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Mandelbrot Computation Completeness

*For any* viewport and canvas dimensions, the Mandelbrot renderer SHALL compute and assign an iteration count to every pixel in the canvas.

**Validates: Requirements 1.1**

### Property 2: Julia Computation Completeness

*For any* complex parameter and viewport, the Julia renderer SHALL compute and assign an iteration count to every pixel in the canvas.

**Validates: Requirements 2.1**

### Property 3: Maximum Iteration Bounds

*For any* fractal renderer (Mandelbrot or Julia) and any point in the complex plane, the computed iteration count SHALL NOT exceed the configured maximum iteration count.

**Validates: Requirements 1.2, 2.2**

### Property 4: Coordinate Transformation Correctness

*For any* viewport configuration and pixel coordinate within the canvas bounds, converting the pixel to complex plane coordinates and back to pixel coordinates SHALL yield the original pixel position (within floating-point precision).

**Validates: Requirements 3.1, 3.3**

### Property 5: Julia Parameter Update

*For any* cursor position over the Mandelbrot canvas, the Julia renderer SHALL receive the corresponding complex plane coordinate as its parameter for the next render.

**Validates: Requirements 3.2**

### Property 6: Zoom Factor Application

*For any* zoom operation (in or out) with a configured zoom factor, the viewport width after zooming SHALL equal the viewport width before zooming divided by the zoom factor (for zoom in) or multiplied by the zoom factor (for zoom out).

**Validates: Requirements 4.1, 4.2**

### Property 7: Zoom Cursor Invariance

*For any* cursor position and zoom operation, the complex plane coordinate corresponding to the cursor position SHALL remain unchanged after the zoom completes.

**Validates: Requirements 4.3**

### Property 8: Zoom Range Support

*For any* sequence of zoom operations, the zoom controller SHALL accept zoom operations until the magnification level reaches at least 1,000,000x.

**Validates: Requirements 4.5**

### Property 9: Zoom Animation Interpolation

*For any* zoom animation in progress, the current viewport at any point during the animation SHALL have dimensions between the start viewport dimensions and target viewport dimensions.

**Validates: Requirements 5.1**

### Property 10: Zoom Animation Cancellation

*For any* zoom animation in progress, initiating a new zoom operation SHALL cancel the previous animation and start a new animation from the current viewport state.

**Validates: Requirements 5.4**

### Property 11: Color Mapper Determinism

*For any* iteration count value, calling the color mapper multiple times with the same iteration count SHALL produce identical RGB color values on every invocation.

**Validates: Requirements 6.5**

### Property 12: Color Mapper Output Range

*For any* iteration count between 0 and the maximum iteration count, the color mapper SHALL produce RGB values where each component (red, green, blue) is in the range [0, 255].

**Validates: Requirements 6.1**

### Property 13: Split-Screen Layout

*For any* window size, after layout calculation, the Mandelbrot canvas width plus the Julia canvas width SHALL equal the total available window width, and each canvas SHALL occupy approximately half the width.

**Validates: Requirements 7.1, 7.2**

### Property 14: Resize Viewport Preservation

*For any* viewport state and zoom level, resizing the window SHALL NOT change the viewport center coordinates or the zoom level.

**Validates: Requirements 7.4**

### Property 15: Resize Triggers Re-render

*For any* canvas resize operation, the corresponding fractal renderer SHALL be invoked with the new canvas dimensions.

**Validates: Requirements 7.3**

### Property 16: Julia Update Throttling

*For any* sequence of rapid cursor movements (more than 10 per second), the Julia renderer SHALL be invoked at most 10 times per second, and the final invocation SHALL use the most recent cursor position.

**Validates: Requirements 8.3, 8.4**

### Property 17: Coordinate Display Precision

*For any* complex plane coordinate displayed to the user, the formatted string SHALL contain at least 6 decimal places of precision for both real and imaginary components.

**Validates: Requirements 9.5**

### Property 18: Julia Persistence on Cursor Exit

*For any* Julia set rendering, when the cursor leaves the Mandelbrot canvas, the Julia canvas SHALL continue displaying the last rendered Julia set without clearing or changing.

**Validates: Requirements 10.1**

## Error Handling

### Rendering Errors

**Long Render Detection**: If a rendering operation exceeds 5 seconds, the system SHALL:
- Display a loading indicator overlay on the affected canvas
- Continue the rendering operation in the background
- Remove the loading indicator when rendering completes

**Canvas Initialization Failure**: If a canvas element fails to initialize (e.g., WebGL context unavailable, canvas API not supported), the system SHALL:
- Display a user-friendly error message indicating which canvas failed
- Provide information about browser compatibility requirements
- Prevent event handlers from being attached to the failed canvas

### Zoom Errors

**Precision Limit Exceeded**: If the zoom level approaches floating-point precision limits (viewport width < 1e-15), the system SHALL:
- Reject further zoom-in operations
- Display a notification: "Maximum zoom level reached - further zooming may cause precision errors"
- Continue to allow zoom-out operations

**Invalid Zoom Factor**: If a zoom factor outside the range [1.1, 1.3] is provided, the system SHALL:
- Clamp the zoom factor to the nearest valid value
- Log a warning to the console
- Proceed with the clamped zoom factor

### Coordinate Errors

**Out of Bounds Coordinates**: If pixel coordinates outside the canvas bounds are provided to the coordinate tracker, the system SHALL:
- Clamp the coordinates to the canvas boundaries
- Perform the coordinate transformation on the clamped values
- Return the resulting complex coordinate

**Invalid Viewport**: If a viewport with zero or negative dimensions is provided, the system SHALL:
- Reject the viewport update
- Log an error to the console
- Maintain the previous valid viewport

### Color Mapping Errors

**Invalid Iteration Count**: If an iteration count less than 0 or greater than the maximum is provided to the color mapper, the system SHALL:
- Clamp the value to the range [0, maxIterations]
- Return the color corresponding to the clamped value

**Gradient Configuration Error**: If fewer than 2 colors are provided for the gradient, the system SHALL:
- Fall back to a default gradient (blue → white → red)
- Log a warning to the console

### Event Handling Errors

**Rapid Event Flooding**: If events are received faster than the system can process them, the system SHALL:
- Use throttling for Julia updates (100ms minimum interval)
- Use debouncing for window resize events (250ms delay)
- Queue zoom operations and process the most recent

**Event Handler Exceptions**: If an exception occurs in an event handler, the system SHALL:
- Catch the exception and log it to the console
- Prevent the exception from breaking the event loop
- Continue processing subsequent events

## Testing Strategy

### Overview

The testing strategy employs a dual approach combining unit tests for specific scenarios and property-based tests for comprehensive validation of universal properties. This ensures both concrete correctness and general robustness across the input space.

### Property-Based Testing

**Framework**: We will use **fast-check** for JavaScript property-based testing.

**Configuration**: Each property test SHALL run a minimum of 100 iterations to ensure adequate coverage of the input space through randomization.

**Test Organization**: Each correctness property defined in this document SHALL be implemented as a property-based test with a comment tag referencing the design property.

**Tag Format**: `// Feature: mandelbrot-julia-visualizer, Property {number}: {property_text}`

**Example Property Tests**:

```javascript
// Feature: mandelbrot-julia-visualizer, Property 4: Coordinate Transformation Correctness
fc.assert(
  fc.property(
    fc.record({
      centerReal: fc.double(-2, 1),
      centerImag: fc.double(-1, 1),
      width: fc.double(0.1, 4),
      height: fc.double(0.1, 4)
    }),
    fc.integer(0, 1920),
    fc.integer(0, 1080),
    (viewport, pixelX, pixelY) => {
      const tracker = new CoordinateTracker(viewport, 1920, 1080);
      const complex = tracker.pixelToComplex(pixelX, pixelY);
      const backToPixel = tracker.complexToPixel(complex.real, complex.imag);
      
      expect(backToPixel.x).toBeCloseTo(pixelX, 5);
      expect(backToPixel.y).toBeCloseTo(pixelY, 5);
    }
  ),
  { numRuns: 100 }
);

// Feature: mandelbrot-julia-visualizer, Property 11: Color Mapper Determinism
fc.assert(
  fc.property(
    fc.integer(0, 256),
    (iterations) => {
      const mapper = new ColorMapper(['#0000FF', '#FFFFFF', '#FF0000'], 256);
      const color1 = mapper.getColor(iterations);
      const color2 = mapper.getColor(iterations);
      const color3 = mapper.getColor(iterations);
      
      expect(color1).toEqual(color2);
      expect(color2).toEqual(color3);
    }
  ),
  { numRuns: 100 }
);

// Feature: mandelbrot-julia-visualizer, Property 7: Zoom Cursor Invariance
fc.assert(
  fc.property(
    fc.record({
      centerReal: fc.double(-2, 1),
      centerImag: fc.double(-1, 1),
      width: fc.double(0.1, 4),
      height: fc.double(0.1, 4)
    }),
    fc.double(-2, 1),
    fc.double(-1, 1),
    fc.double(1.1, 1.3),
    (viewport, cursorReal, cursorImag, zoomFactor) => {
      const controller = new ZoomController(viewport);
      const cursorComplex = { real: cursorReal, imag: cursorImag };
      
      controller.zoom('in', cursorComplex, zoomFactor);
      const newViewport = controller.getCurrentViewport();
      
      // Verify cursor position maps to same complex coordinate
      const tracker1 = new CoordinateTracker(viewport, 1920, 1080);
      const tracker2 = new CoordinateTracker(newViewport, 1920, 1080);
      
      const pixel = tracker1.complexToPixel(cursorReal, cursorImag);
      const newComplex = tracker2.pixelToComplex(pixel.x, pixel.y);
      
      expect(newComplex.real).toBeCloseTo(cursorReal, 5);
      expect(newComplex.imag).toBeCloseTo(cursorImag, 5);
    }
  ),
  { numRuns: 100 }
);
```

### Unit Testing

**Framework**: Jest for JavaScript unit testing.

**Focus Areas**: Unit tests complement property tests by focusing on:
- Specific examples that demonstrate correct behavior
- Edge cases (empty viewports, extreme zoom levels, boundary coordinates)
- Error conditions (invalid inputs, initialization failures)
- Integration between components

**Example Unit Tests**:

```javascript
describe('Mandelbrot Renderer', () => {
  test('renders default viewport on initialization', () => {
    const canvas = document.createElement('canvas');
    const renderer = new MandelbrotRenderer(canvas, colorMapper);
    
    renderer.render({
      centerReal: -0.5,
      centerImag: 0,
      width: 3.5,
      height: 2.0
    });
    
    const ctx = canvas.getContext('2d');
    const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    
    // Verify canvas has been painted (not all transparent)
    const hasColor = imageData.data.some((value, index) => 
      index % 4 === 3 && value > 0
    );
    expect(hasColor).toBe(true);
  });
  
  test('assigns black to points in the set', () => {
    const renderer = new MandelbrotRenderer(canvas, colorMapper, 256);
    
    // Point (0, 0) is in the Mandelbrot set
    const iterations = renderer.computeIterations(0, 0);
    expect(iterations).toBe(256);
    
    const color = colorMapper.getColor(iterations);
    expect(color).toEqual({ r: 0, g: 0, b: 0 });
  });
  
  test('handles canvas initialization failure', () => {
    const invalidCanvas = null;
    
    expect(() => {
      new MandelbrotRenderer(invalidCanvas, colorMapper);
    }).toThrow('Canvas initialization failed');
  });
});

describe('Zoom Controller', () => {
  test('prevents zoom beyond precision limits', () => {
    const viewport = {
      centerReal: 0,
      centerImag: 0,
      width: 1e-14,
      height: 1e-14
    };
    
    const controller = new ZoomController(viewport);
    const result = controller.zoom('in', { real: 0, imag: 0 }, 1.2);
    
    expect(result.success).toBe(false);
    expect(result.message).toContain('Maximum zoom level reached');
  });
  
  test('cancels in-progress animation on new zoom', () => {
    const controller = new ZoomController(defaultViewport);
    
    controller.zoom('in', { real: 0, imag: 0 }, 1.2);
    expect(controller.isAnimating()).toBe(true);
    
    controller.zoom('out', { real: 0, imag: 0 }, 1.2);
    
    // New animation should have started from current position
    expect(controller.isAnimating()).toBe(true);
    const viewport = controller.getCurrentViewport();
    expect(viewport).not.toEqual(defaultViewport);
  });
});

describe('Coordinate Tracker', () => {
  test('handles out-of-bounds coordinates by clamping', () => {
    const tracker = new CoordinateTracker(defaultViewport, 800, 600);
    
    const complex = tracker.pixelToComplex(-10, -10);
    expect(complex).toBeDefined();
    
    const complex2 = tracker.pixelToComplex(1000, 1000);
    expect(complex2).toBeDefined();
  });
});

describe('Color Mapper', () => {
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
  
  test('falls back to default gradient on invalid configuration', () => {
    const mapper = new ColorMapper(['#FF0000'], 256);
    
    // Should not throw, should use default gradient
    const color = mapper.getColor(128);
    expect(color).toBeDefined();
    expect(color.r).toBeGreaterThanOrEqual(0);
    expect(color.r).toBeLessThanOrEqual(255);
  });
});
```

### Integration Testing

**Scope**: Integration tests verify the interaction between components in realistic scenarios.

**Key Integration Tests**:
1. **Cursor Movement → Julia Update**: Verify that moving the cursor over the Mandelbrot canvas triggers Julia set updates with correct parameters
2. **Zoom → Re-render Pipeline**: Verify that zoom operations trigger re-rendering of the Mandelbrot set with the correct viewport
3. **Window Resize → Layout Update**: Verify that window resize events properly update canvas dimensions and trigger re-rendering
4. **Throttling Integration**: Verify that rapid cursor movements are properly throttled and the most recent position is used

### Performance Testing

**Benchmarks**: While not part of automated testing, performance benchmarks should be established for:
- Rendering time at various zoom levels (target: <500ms for zoom < 100x at 1920x1080)
- Frame rate during zoom animations (target: ≥30 fps)
- Julia update latency (target: <100ms)

**Profiling**: Use browser developer tools to profile:
- Fractal computation hotspots
- Canvas rendering performance
- Event handler overhead

### Test Coverage Goals

- **Line Coverage**: Minimum 85%
- **Branch Coverage**: Minimum 80%
- **Property Coverage**: 100% of correctness properties implemented as property-based tests
- **Edge Case Coverage**: All edge cases identified in requirements have corresponding unit tests

