import type { vector2D } from "../Types/Types";
import { Collider2D } from "./Attributes/Collider2D";
import type Entity from "./Entity";

export default class EntityGroup {
    private _items: Entity[] = [];

    public get Items(): Entity[] {
        return [...this._items];
    }

    public Add(entity: Entity) {
        if (this._items.includes(entity) == false) {
            this._items.push(entity);
        }
    }

    public Remove(entity: Entity) {
        const idx = this._items.indexOf(entity);
        if (idx === -1) {
            return;
        }
        this._items.splice(idx, 1);
    }

    public Translate(vector: vector2D) {
        for (const item of this._items) {
            item.Translate(vector);
        }
    }

    public MoveTowards(targetCoordinates: vector2D, step: number) {
        for (const item of this._items) {
            item.MoveTowards(targetCoordinates, step);
        }
    }

    /*
    public IsIntersecting(target: Entity): boolean {
        for (const item of this._items) {
            Collider2D.getIntersections(item, target);
            const res = item.GetIntersections(target);
            if (res !== undefined && res.size !== 0) {
                return true;
            }
        }
        return false;
    }
    */

    public GetIntersections(target: Entity): Map<Entity, Map<Collider2D, Collider2D[]>> | undefined {
        let res: Map<Entity, Map<Collider2D, Collider2D[]>> | undefined;
        for (const item of this._items) {
            const intersections = Collider2D.getIntersections(item, target);
            if (intersections) {
                res ??= new Map();
                res.set(item, intersections);
            }
        }
        return res;
    }
}