# Zyrix® — Independent Digital Studio

A high-performance digital studio website built with modern web standards, featuring custom 3D kinetic motion (Three.js), fluid scroll animations, and clean responsive design.

## Features

- **Kinetic 3D Hero Experience**: Interactive 3D scene built with Three.js and custom flight mechanics.
- **Scroll Stages & Motion**: Smooth stage-based transitions and kinetic artwork.
- **Ultra-Fast Performance**: Zero heavy framework overhead, optimized WebP imagery, and modular vanilla JavaScript.
- **Static Site Generator**: Custom Node.js build pipeline that bundles assets with esbuild and prepares a production-ready `dist/` directory.

## React Bits on Zyrix

The site uses 52 patterns from the Zyrix React Bits selection. These are native adaptations in the existing static site, including existing effects carried forward where they fit. The small-screen, low-hardware and reduced-motion versions use simpler states and static artwork.

| Where to see it | React Bits patterns |
| --- | --- |
| Hero and section headings | Split Text, Blur Text, Shiny Text, Gradient Text, Scroll Reveal, Count Up, Scroll Float |
| Studio process and studio artwork | Rotating Text, True Focus, Status Mark, Dot Grid, Orb |
| Navigation, brand and buttons | Pill Nav, Staggered Menu, Magnet, Click Spark, Star Border, Metallic Paint |
| Capabilities, promises, founder and FAQ | Animated Content, Magic Bento, Tilted Card, Glare Hover, Animated List |
| Pricing | Spotlight Card, Rubber Segment |
| Concept and material galleries | Jelly Radio, Gradual Blur, Circular Gallery, Chroma Grid, Masonry, Carousel, Counter, Pixel Transition, Glass Icons, Warm Tooltip, Scroll Stack |
| Brand ribbon | Logo Loop, Scroll Velocity |
| Hero and contact backgrounds | Dark Veil, Aurora, Light Rays |
| Project brief | Fade Content, Stepper, Spring Check, Swipe Toast |
| Capabilities eyebrow and footer wordmark | Shuffle, Glitch Text |
| Concept thumbnail titles and artwork inspection | Decrypted Text, Crosshair |
| Founder portrait, role and backdrop | Circular Text, Text Type, Silk |

The project brief validates locally and prepares a WhatsApp message or a clipboard copy. The visitor sends the message from WhatsApp.

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+ recommended)
- `npm`

### Installation

```bash
npm install
```

### Development

To start the local preview development server:

```bash
npm run dev
```

Visit [http://localhost:4173](http://localhost:4173) in your browser.

### Build for Production

To bundle the 3D assets and build the static site into `dist/`:

```bash
npm run build
```

The output in `dist/` is ready to be hosted on any static web host (GitHub Pages, Vercel, Netlify, Cloudflare Pages).

### Code Quality Check

```bash
npm run check
```

## License

Private / All rights reserved.
