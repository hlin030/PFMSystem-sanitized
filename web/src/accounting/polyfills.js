if (!Array.prototype.flatMap) {
  Array.prototype.flatMap = function flatMap(callback, thisArg) {
    return Array.prototype.concat.apply([], this.map(callback, thisArg));
  };
}

if (!Object.fromEntries) {
  Object.fromEntries = function fromEntries(entries) {
    const result = {};
    for (const [key, value] of entries) {
      result[key] = value;
    }
    return result;
  };
}
