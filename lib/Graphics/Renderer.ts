import type { HexColor, vector2D } from '../Types/Types.js';
import type { CanvasRenderer, RenderingContext2D } from './CanvasRenderer.js';
import AnimatedSprite from '../Sprites/AnimatedSprite.js';
import { Collider2D } from '../Entities/Attributes/Collider2D.js';
import type Entity from '../Entities/Entity.js';
import { CircleShape2D, PolyShape2D, RectShape2D } from '../Math/collision/shapes.js';

const DEBUG_MAGENTA: HexColor = "#FF00FF";
const DEBUG_RED: HexColor = "#FF0000";
const DEBUG_BLUE: HexColor = "#0000FF";
const DEBUG_GREEN: HexColor = "#00FF00";

export default function Render(renderer: CanvasRenderer, objects: Entity[]) {
    /**
     * The main rendering context, belonging to the renderer's attached canvas.
     */
    let ctx: RenderingContext2D = renderer.context;
    ctx.clearRect(0, 0, renderer.canvas.width, renderer.canvas.height);
    const length = objects.length;
    for (let i: number = 0; i < length; i++) {
        const entity = objects[i];
        if (entity.Sprite === undefined) {
            continue;
        }
        const sprite = entity.Sprite;
        const alpha = sprite.opacity;
        // If the sprite is animated, run the next update
        if (sprite instanceof AnimatedSprite) {
            sprite["nextFrame"]();
        }
        ctx.globalAlpha = alpha;
        const x = entity.transform.x;
        const y = entity.transform.y;
        const rot = entity.transform.rotation;
        const renderSize = entity["_renderSize"];
        // Calculate rendering origin, in real world space if no rotation is applied, otherwise use canvas 0,0
        const rox = (rot !== 0 ? 0 : x) - (renderSize.x / 2);
        const roy = (rot !== 0 ? 0 : y) - (renderSize.y / 2);
        // If the object is rotated, rotate the canvas and then move its origin to the object's coordinates
        if (rot !== 0) {
            ctx.translate(x, y);
            ctx.rotate(rot);
        }
        ctx.translate(rox, roy);
        ctx.fillStyle = sprite.value;
        ctx.fillRect(0, 0, renderSize.x, renderSize.y);
        ctx.resetTransform();
    }
    // Run debug markers
    if (
        renderer.options.drawRenderBounds ||
        renderer.options.drawColliders ||
        renderer.options.drawColliderBounds
    ) {
        ctx.resetTransform();
        ctx.globalAlpha = 1;
        for (const entity of objects) {
            const x = entity.transform.x;
            const y = entity.transform.y;
            const rotation = entity.transform.rotation;
            const size = entity.RenderSize;
            if (renderer.options.drawRenderBounds) {
                drawRect(ctx, x, y, size.x, size.y, rotation, DEBUG_MAGENTA, false, 2);
                drawCircle(ctx, x, y, 2, DEBUG_MAGENTA, false, 2);
            }
            if (renderer.options.drawColliders == false || renderer.options.drawColliderBounds == false) {
                continue;
            }
            for (let index = 0; index < entity.attributes.length; index++) {
                const attrib = entity.attributes[index];
                if (attrib instanceof Collider2D == false) {
                    continue;
                }
                const shape = attrib.shape;
                if (renderer.options.drawColliderBounds) {
                    drawCircle(ctx, x, y, shape.resolverRadius, DEBUG_RED, false, 1);
                }
                if (renderer.options.drawColliders) {
                    const data = attrib.resolve();
                    if (shape instanceof CircleShape2D) {
                        drawCircle(ctx, data[0].x, data[0].y, data[1].x, DEBUG_GREEN, false, 2);
                    }
                    else {
                        drawPoly(ctx, data, DEBUG_GREEN, false, 2);
                    }
                }
            }
        }
    }  
}

/**
 * Sets the transform in two steps instead of several. More efficient on Firefox (~25%) but extremely slow on chromium. 
 * @param ctx 
 * @param position 
 * @param rotation 
 * @param renderSize 
 */
function transformRender(ctx: RenderingContext2D, position: vector2D, rotation: number, renderSize: vector2D) {
    const sin = Math.sin(rotation);
    const cos = Math.cos(rotation);
    ctx.setTransform(cos, sin, -sin, cos, position.x, position.y);
    ctx.transform(1, 0, 0, 1, -(renderSize.x / 2), -(renderSize.y / 2));
    ctx.fillRect(-(renderSize.x / 2), -(renderSize.y / 2), renderSize.x, renderSize.y);
}

