export interface IEventTypes { [key: string]: (...args: any[]) => void };

/**
 * Custom event emitter implementation. 
 * 
 * Use {@link IEventTypes} to define event - handler pairs for custom implementations.
 */
export abstract class EventEmitter<EventTypes extends IEventTypes> {
    private readonly _eventBuckets: Map<keyof EventTypes, Set<EventTypes[keyof EventTypes]>> = new Map();

    /**
     * Subscribe a handler to the given event.
     * @param type 
     * @param handler 
     */
    public on<EventType extends keyof EventTypes>(type: EventType, handler: EventTypes[EventType]) {
        let bucket = this._eventBuckets.get(type);
        if (bucket === undefined) {
            bucket = new Set();
            this._eventBuckets.set(type, bucket);
        }
        bucket.add(handler);
    }

    /**
     * Unsubscribe a handler from the given event.
     * @param type 
     * @param handler 
     * @returns 
     */
    public off<EventType extends keyof EventTypes>(type: EventType, handler: EventTypes[EventType]) {
        const bucket = this._eventBuckets.get(type);
        if (bucket === undefined) {
            return;
        }
        bucket.delete(handler);
    }

    /**
     * Dispatch an event. This will synchronously call the associated handlers in their subscription order.
     * @param type 
     * @param args 
     * @returns 
     */
    protected dispatchEvent<EventType extends keyof EventTypes>(type: EventType, ...args: Parameters<EventTypes[EventType]>) {
        const bucket = this._eventBuckets.get(type);
        if (bucket === undefined) {
            return;
        }
        for (const element of bucket) {
            element(args);
        }
    }

    /**
     * Clears the specified event bucket, or clears all buckets if non is given.
     * @param type 
     */
    protected removeAllListeners<EventType extends keyof EventTypes>(type?: EventType ) {
        if (type) {
            this._eventBuckets.get(type)?.clear();
        }
        else {
            this._eventBuckets.clear();
        }
    }
}