export class EventBus {
  constructor() {
    this.handlers = new Map();
  }

  on(eventName, handler) {
    const list = this.handlers.get(eventName) || [];
    list.push(handler);
    this.handlers.set(eventName, list);
  }

  emit(eventName, payload) {
    const list = this.handlers.get(eventName) || [];
    list.forEach((handler) => handler(payload));
  }
}