const EMPTY_ARRAY: Readonly<[]> = [];
const DASH_ARRAY: [number] = [0];
function setCtxDash(ctx: RenderingContext2D, dash?: number | null) {
    if (dash === null || dash === undefined || dash <= 0) {
        ctx.setLineDash(EMPTY_ARRAY);
        return;
    }
    DASH_ARRAY[0] = dash;
    ctx.setLineDash(DASH_ARRAY);
}

/**
 * Draws a circle.
 * @param ctx The target canvas' renderer context.
 * @param x The X coordinate of the circle's centre.
 * @param y The y coordinate of the circle's centre.
 * @param radius 
 * @param colour The colour of the circle.
 * @param fill Whether the circle should be filled or not.
 * @param strokeWidth The outline's width.
 * @param dashed Whether the shape's outline should be dashed. The value will be the length of the dashes and the gaps between them.
 */
export function drawCircle(ctx: RenderingContext2D, x: number, y: number, radius: number, colour: HexColor, fill: boolean = false, strokeWidth: number = 2, dashed: null | number = null) {
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, 360);
    if (fill) {
        ctx.fillStyle = colour;
        ctx.fill();
    }
    else {
        setCtxDash(ctx, dashed);
        ctx.strokeStyle = colour;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
    }
    ctx.closePath();
    setCtxDash(ctx);
}

/**
 * Draws a rect.
 * @param ctx The target canvas' renderer context.
 * @param x The X coordinate of the rect's centre.
 * @param y The Y coordinate of the rect's centre.
 * @param w The width of the rect.
 * @param h The height of the rect.
 * @param rotation Rotation in radians.
 * @param colour The colour of the rect.
 * @param fill Whether the rect should be filled or not.
 * @param strokeWidth The outline's width.
 * @param dashed Whether the shape's outline should be dashed. The value will be the length of the dashes and the gaps between them.
 */
export function drawRect(ctx: RenderingContext2D, x: number, y: number, w: number, h: number, rotation: number, colour: HexColor, fill: boolean = false, strokeWidth: number = 2, dashed: null | number = null) {
    ctx.beginPath();
    const rox = (rotation !== 0 ? 0 : x) - (w / 2);
    const roy = (rotation !== 0 ? 0 : y) - (h / 2);
    setCtxDash(ctx, dashed);
    if (rotation != 0) {
        ctx.translate(x, y);
        ctx.rotate(rotation);
        ctx.translate(rox, roy);
        ctx.rect(0, 0, w, h);
    }
    else {
        ctx.rect(rox, roy, w, h);
    }
    if (fill) {
        ctx.fillStyle = colour;
        ctx.fill();
    }
    else {
        ctx.strokeStyle = colour;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
    }
    ctx.closePath();
    setCtxDash(ctx);
    ctx.resetTransform();
}

/**
 * Draws an arbitrary polygon.
 * @param ctx The target canvas' renderer context.
 * @param vertices The polygon's vertices in canvas coordinates.
 * @param colour The colour of the rect.
 * @param fill Whether the rect should be filled or not.
 * @param strokeWidth The outline's width.
 * @param dashed Whether the shape's outline should be dashed. The value will be the length of the dashes and the gaps between them.
 */
export function drawPoly(ctx: RenderingContext2D, vertices: vector2D[], colour: HexColor, fill: boolean = false, strokeWidth: number = 2, dashed: null | number = null) {
    ctx.beginPath();
    setCtxDash(ctx, dashed);
    //
    ctx.moveTo(vertices[0].x, vertices[0].y);
    for (let index = 1; index < vertices.length; index++) {
        const vertex = vertices[index];
        ctx.lineTo(vertex.x, vertex.y);
    }
    // Draw the line from the last to the first vertex
    ctx.lineTo(vertices[0].x, vertices[0].y);
    //
    if (fill) {
        ctx.fillStyle = colour;
        ctx.fill();
    }
    else {
        ctx.strokeStyle = colour;
        ctx.lineWidth = strokeWidth;
        ctx.stroke();
    }
    ctx.closePath();
    setCtxDash(ctx);
}