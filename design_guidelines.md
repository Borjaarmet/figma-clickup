# Design Guidelines: ClickUp Project Automation App

## Design Approach
**Selected Approach**: Design System (Material Design + Custom Enhancement)
**Justification**: Productivity-focused developer tool requiring clarity, efficiency, and professional polish. Material Design provides robust form patterns and data display components while allowing custom glass-morphism aesthetics.

## Core Design Elements

### A. Color Palette

**Dark Mode (Primary)**
- Background: 220 25% 8% (deep slate)
- Surface/Cards: 220 20% 12% with glass effect (backdrop-blur-xl bg-opacity-80)
- Primary Brand: 260 85% 65% (vibrant violet)
- Secondary Brand: 215 90% 60% (electric blue)
- Text Primary: 0 0% 98%
- Text Secondary: 220 10% 70%
- Success: 142 70% 50%
- Border: 220 15% 25%

**Gradient Backgrounds**
- Page background: Linear gradient from violet (260 50% 15%) to blue (215 50% 20%)

### B. Typography
- **Font Family**: System fonts via Tailwind default stack (Inter-like)
- **Headings**: 
  - H1 (Title): text-4xl font-bold tracking-tight
  - H2 (Subtitle): text-xl font-medium text-slate-400
- **Body**: text-base font-normal
- **Labels**: text-sm font-semibold uppercase tracking-wide text-slate-300
- **Code/JSON**: font-mono text-sm

### C. Layout System
**Spacing Primitives**: Tailwind units of 4, 6, 8, 12, 16, 24
- Container: max-w-5xl mx-auto px-6 py-12
- Card padding: p-8
- Form grid gap: gap-6
- Section spacing: mb-8 to mb-12

### D. Component Library

**Glass Effect Cards**
- Base: `bg-slate-900/80 backdrop-blur-xl border border-slate-700/50`
- Shadow: `shadow-2xl shadow-violet-500/10`
- Corners: `rounded-2xl`
- Hover state (if interactive): `hover:bg-slate-900/90 hover:border-slate-600/50 transition-all duration-300`

**Form Elements**
- Input fields: 
  - Base: `bg-slate-800/50 border border-slate-600 rounded-lg px-4 py-3 text-white placeholder-slate-500`
  - Focus: `focus:border-violet-500 focus:ring-2 focus:ring-violet-500/20`
- File Upload:
  - Custom styled dropzone with dashed border `border-2 border-dashed border-slate-600`
  - Upload icon and descriptive text
  - Hover state: `hover:border-violet-500 hover:bg-slate-800/30`
- Toggle/Selector:
  - Radio buttons or toggle switch for "Create Space?" yes/no
  - Active state: violet accent color

**Primary Button**
- Base: `bg-gradient-to-r from-violet-600 to-blue-600 text-white px-8 py-4 rounded-xl font-semibold`
- Shadow: `shadow-lg shadow-violet-500/30`
- Hover: `hover:from-violet-700 hover:to-blue-700 hover:shadow-xl hover:shadow-violet-500/40`
- Icon: Leading icon (rocket/upload) with `mr-3`
- Loading spinner: Replace icon with animated spinner during "Procesando..." state

**Results Display**
- JSON output: `<pre>` block with `bg-slate-950/90 border border-slate-700 rounded-xl p-6 text-green-400 font-mono text-sm overflow-x-auto`
- Success indicators: Green checkmarks and counts
- Clickable ClickUp URLs: Underlined hover effect with violet color

**Layout Structure**
1. **Landing Header** (centered, mb-16):
   - Title: Gradient text effect `bg-gradient-to-r from-violet-400 to-blue-400 bg-clip-text text-transparent`
   - Subtitle: Muted slate color
   
2. **Card 1 - Project Form** (glass card, mb-8):
   - 2-column grid on desktop (grid-cols-1 md:grid-cols-2)
   - Full-width inputs on mobile
   - File upload: full-width below grid
   - Create Space selector: full-width below upload
   - Submit button: full-width, centered

3. **Card 2 - Results** (glass card):
   - Hidden initially (`hidden` class removed after submission)
   - Summary stats at top with icons
   - JSON output below in scrollable container (max-h-96)

### E. Micro-interactions
- **Minimal animations**: Use sparingly for polish
- Button click: Subtle scale-down (active:scale-[0.98])
- Form submission: Button transitions to loading state with spinner
- Result appearance: Fade-in animation (animate-fadeIn, 300ms)
- Input focus: Ring expansion (200ms ease-out)

## Images
No hero images required. This is a utility tool focused on forms and data display. All visual interest comes from glass-morphism effects, gradients, and clean typography.

## Accessibility Notes
- High contrast text (98% white on dark backgrounds)
- Clear focus indicators on all interactive elements (violet ring)
- Semantic HTML with proper labels
- Loading states communicated via text + spinner

## Production Notes
- Single HTML file with inline Tailwind CDN
- All interactive logic in vanilla JavaScript
- No build process required
- Responsive breakpoints: sm (640px), md (768px), lg (1024px)