//-----------------------------
// Engine exports

//-----------------------------
export {
    default as EntityEngine,
    ENGINE_EVENTS
} from "./lib/Engine/Core.js";
//-----------------------------
// Entities
//-----------------------------
export { default as Entity } from "./lib/Entities/Entity.js";
//-----------------------------
// Math
//-----------------------------
export { Vector2D } from "./lib/Math/Vector2D.js"
//-----------------------------
// Colliders
//-----------------------------
export { Collider2D } from "./lib/Entities/Attributes/Collider2D.js";
export { CircleShape2D, RectShape2D, PolyShape2D } from "./lib/Math/collision/shapes.js";
//-----------------------------
// Graphics
//-----------------------------
export {
    default as SpriteSheet
} from "./lib/Sprites/SpriteSheet.js"
export {
    spriteSheetLoader
} from "./lib/Sprites/SpriteSheets.js"
export {
    default as Sprite,
    DEBUG_SPRITE,
    DEBUG_COLOR
} from "./lib/Sprites/Sprite.js"
export {
    default as AnimatedSprite,
    DEBUG_ANIMATED_SPRITE
} from "./lib/Sprites/AnimatedSprite.js"
export {
    CanvasRenderer,
    type RendererOptions
} from "./lib/Graphics/CanvasRenderer.js"
//-----------------------------
// Type exports
//-----------------------------
export type {
    vector2D,
    circle2D,
    HexColor,
} from "./lib/Types/Types.js"