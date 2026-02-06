/**
 * ✅ ENTERPRISE-GRADE SAFE DATA ACCESS UTILITIES
 * 
 * Prevents hydration crashes from undefined/null array operations.
 * 
 * Use these EVERYWHERE instead of direct array access.
 */

/**
 * Safely return an array, defaulting to empty array if undefined/null
 * 
 * @param value - Array that might be undefined/null
 * @returns Safe array (never undefined/null)
 * 
 * @example
 * // ❌ Unsafe:
 * tickets.map(t => ...)  // crashes if tickets is undefined
 * 
 * // ✅ Safe:
 * safeArray(tickets).map(t => ...)  // returns [] if tickets is undefined
 */
export function safeArray<T>(value: T[] | undefined | null): T[] {
  return Array.isArray(value) ? value : [];
}

/**
 * Safely find an element in an array
 * 
 * @param value - Array that might be undefined/null
 * @param predicate - Find predicate function
 * @returns Found element or undefined
 * 
 * @example
 * // ❌ Unsafe:
 * const ticket = tickets.find(t => t.id === ticketId)  // crashes if tickets is undefined
 * 
 * // ✅ Safe:
 * const ticket = safeFind(tickets, t => t.id === ticketId)  // returns undefined if tickets is undefined
 */
export function safeFind<T>(
  value: T[] | undefined | null,
  predicate: (item: T) => boolean
): T | undefined {
  return Array.isArray(value) ? value.find(predicate) : undefined;
}

/**
 * Safely filter an array
 * 
 * @param value - Array that might be undefined/null
 * @param predicate - Filter predicate function
 * @returns Filtered array (never undefined)
 * 
 * @example
 * // ❌ Unsafe:
 * const active = tickets.filter(t => t.status === 'active')
 * 
 * // ✅ Safe:
 * const active = safeFilter(tickets, t => t.status === 'active')
 */
export function safeFilter<T>(
  value: T[] | undefined | null,
  predicate: (item: T) => boolean
): T[] {
  return Array.isArray(value) ? value.filter(predicate) : [];
}

/**
 * Safely map an array
 * 
 * @param value - Array that might be undefined/null
 * @param mapper - Map function
 * @returns Mapped array (never undefined)
 * 
 * @example
 * // ❌ Unsafe:
 * const ids = tickets.map(t => t.id)
 * 
 * // ✅ Safe:
 * const ids = safeMap(tickets, t => t.id)
 */
export function safeMap<T, U>(
  value: T[] | undefined | null,
  mapper: (item: T, index: number) => U
): U[] {
  return Array.isArray(value) ? value.map(mapper) : [];
}

/**
 * Safely reduce an array
 * 
 * @param value - Array that might be undefined/null
 * @param reducer - Reduce function
 * @param initialValue - Initial value
 * @returns Reduced value
 * 
 * @example
 * // ❌ Unsafe:
 * const total = tickets.reduce((sum, t) => sum + t.price, 0)
 * 
 * // ✅ Safe:
 * const total = safeReduce(tickets, (sum, t) => sum + t.price, 0)
 */
export function safeReduce<T, U>(
  value: T[] | undefined | null,
  reducer: (acc: U, item: T, index: number) => U,
  initialValue: U
): U {
  return Array.isArray(value) ? value.reduce(reducer, initialValue) : initialValue;
}

/**
 * TEMPORARY: Debug wrapper for .find() to pinpoint crashes
 * 
 * Use this temporarily to find which .find() is crashing:
 * 
 * @example
 * const villa = debugFind('villas in VillaAdmin', villas, v => v.id === villaId)
 * 
 * Console output if crashes:
 * [debugFind] villas in VillaAdmin is not an array undefined
 * 
 * Once identified, replace with safeFind() and remove debugFind
 */
export function debugFind<T>(
  label: string,
  list: T[] | undefined | null,
  predicate: (item: T) => boolean
): T | undefined {
  if (!Array.isArray(list)) {
    console.error(`[debugFind] ${label} is not an array`, list);
    return undefined;
  }
  
  try {
    return list.find(predicate);
  } catch (error) {
    console.error(`[debugFind] ${label} .find() crashed:`, error);
    return undefined;
  }
}

/**
 * Safe first element access
 * (Already exists in safeArrayAccess.ts, re-exported here for consistency)
 */
export function safeFirst<T>(arr?: T[] | null): T | null {
  return Array.isArray(arr) && arr.length > 0 ? arr[0] : null;
}

/**
 * Safe first element access with default
 */
export function safeFirstOr<T>(arr?: T[] | null, defaultValue: T): T {
  return Array.isArray(arr) && arr.length > 0 ? arr[0] : defaultValue;
}

/**
 * Safe array index access
 */
export function safeAt<T>(arr?: T[] | null, index: number): T | null {
  return Array.isArray(arr) && arr.length > index && index >= 0 ? arr[index] : null;
}
