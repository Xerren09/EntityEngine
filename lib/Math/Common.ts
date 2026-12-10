export const RAD: number = Math.PI / 180.0;
export const DEG: number = 180.0 / Math.PI;

export const MAX_RAD: number = Math.PI * 2;

export function degToRad(deg: number): number {
    return deg * RAD;
}

export function radToDeg(rad: number): number {
    return rad * DEG;
}

export function clamp(value: number, min: number, max: number) {
    return Math.max(min, Math.min(max, value));
}