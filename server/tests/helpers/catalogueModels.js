function chainable(result) {
  let skipN = 0;
  let limitN = null;
  const resolveSlice = () => {
    if (!Array.isArray(result)) return result;
    let sliced = result;
    if (skipN) sliced = sliced.slice(skipN);
    if (limitN !== null) sliced = sliced.slice(0, limitN);
    return sliced;
  };
  const thenable = {
    sort: () => thenable,
    select: () => thenable,
    skip: (n) => { skipN = Number(n) || 0; return thenable; },
    limit: (n) => { limitN = Number(n) || null; return thenable; },
    lean: () => Promise.resolve(resolveSlice()),
    then: (onFulfilled, onRejected) => Promise.resolve(resolveSlice()).then(onFulfilled, onRejected),
  };
  return thenable;
}

const MODEL_NAMES = [
  'AcademicBatch',
  'Bookmark',
  'Chapter',
  'College',
  'ContentReport',
  'CurriculumVersion',
  'Discipline',
  'FileUpload',
  'Institution',
  'Programme',
  'Progress',
  'PYQ',
  'PYQTopicMapping',
  'Subject',
  'SubjectOffering',
  'TheoryContent',
  'Topic',
  'Unit',
];

function createStubModel(name) {
  function Model(data) {
    if (data) Object.assign(this, data);
    if (!this._id) this._id = `mock-${name}-${Math.random().toString(36).slice(2)}`;
    this.__v = 0;
    this.createdAt = this.createdAt || new Date();
    this.updatedAt = this.updatedAt || new Date();
  }
  return Model;
}

export function catalogueModelStubs() {
  const models = {};
  for (const name of MODEL_NAMES) {
    const Model = createStubModel(name);
    Model.prototype.save = async function () { return this; };
    Model.prototype.toObject = function () { return { ...this }; };
    Model.prototype.toSafeObject = Model.prototype.toObject;
    Model.find = () => chainable([]);
    Model.findOne = () => chainable(null);
    Model.findById = () => chainable(null);
    Model.findOneAndUpdate = () => Promise.resolve(null);
    Model.updateMany = () => Promise.resolve({ modifiedCount: 0, matchedCount: 0 });
    Model.countDocuments = () => Promise.resolve(0);
    Model.create = async (data) => {
      const doc = new Model(data);
      await doc.save();
      return doc;
    };
    models[name] = Model;
  }
  models.MODELS = MODEL_NAMES;
  return models;
}