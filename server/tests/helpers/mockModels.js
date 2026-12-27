import { vi } from 'vitest';

export function makeMockHelpers() {
  function mockSave() {
    if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return Promise.resolve(this);
  }

  function chainable(initialResult) {
    let result = initialResult;
    let skipN = 0;
    let limitN = null;
    const thenable = {
      sort: () => thenable,
      skip: (n) => { skipN = Number(n) || 0; return thenable; },
      limit: (n) => { limitN = Number(n) || null; return thenable; },
      lean: () => {
        let sliced = result;
        if (skipN) sliced = sliced.slice(skipN);
        if (limitN !== null) sliced = sliced.slice(0, limitN);
        return Promise.resolve(sliced);
      },
      then: (onFulfilled, onRejected) => Promise.resolve(result).then(onFulfilled, onRejected),
    };
    return thenable;
  }

  function makeModel(data, store) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `obj-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    this.store = store;
    if (this.__v === undefined) this.__v = 0;
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = this.updatedAt || new Date();
  }
  makeModel.prototype.save = mockSave;
  makeModel.prototype.toObject = function () { return { ...this }; };
  makeModel.prototype.comparePassword = async function (candidate) {
    if (typeof this.passwordHash !== 'string') return false;
    if (this.passwordHash.startsWith('$2')) {
      const bcrypt = (await import('bcrypt')).default;
      return bcrypt.compare(candidate, this.passwordHash);
    }
    return this.passwordHash === candidate;
  };

  function matches(query, doc) {
    for (const [k, v] of Object.entries(query)) {
      if (v === null || v === undefined) {
        if (doc[k] !== v) return false;
        continue;
      }
      if (typeof v === 'object') {
        if (v.$ne !== undefined && doc[k] === v.$ne) return false;
        if (v.$in !== undefined && !v.$in.includes(doc[k])) return false;
        if (v.$exists === false && doc[k] !== undefined) return false;
        continue;
      }
      if (doc[k] !== v) return false;
    }
    return true;
  }

  function mockFind(query, store) {
    const found = Array.from(store.values()).filter((d) => matches(query, d));
    return chainable(found.map((d) => new makeModel(d, store)));
  }

  function mockFindOne(query, store) {
    const found = Array.from(store.values()).find((d) => matches(query, d)) || null;
    if (!found) return chainable(null);
    return chainable(new makeModel(found, store));
  }

  function mockFindById(id, store) {
    const found = store.get(id) || null;
    if (!found) return chainable(null);
    return chainable(new makeModel(found, store));
  }

  function mockCountDocuments(query, store) {
    const found = Array.from(store.values()).filter((d) => matches(query, d));
    return Promise.resolve(found.length);
  }

  function mockFindOneAndUpdate(query, update, store) {
    const found = Array.from(store.values()).find((d) => matches(query, d));
    if (!found) return Promise.resolve(null);
    Object.assign(found, update);
    return Promise.resolve(new makeModel(found, store));
  }

  return {
    mockSave,
    chainable,
    makeModel,
    mockFind,
    mockFindOne,
    mockFindById,
    mockCountDocuments,
    mockFindOneAndUpdate,
  };
}