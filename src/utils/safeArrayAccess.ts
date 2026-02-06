/**
 * ✅ ENTERPRISE-GRADE SAFE ARRAY ACCESS
 * 
 * Prevents "Cannot read properties of undefined (reading '0')" errors
 * during Figma hydration when arrays might not be initialized yet.
 * 
 * @param arr - The array to access
 * @returns The first element or null if array is empty/undefined
 */
export function safeFirst<T>(arr?: T[] | null): T | null {
  return Array.isArray(arr) && arr.length > 0 ? arr[0] : null;
}

/**
 * Safe array access with default fallback
 * 
 * @param arr - The array to access
 * @param defaultValue - Value to return if array is empty/undefined
 * @returns The first element or the default value
 */
export function safeFirstOr<T>(arr?: T[] | null, defaultValue: T): T {
  return Array.isArray(arr) && arr.length > 0 ? arr[0] : defaultValue;
}

/**
 * Safe array index access
 * 
 * @param arr - The array to access
 * @param index - Index to access
 * @returns The element at index or null if out of bounds
 */
export function safeAt<T>(arr?: T[] | null, index: number): T | null {
  return Array.isArray(arr) && arr.length > index && index >= 0 ? arr[index] : null;
}
