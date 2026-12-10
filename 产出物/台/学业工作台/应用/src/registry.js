/* module: registry | M1 模块注册表（经典脚本，file:// 可用） */
(function (WB) {
  'use strict';
  var modules = Object.create(null);

  function register(manifest, lifecycle) {
    if (!manifest || !manifest.id) throw new Error('WB.register: manifest.id is required');
    modules[manifest.id] = {
      manifest: manifest,
      lifecycle: lifecycle || {}
    };
    return manifest;
  }
  function get(id) { return modules[id] || null; }
  function has(id) { return Object.prototype.hasOwnProperty.call(modules, id); }
  function list() {
    return Object.keys(modules).map(function (id) { return modules[id].manifest; });
  }

  WB.register = register;
  WB.get = get;
  WB.has = has;
  WB.list = list;
  WB.registry = { register: register, get: get, has: has, list: list };
})(window.WB = window.WB || {});
