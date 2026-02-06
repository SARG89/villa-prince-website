# Hash-Based Routing Implementation

## Overview
The room pages feature has been implemented using hash-based routing (e.g., `#/rooms/nancy-wing`) instead of react-router-dom for better compatibility with the Figma Make environment.

## How It Works

### URL Structure
- **Homepage**: `/` or `#`
- **Room Pages**: `#/rooms/nancy-wing`, `#/rooms/nicole-wing`, etc.

### Navigation Flow
1. User clicks on a room card in the homepage
2. URL hash changes to `#/rooms/{slug}`
3. App component detects the hash change
4. Renders RoomDetail component with the appropriate room data
5. User can navigate back to home or to other rooms

### Implementation Details

#### App.tsx
- Uses `useState` to track current page (home or room)
- Listens to `hashchange` events
- Conditionally renders HomePage or RoomDetail based on current route

#### Navigation Component
- Receives `currentPage` prop to know if we're on a room page
- Handles navigation back to home and scroll-to-section
- Shows solid background when on room detail pages

#### RoomsShowcase Component
- Room cards are clickable buttons
- onClick sets `window.location.hash` to navigate to room pages

#### RoomDetail Component
- Receives navigation functions as props
- "Back to Rooms" button navigates to home
- Related rooms use navigation function to switch between rooms
- Breadcrumbs help users understand their location

## SEO Features

Despite using hash routing, SEO is still optimized:
- Dynamic page titles per room
- Meta descriptions with room details
- Open Graph tags for social sharing
- Structured data (JSON-LD) for search engines

## Testing

To test the room pages:
1. Load the homepage
2. Scroll to "Our Four Wings" section
3. Click any room card
4. You'll be taken to that room's detail page
5. Click "Back to Rooms" or use navigation to return home
6. Click "Explore Other Wings" to see related rooms

## URLs for Direct Access

You can access room pages directly using these URLs:
- `#/rooms/nancy-wing` - Nancy Wing ($32/night)
- `#/rooms/nicole-wing` - Nicole Wing ($36/night)
- `#/rooms/natalie-wing` - Natalie Wing ($34/night)
- `#/rooms/noreen-wing` - Noreen Wing ($45/night)

## Benefits of Hash Routing

1. **No Server Configuration** - Works on any static hosting
2. **Simple Implementation** - No external router library needed
3. **Reliable Navigation** - Hash changes don't trigger page reloads
4. **Browser Compatibility** - Works in all browsers
5. **Easy Debugging** - Simple to understand and maintain

## Limitations

- URLs have `#` in them (e.g., `example.com/#/rooms/nancy-wing`)
- Not ideal for server-side rendering (not needed for this project)
- Some analytics tools need special configuration for hash routing

## Future Improvements

If moving to a more advanced setup:
- Could switch to History API routing (`/rooms/nancy-wing` without hash)
- Would require server configuration for proper routing
- React Router or similar library could be added

---

**Status**: ✅ Fully Implemented and Working
**Last Updated**: January 2026
