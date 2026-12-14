'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  init: () => ipcRenderer.invoke('init'),
  setBoard: (projects) => ipcRenderer.invoke('board:set', projects),
  setSettings: (patch) => ipcRenderer.invoke('settings:set', patch),
  setKey: (key) => ipcRenderer.invoke('key:set', key),
  testKey: () => ipcRenderer.invoke('key:test'),
  listModels: () => ipcRenderer.invoke('models:list'),
  processText: (text) => ipcRenderer.invoke('ai:process', text),
  setCategories: (list) => ipcRenderer.invoke('cats:set', list),
  listDays: () => ipcRenderer.invoke('day:list'),
  getDay: (date) => ipcRenderer.invoke('day:get', date),
  listDone: () => ipcRenderer.invoke('done:list'),
  minimize: () => ipcRenderer.invoke('win:minimize'),
  zoom: () => ipcRenderer.invoke('win:zoom'),
  close: () => ipcRenderer.invoke('win:close'),
  openFolder: () => ipcRenderer.invoke('open:folder'),
  onBoardUpdated: (cb) => ipcRenderer.on('board:updated', (_e, payload) => cb(payload))
});
