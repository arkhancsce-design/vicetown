# Design Brief

## Tone & Differentiation
Neo-noir cyberpunk sandbox game. Dark, cinematic metropolitan setting with electric neon accents. HUD overlays float over the 3D world; UI chrome is minimal and functional. Every bright color has semantic meaning: cyan for player state, magenta for danger/alerts, amber for collectibles. Geometry is sharp and tech-forward (0-4px radii, precision edges).

## Palette (OKLCH)
| Token | L | C | H | Purpose |
| --- | --- | --- | --- | --- |
| background | 0.12 | 0 | 0 | Deep charcoal city night |
| foreground | 0.95 | 0 | 0 | Bright HUD text |
| primary (cyan neon) | 0.55 | 0.16 | 220 | Player position, active states |
| secondary (steel grey) | 0.25 | 0.02 | 200 | UI panels, secondary info |
| accent (magenta) | 0.60 | 0.20 | 320 | Alerts, danger, interactive hotspots |
| destructive (neon red) | 0.55 | 0.22 | 25 | Health damage, critical warnings |
| success (amber) | 0.75 | 0.15 | 80 | Pickups, collectibles, progress |
| muted (near-black) | 0.22 | 0.01 | 0 | Disabled states, subtle background |
| card | 0.16 | 0 | 0 | HUD panel backgrounds (slightly raised) |
| border | 0.24 | 0.01 | 200 | Subtle dividers, panel edges |

## Typography
| Layer | Font | Usage |
| --- | --- | --- |
| Display | Figtree | Game title, major section headers, status labels |
| Body | DMSans | HUD text, notifications, menu items |
| Mono | GeistMono | Stats display, coordinates, debug info |

## Structural Zones
| Zone | Treatment | Purpose |
| --- | --- | --- |
| HUD Panels | `bg-card` + `border border-border` + `rounded-sm` | Health/stamina bars, minimap, inventory float above scene |
| World Background | `bg-background` (black) | 3D canvas fills entire viewport; dark sky/night setting |
| Alerts/Popups | `bg-secondary` with `accent` borders | Danger zones, pickups, NPC interaction prompts |
| Minimap Overlay | `bg-card` with `border-primary` | Bottom-right corner; cyan dot for player, grid for streets |

## Spacing & Rhythm
- HUD elements: 8px padding inside panels, 16px gaps between panels
- Game world fills viewport; overlays are positioned absolute
- Margins reduced for compact readability at gameplay speeds

## Component Patterns
- **Health Bar**: `bg-secondary` fill with `accent` border, `destructive` depletes from right
- **Stat Label**: `font-mono text-xs` in `foreground`, with `primary` accent highlight
- **Alert**: `bg-accent/10` + `border-l-4 border-accent` for warnings; `destructive` for critical
- **Minimap**: `bg-card` grid with `border-border` lines; bright `primary` dot for player

## Motion & Animation
- `neon-pulse`: 2s ease subtle opacity flicker on active HUD elements (cyan/magenta)
- `scan-line`: 3s linear vertical sweep on status displays (terminal-like feel)
- All transitions use `transition-smooth` (0.3s cubic-bezier) for menu/panel opens
- No decorative bounce; all motion is purposeful and game-related

## Constraints
- No skeuomorphism; all UI is flat, floating overlays
- Neon glow effects reserved for accent colors only (never on background or text)
- No gradients on backgrounds; use borders and layering for depth
- 4px max border-radius except where sharp edges are semantic (0px for some panels)
- Maintain high contrast: all text AA+ compliant even with 50% opacity overlays

## Signature Detail
Cyan neon primary accent paired with strategic magenta alerts creates distinctive cyberpunk brand. HUD's floating overlay treatment over 3D world establishes clear visual hierarchy: game world is immersive, UI is informational and recessive.
