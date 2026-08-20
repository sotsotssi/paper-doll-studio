'use strict';

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const mod = (value, divisor) => ((value % divisor) + divisor) % divisor;

const APP_VERSION = '1.1.0-static';
const PROJECT_FILE_FORMAT = 'paper-joint-studio-project';
const PROJECT_FILE_VERSION = 1;

const DEFAULT_PAPER_STYLE = Object.freeze({
  shadowEnabled: true,
  shadowOpacity: 0.26,
  shadowBlur: 8,
  shadowOffsetX: 4,
  shadowOffsetY: 6,
  depthGain: 1.25,
  grain: 0.035,
  backgroundColor: '#f4efe6',
  transparent: true,
});

const DEFAULT_MOTION = Object.freeze({
  type: 'none',
  enabled: false,
  amplitude: 2,
  period: 2.4,
  phase: 0,
  easing: 'sineInOut',
});

const state = {
  project: null,
  nodeMap: new Map(),
  imageMap: new Map(),
  selectedId: null,
  playing: true,
  time: 0,
  loopDuration: 2.4,
  zoom: 0.85,
  lastFrameTime: performance.now(),
  jointPlacementMode: false,
  showJoints: true,
  showBounds: false,
  previewShadow: true,
  copiedSettings: null,
  copiedMotion: null,
  pendingReplaceNodeId: null,
  noiseCanvas: null,
  noisePatternByContext: new WeakMap(),
  capabilities: null,
  objectUrls: new Set(),
  exportRunning: false,
  renderRequested: true,
};

const refs = {
  openFileButton: $('#openFileButton'),
  openFolderButton: $('#openFolderButton'),
  openImagesButton: $('#openImagesButton'),
  fileInput: $('#fileInput'),
  folderInput: $('#folderInput'),
  imagesInput: $('#imagesInput'),
  projectInput: $('#projectInput'),
  replaceImageInput: $('#replaceImageInput'),
  batchReplaceImagesInput: $('#batchReplaceImagesInput'),
  sampleButton: $('#sampleButton'),
  emptySampleButton: $('#emptySampleButton'),
  helpButton: $('#helpButton'),
  projectName: $('#projectName'),
  projectSize: $('#projectSize'),
  projectLayerCount: $('#projectLayerCount'),
  loadProjectButton: $('#loadProjectButton'),
  saveProjectButton: $('#saveProjectButton'),
  serverStatusDot: $('#serverStatusDot'),
  serverStatusText: $('#serverStatusText'),
  layerTree: $('#layerTree'),
  collapseAllButton: $('#collapseAllButton'),
  expandAllButton: $('#expandAllButton'),
  showJointsToggle: $('#showJointsToggle'),
  showAllJointsButton: $('#showAllJointsButton'),
  hideAllJointsButton: $('#hideAllJointsButton'),
  jointVisibilitySummary: $('#jointVisibilitySummary'),
  showBoundsToggle: $('#showBoundsToggle'),
  onionShadowToggle: $('#onionShadowToggle'),
  playPauseButton: $('#playPauseButton'),
  restartButton: $('#restartButton'),
  currentTimeLabel: $('#currentTimeLabel'),
  timelineSlider: $('#timelineSlider'),
  zoomSlider: $('#zoomSlider'),
  zoomOutButton: $('#zoomOutButton'),
  zoomInButton: $('#zoomInButton'),
  zoomLabel: $('#zoomLabel'),
  fitButton: $('#fitButton'),
  stageScroll: $('#stageScroll'),
  stageEmpty: $('#stageEmpty'),
  canvasWrap: $('#canvasWrap'),
  stageCanvas: $('#stageCanvas'),
  jointPlacementHint: $('#jointPlacementHint'),
  stageMessage: $('#stageMessage'),
  sourcePill: $('#sourcePill'),
  noSelectionInspector: $('#noSelectionInspector'),
  selectionInspector: $('#selectionInspector'),
  selectedIcon: $('#selectedIcon'),
  selectedType: $('#selectedType'),
  selectedNameInput: $('#selectedNameInput'),
  selectedPath: $('#selectedPath'),
  moveLayerUpButton: $('#moveLayerUpButton'),
  moveLayerDownButton: $('#moveLayerDownButton'),
  duplicateSettingsButton: $('#duplicateSettingsButton'),
  pasteSettingsButton: $('#pasteSettingsButton'),
  copyMotionButton: $('#copyMotionButton'),
  pasteMotionButton: $('#pasteMotionButton'),
  selectedVisibleInput: $('#selectedVisibleInput'),
  selectedOpacityInput: $('#selectedOpacityInput'),
  selectedOpacityOutput: $('#selectedOpacityOutput'),
  positionFields: $('#positionFields'),
  selectedXInput: $('#selectedXInput'),
  selectedYInput: $('#selectedYInput'),
  motionParentSelect: $('#motionParentSelect'),
  replaceSelectedImageButton: $('#replaceSelectedImageButton'),
  replaceSelectedImageHelp: $('#replaceSelectedImageHelp'),
  jointStatusBadge: $('#jointStatusBadge'),
  selectedJointVisibleInput: $('#selectedJointVisibleInput'),
  pivotXInput: $('#pivotXInput'),
  pivotYInput: $('#pivotYInput'),
  placeJointButton: $('#placeJointButton'),
  centerJointButton: $('#centerJointButton'),
  clearJointButton: $('#clearJointButton'),
  jointHelperText: $('#jointHelperText'),
  motionEnabledInput: $('#motionEnabledInput'),
  motionTypeSelect: $('#motionTypeSelect'),
  amplitudeLabel: $('#amplitudeLabel'),
  motionAmplitudeInput: $('#motionAmplitudeInput'),
  motionAmplitudeOutput: $('#motionAmplitudeOutput'),
  motionPeriodInput: $('#motionPeriodInput'),
  motionPeriodOutput: $('#motionPeriodOutput'),
  motionPhaseInput: $('#motionPhaseInput'),
  motionPhaseOutput: $('#motionPhaseOutput'),
  motionEasingSelect: $('#motionEasingSelect'),
  shadowEnabledInput: $('#shadowEnabledInput'),
  shadowOpacityInput: $('#shadowOpacityInput'),
  shadowOpacityOutput: $('#shadowOpacityOutput'),
  shadowBlurInput: $('#shadowBlurInput'),
  shadowBlurOutput: $('#shadowBlurOutput'),
  shadowXInput: $('#shadowXInput'),
  shadowYInput: $('#shadowYInput'),
  depthGainInput: $('#depthGainInput'),
  depthGainOutput: $('#depthGainOutput'),
  grainInput: $('#grainInput'),
  grainOutput: $('#grainOutput'),
  backgroundColorInput: $('#backgroundColorInput'),
  backgroundColorText: $('#backgroundColorText'),
  transparentPreviewInput: $('#transparentPreviewInput'),
  resetPaperStyleButton: $('#resetPaperStyleButton'),
  saveProjectPanelButton: $('#saveProjectPanelButton'),
  loadProjectPanelButton: $('#loadProjectPanelButton'),
  replaceSelectedImagePanelButton: $('#replaceSelectedImagePanelButton'),
  batchReplaceImagesButton: $('#batchReplaceImagesButton'),
  replacementTargetLabel: $('#replacementTargetLabel'),
  batchReplaceResult: $('#batchReplaceResult'),
  exportFilenameInput: $('#exportFilenameInput'),
  exportFpsInput: $('#exportFpsInput'),
  exportDurationInput: $('#exportDurationInput'),
  exportScaleSelect: $('#exportScaleSelect'),
  exportQualityInput: $('#exportQualityInput'),
  exportQualityOutput: $('#exportQualityOutput'),
  exportTransparentInput: $('#exportTransparentInput'),
  exportFrameCount: $('#exportFrameCount'),
  exportPixelSize: $('#exportPixelSize'),
  exportButton: $('#exportButton'),
  exportProgress: $('#exportProgress'),
  exportProgressBar: $('#exportProgressBar'),
  exportProgressText: $('#exportProgressText'),
  busyOverlay: $('#busyOverlay'),
  busyTitle: $('#busyTitle'),
  busyDetail: $('#busyDetail'),
  toastStack: $('#toastStack'),
  helpModal: $('#helpModal'),
  clipModal: $('#clipModal'),
};

function requestRender() {
  state.renderRequested = true;
}

function showToast(message, type = '') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`.trim();
  toast.textContent = message;
  refs.toastStack.append(toast);
  window.setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(8px)';
    window.setTimeout(() => toast.remove(), 220);
  }, type === 'error' ? 5500 : 3200);
}

function setBusy(active, title = '처리 중', detail = '잠시만 기다려 주세요.') {
  refs.busyOverlay.hidden = !active;
  refs.busyTitle.textContent = title;
  refs.busyDetail.textContent = detail;
}

function openModal(element) {
  element.hidden = false;
}

function closeModal(element) {
  element.hidden = true;
}

function countNodes(type = null) {
  let count = 0;
  for (const node of state.nodeMap.values()) {
    if (node.id === 'root') continue;
    if (!type || node.type === type) count += 1;
  }
  return count;
}

function jointNodes() {
  return [...state.nodeMap.values()].filter(node => node.id !== 'root' && node.type !== 'marker' && node.hasJoint);
}

function updateJointVisibilityControls() {
  const nodes = jointNodes();
  const visibleCount = nodes.filter(node => node.jointVisible !== false).length;
  refs.jointVisibilitySummary.textContent = nodes.length
    ? `개별 표시 ${visibleCount} / ${nodes.length}`
    : '관절점 0개';
  refs.showAllJointsButton.disabled = !nodes.length || visibleCount === nodes.length;
  refs.hideAllJointsButton.disabled = !nodes.length || visibleCount === 0;
}

function setAllJointVisibility(visible) {
  const nodes = jointNodes();
  if (!nodes.length) {
    showToast('표시 상태를 바꿀 관절점이 없습니다.', 'warning');
    return;
  }
  for (const node of nodes) node.jointVisible = visible;
  if (visible) {
    state.showJoints = true;
    refs.showJointsToggle.checked = true;
  }
  updateJointVisibilityControls();
  renderLayerTree();
  renderInspector();
  requestRender();
  showToast(visible ? `관절점 ${nodes.length}개를 모두 표시합니다.` : `관절점 ${nodes.length}개를 모두 숨겼습니다.`, 'success');
}

function updateProjectControls() {
  const hasProject = Boolean(state.project);
  const selected = selectedNode();
  const replaceable = Boolean(selected && selected.type === 'layer');
  refs.saveProjectButton.disabled = !hasProject;
  refs.saveProjectPanelButton.disabled = !hasProject;
  refs.batchReplaceImagesButton.disabled = !hasProject || countNodes('layer') === 0;
  refs.replaceSelectedImageButton.disabled = !replaceable;
  refs.replaceSelectedImagePanelButton.disabled = !replaceable;
  refs.replaceSelectedImageButton.hidden = !replaceable;
  refs.replaceSelectedImageHelp.hidden = !replaceable;
  refs.replacementTargetLabel.classList.toggle('ready', replaceable);
  refs.replacementTargetLabel.textContent = replaceable
    ? `교체 대상: ${selected.path || selected.name}`
    : '레이어를 선택하면 개별 교체할 수 있습니다.';
}

function sanitizeFilename(value) {
  return (value || 'paper-joint')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80) || 'paper-joint';
}

function normalizeMotion(node) {
  const hasJoint = Boolean(node.hasJoint);
  node.motion = {
    ...DEFAULT_MOTION,
    ...(hasJoint ? { type: 'hinge', enabled: true, amplitude: 4 } : {}),
    ...(node.motion || {}),
  };
  node.motion.type = node.motion.type || 'none';
  node.motion.enabled = Boolean(node.motion.enabled && node.motion.type !== 'none');
  node.motion.amplitude = Number.isFinite(Number(node.motion.amplitude)) ? Number(node.motion.amplitude) : 2;
  node.motion.period = clamp(Number(node.motion.period) || 2.4, 0.1, 60);
  node.motion.phase = mod(Number(node.motion.phase) || 0, 1);
  node.motion.easing = node.motion.easing || 'sineInOut';
}

function normalizeProject(manifest, cloneManifest = true) {
  const project = cloneManifest ? structuredClone(manifest) : manifest;
  project.width = Math.max(1, Number(project.width) || 640);
  project.height = Math.max(1, Number(project.height) || 640);
  project.name = project.name || 'paper-joint';
  project.paperStyle = { ...DEFAULT_PAPER_STYLE, ...(project.paperStyle || {}) };
  project.root = project.root || { id: 'root', type: 'group', name: project.name, children: [] };
  project.root.id = 'root';
  project.root.parentId = null;

  state.nodeMap = new Map();
  const visit = (node, parentId = null, depth = 0) => {
    node.parentId = parentId;
    node.children = Array.isArray(node.children) ? node.children : [];
    node.visible = node.visible !== false;
    node.opacity = clamp(Number(node.opacity ?? 1), 0, 1);
    node.x = Number(node.x) || 0;
    node.y = Number(node.y) || 0;
    node.width = Math.max(0, Number(node.width) || 0);
    node.height = Math.max(0, Number(node.height) || 0);
    node.pivotX = Number.isFinite(Number(node.pivotX)) ? Number(node.pivotX) : node.width / 2;
    node.pivotY = Number.isFinite(Number(node.pivotY)) ? Number(node.pivotY) : node.height / 2;
    node.depth = Number.isFinite(Number(node.depth)) ? Number(node.depth) : depth;
    node.hasJoint = Boolean(node.hasJoint);
    node.jointVisible = node.jointVisible !== false;
    node.motionParentId = node.motionParentId || null;
    node.collapsed = Boolean(node.collapsed);
    if (node.type === 'layer') {
      node.assetName = node.assetName || String(node.path || node.name || 'layer').split('/').pop();
      node.assetKey = node.assetKey || node.path || node.assetName || node.name;
      node.assetMime = node.assetMime || '';
    }
    normalizeMotion(node);
    state.nodeMap.set(node.id, node);
    for (const child of node.children) visit(child, node.id, depth + 1);
  };
  visit(project.root, null, 0);
  state.project = project;
  recomputeDrawOrder();
  updateLoopDuration();
  return project;
}

function recomputeDrawOrder() {
  if (!state.project) return;
  const order = [];
  const visit = node => {
    for (const child of [...(node.children || [])].reverse()) {
      if (child.type === 'group') visit(child);
      else if (child.type === 'layer') order.push(child.id);
    }
  };
  visit(state.project.root);
  state.project.drawOrder = order;
  order.forEach((id, index) => {
    const node = state.nodeMap.get(id);
    if (node) node.zIndex = index;
  });
}

function updateLoopDuration() {
  if (!state.project) {
    state.loopDuration = 2.4;
    return;
  }
  const activePeriods = [...state.nodeMap.values()]
    .filter(node => node.motion?.enabled && node.motion.type !== 'none')
    .map(node => Number(node.motion.period) || 2.4);
  state.loopDuration = clamp(activePeriods.length ? Math.max(...activePeriods) : 2.4, 0.4, 12);
  refs.timelineSlider.max = String(state.loopDuration);
  if (state.time > state.loopDuration) state.time = 0;
  if (!document.activeElement || document.activeElement !== refs.exportDurationInput) {
    refs.exportDurationInput.value = String(Number(state.loopDuration.toFixed(2)));
  }
  updateExportEstimate();
}

async function loadImagesForProject() {
  state.imageMap = new Map();
  const loadPromises = [];
  for (const node of state.nodeMap.values()) {
    if (node.type !== 'layer' || !node.assetUrl) continue;
    const image = new Image();
    image.decoding = 'async';
    const promise = new Promise((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(`레이어 이미지를 읽지 못했습니다: ${node.name}`));
    });
    image.src = node.assetUrl;
    state.imageMap.set(node.id, image);
    loadPromises.push(promise);
  }
  await Promise.all(loadPromises);

  let totalPixels = 0;
  for (const [nodeId, image] of state.imageMap.entries()) {
    const node = state.nodeMap.get(nodeId);
    const width = image.naturalWidth || image.width || 0;
    const height = image.naturalHeight || image.height || 0;
    if (!width || !height) throw new Error(`레이어 이미지 크기를 확인하지 못했습니다: ${node?.name || nodeId}`);
    if (width > STATIC_LIMITS.dimension || height > STATIC_LIMITS.dimension) {
      throw new Error(`이미지 한 변은 ${STATIC_LIMITS.dimension.toLocaleString()}px 이하여야 합니다: ${node?.name || nodeId}`);
    }
    totalPixels += width * height;
    if (totalPixels > STATIC_LIMITS.totalPixels) throw new Error('레이어 전체 픽셀 수가 브라우저 안전 제한을 넘었습니다.');
    if (node) {
      node.assetOriginalWidth = Number(node.assetOriginalWidth) || width;
      node.assetOriginalHeight = Number(node.assetOriginalHeight) || height;
    }
  }
}

function findFirstSelectableNode() {
  if (!state.project) return null;
  let result = null;
  const visit = node => {
    for (const child of node.children || []) {
      if (result) return;
      if (child.type === 'layer' || child.type === 'group') {
        result = child;
        return;
      }
      visit(child);
    }
  };
  visit(state.project.root);
  return result;
}

function captureEditorView() {
  return {
    selectedId: state.selectedId,
    showJoints: state.showJoints,
    showBounds: state.showBounds,
    previewShadow: state.previewShadow,
    zoom: state.zoom,
    time: state.time,
    playing: state.playing,
  };
}

function applyEditorView(view = null) {
  const saved = view && typeof view === 'object' ? view : {};
  if ('showJoints' in saved) state.showJoints = Boolean(saved.showJoints);
  if ('showBounds' in saved) state.showBounds = Boolean(saved.showBounds);
  if ('previewShadow' in saved) state.previewShadow = Boolean(saved.previewShadow);
  refs.showJointsToggle.checked = state.showJoints;
  refs.showBoundsToggle.checked = state.showBounds;
  refs.onionShadowToggle.checked = state.previewShadow;

  state.time = clamp(Number(saved.time) || 0, 0, state.loopDuration);
  state.playing = 'playing' in saved ? Boolean(saved.playing) : true;
  refs.playPauseButton.textContent = state.playing ? 'Ⅱ' : '▶';
}

function captureExportSettings() {
  return {
    format: selectedExportFormat(),
    filename: refs.exportFilenameInput.value,
    fps: Number(refs.exportFpsInput.value) || 20,
    duration: Number(refs.exportDurationInput.value) || state.loopDuration,
    scale: Number(refs.exportScaleSelect.value) || 1,
    quality: Number(refs.exportQualityInput.value) || 90,
    transparent: refs.exportTransparentInput.checked,
  };
}

function applyExportSettings(settings = null) {
  if (!settings || typeof settings !== 'object') return;
  const filename = String(settings.filename || '').trim();
  if (filename) refs.exportFilenameInput.value = filename;
  refs.exportFpsInput.value = String(clamp(Number(settings.fps) || 20, 1, 60));
  refs.exportDurationInput.value = String(clamp(Number(settings.duration) || state.loopDuration, 0.2, 12));
  const scale = String(clamp(Number(settings.scale) || 1, 0.25, 2));
  if ([...refs.exportScaleSelect.options].some(option => option.value === scale)) refs.exportScaleSelect.value = scale;
  refs.exportQualityInput.value = String(clamp(Number(settings.quality) || 90, 30, 100));
  refs.exportQualityOutput.textContent = refs.exportQualityInput.value;
  refs.exportTransparentInput.checked = settings.transparent !== false;
  const formatRadio = $$('input[name="exportFormat"]').find(radio => radio.value === settings.format && !radio.disabled);
  if (formatRadio) formatRadio.checked = true;
  updateFormatCards();
  updateExportEstimate();
}

async function activateProject(manifest, options = {}) {
  const incomingUrls = new Set(Array.isArray(manifest._objectUrls) ? manifest._objectUrls : []);
  delete manifest._objectUrls;
  const previousUrls = state.objectUrls;

  normalizeProject(manifest, options.cloneManifest !== false);
  setBusy(true, '레이어를 준비하는 중', '이미지와 관절 정보를 캔버스에 연결하고 있습니다.');
  try {
    await loadImagesForProject();
  } catch (error) {
    incomingUrls.forEach(url => URL.revokeObjectURL(url));
    throw error;
  } finally {
    setBusy(false);
  }

  previousUrls.forEach(url => URL.revokeObjectURL(url));
  state.objectUrls = incomingUrls;
  applyEditorView(options.view);
  const requestedSelection = options.view?.selectedId;
  state.selectedId = requestedSelection && state.nodeMap.has(requestedSelection)
    ? requestedSelection
    : findFirstSelectableNode()?.id || null;
  refs.stageEmpty.hidden = true;
  refs.canvasWrap.hidden = false;
  refs.projectName.textContent = state.project.name;
  refs.projectSize.textContent = `${state.project.width} × ${state.project.height}`;
  refs.projectLayerCount.textContent = `레이어 ${countNodes('layer')}`;
  refs.sourcePill.textContent = String(state.project.sourceType || 'sample').toUpperCase();
  refs.exportFilenameInput.value = sanitizeFilename(state.project.name);
  applyProjectStyleToControls();
  if (options.exportSettings) applyExportSettings(options.exportSettings);
  setStageCanvasSize();
  renderLayerTree();
  renderInspector();
  updateJointVisibilityControls();
  updateProjectControls();
  updateExportEstimate();
  refs.stageMessage.textContent = '레이어를 선택해 관절과 움직임을 조정하세요.';
  requestAnimationFrame(() => {
    const savedZoom = Number(options.view?.zoom);
    if (Number.isFinite(savedZoom) && savedZoom > 0) {
      state.zoom = clamp(savedZoom, 0.2, 1.8);
      updateCanvasCssSize();
    } else {
      fitCanvasToView();
    }
  });

  const warnings = Array.isArray(state.project.warnings) ? state.project.warnings : [];
  warnings.slice(0, 3).forEach(message => showToast(message, 'warning'));
  if (warnings.length > 3) showToast(`추가 경고 ${warnings.length - 3}건이 있습니다.`, 'warning');
  requestRender();
}

function setStageCanvasSize() {
  if (!state.project) return;
  refs.stageCanvas.width = state.project.width;
  refs.stageCanvas.height = state.project.height;
  updateCanvasCssSize();
}

function updateCanvasCssSize() {
  if (!state.project) return;
  const cssWidth = Math.max(1, Math.round(state.project.width * state.zoom));
  const cssHeight = Math.max(1, Math.round(state.project.height * state.zoom));
  refs.stageCanvas.style.width = `${cssWidth}px`;
  refs.stageCanvas.style.height = `${cssHeight}px`;
  refs.zoomSlider.value = String(Math.round(state.zoom * 100));
  refs.zoomLabel.textContent = `${Math.round(state.zoom * 100)}%`;
}

function fitCanvasToView() {
  if (!state.project || refs.canvasWrap.hidden) return;
  const availableWidth = Math.max(120, refs.stageScroll.clientWidth - 94);
  const availableHeight = Math.max(120, refs.stageScroll.clientHeight - 94);
  const fit = Math.min(availableWidth / state.project.width, availableHeight / state.project.height, 1.4);
  state.zoom = clamp(fit, 0.2, 1.8);
  updateCanvasCssSize();
}

function easeValue(name, value) {
  const x = clamp(value, 0, 1);
  switch (name) {
    case 'linear': return x;
    case 'quadInOut': return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
    case 'cubicInOut': return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
    case 'smoothstep': return x * x * (3 - 2 * x);
    case 'smootherstep': return x * x * x * (x * (x * 6 - 15) + 10);
    case 'backInOut': {
      const c1 = 1.70158;
      const c2 = c1 * 1.525;
      return x < 0.5
        ? (Math.pow(2 * x, 2) * ((c2 + 1) * 2 * x - c2)) / 2
        : (Math.pow(2 * x - 2, 2) * ((c2 + 1) * (x * 2 - 2) + c2) + 2) / 2;
    }
    case 'sineInOut':
    default:
      return -(Math.cos(Math.PI * x) - 1) / 2;
  }
}

function oscillation(time, motion, phaseOffset = 0) {
  const period = Math.max(0.001, Number(motion.period) || 2.4);
  const phase = mod((time / period) + (Number(motion.phase) || 0) + phaseOffset, 1);
  const triangular = phase < 0.5 ? phase * 2 : (1 - phase) * 2;
  return easeValue(motion.easing, triangular) * 2 - 1;
}

function motionMatrix(node, time, editing = false) {
  const motion = node.motion || DEFAULT_MOTION;
  if (editing || !motion.enabled || motion.type === 'none') return new DOMMatrix();

  const wave = oscillation(time, motion, 0);
  const waveQuarter = oscillation(time, motion, 0.25);
  const amplitude = Number(motion.amplitude) || 0;
  const pivotX = Number(node.x || 0) + Number(node.pivotX || 0);
  const pivotY = Number(node.y || 0) + Number(node.pivotY || 0);
  let angle = 0;
  let dx = 0;
  let dy = 0;
  let scaleX = 1;
  let scaleY = 1;

  switch (motion.type) {
    case 'hinge':
    case 'rotate':
      angle = amplitude * wave;
      break;
    case 'breath': {
      const factor = amplitude / 100;
      scaleY = 1 + factor * wave;
      scaleX = 1 - factor * 0.22 * wave;
      dy = -node.height * factor * 0.12 * wave;
      break;
    }
    case 'bob':
      dy = amplitude * wave;
      break;
    case 'sway':
      angle = amplitude * wave;
      dx = amplitude * 0.16 * waveQuarter;
      break;
    case 'float':
      dy = amplitude * wave;
      dx = amplitude * 0.34 * waveQuarter;
      angle = amplitude * 0.22 * waveQuarter;
      break;
    default:
      break;
  }

  return new DOMMatrix()
    .translate(dx, dy)
    .translate(pivotX, pivotY)
    .rotate(angle)
    .scale(scaleX, scaleY)
    .translate(-pivotX, -pivotY);
}

function getWorldMatrix(node, time, editing, cache, stack = new Set()) {
  if (cache.has(node.id)) return cache.get(node.id);
  if (stack.has(node.id)) return new DOMMatrix();
  stack.add(node.id);

  const parentId = node.motionParentId || node.parentId;
  let matrix = new DOMMatrix();
  if (parentId && state.nodeMap.has(parentId)) {
    matrix = getWorldMatrix(state.nodeMap.get(parentId), time, editing, cache, stack);
  }
  matrix = matrix.multiply(motionMatrix(node, time, editing));
  cache.set(node.id, matrix);
  stack.delete(node.id);
  return matrix;
}

function isStructurallyVisible(node) {
  let current = node;
  const visited = new Set();
  while (current) {
    if (visited.has(current.id)) break;
    visited.add(current.id);
    if (current.visible === false) return false;
    current = current.parentId ? state.nodeMap.get(current.parentId) : null;
  }
  return true;
}

function effectiveOpacity(node) {
  let opacity = 1;
  let current = node;
  const visited = new Set();
  while (current) {
    if (visited.has(current.id)) break;
    visited.add(current.id);
    opacity *= clamp(Number(current.opacity ?? 1), 0, 1);
    current = current.parentId ? state.nodeMap.get(current.parentId) : null;
  }
  return opacity;
}

function canvasBlendMode(value) {
  const raw = String(value || 'normal').toLowerCase().replaceAll('_', '-');
  const map = {
    normal: 'source-over',
    'pass-through': 'source-over',
    multiply: 'multiply',
    screen: 'screen',
    overlay: 'overlay',
    darken: 'darken',
    lighten: 'lighten',
    'color-dodge': 'color-dodge',
    'color-burn': 'color-burn',
    'hard-light': 'hard-light',
    'soft-light': 'soft-light',
    difference: 'difference',
    exclusion: 'exclusion',
    hue: 'hue',
    saturation: 'saturation',
    color: 'color',
    luminosity: 'luminosity',
  };
  return map[raw] || 'source-over';
}

function createNoiseCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const context = canvas.getContext('2d');
  const imageData = context.createImageData(64, 64);
  let seed = 0x2f6e2b1;
  const random = () => {
    seed ^= seed << 13;
    seed ^= seed >>> 17;
    seed ^= seed << 5;
    return ((seed >>> 0) % 10000) / 10000;
  };
  for (let index = 0; index < imageData.data.length; index += 4) {
    const value = Math.round(90 + random() * 165);
    imageData.data[index] = value;
    imageData.data[index + 1] = value;
    imageData.data[index + 2] = value;
    imageData.data[index + 3] = Math.round(40 + random() * 90);
  }
  context.putImageData(imageData, 0, 0);
  return canvas;
}

function getNoisePattern(context) {
  if (!state.noiseCanvas) state.noiseCanvas = createNoiseCanvas();
  let pattern = state.noisePatternByContext.get(context);
  if (!pattern) {
    pattern = context.createPattern(state.noiseCanvas, 'repeat');
    state.noisePatternByContext.set(context, pattern);
  }
  return pattern;
}

function transformedPoint(matrix, x, y) {
  return new DOMPoint(x, y).matrixTransform(matrix);
}

function drawOverlay(context, time, scale, matrixCache, editing) {
  if (!state.project) return;
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.lineCap = 'round';
  context.lineJoin = 'round';

  if (state.showJoints) {
    for (const node of state.nodeMap.values()) {
      if (!node.hasJoint || node.jointVisible === false || node.type === 'marker' || node.id === 'root' || !isStructurallyVisible(node)) continue;
      const matrix = getWorldMatrix(node, time, editing, matrixCache);
      const point = transformedPoint(matrix, node.x + node.pivotX, node.y + node.pivotY);
      const selected = node.id === state.selectedId;
      context.beginPath();
      context.arc(point.x * scale, point.y * scale, selected ? 6 : 4.5, 0, Math.PI * 2);
      context.fillStyle = selected ? 'rgba(216, 82, 50, .96)' : 'rgba(45, 116, 107, .88)';
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = 'rgba(255,255,255,.95)';
      context.stroke();
      context.beginPath();
      context.moveTo(point.x * scale - 9, point.y * scale);
      context.lineTo(point.x * scale + 9, point.y * scale);
      context.moveTo(point.x * scale, point.y * scale - 9);
      context.lineTo(point.x * scale, point.y * scale + 9);
      context.lineWidth = 1;
      context.strokeStyle = selected ? 'rgba(155,50,29,.85)' : 'rgba(37,91,84,.75)';
      context.stroke();
    }
  }

  if (state.showBounds && state.selectedId) {
    const node = state.nodeMap.get(state.selectedId);
    if (node && node.type !== 'marker') {
      const matrix = getWorldMatrix(node, time, editing, matrixCache);
      const corners = [
        transformedPoint(matrix, node.x, node.y),
        transformedPoint(matrix, node.x + node.width, node.y),
        transformedPoint(matrix, node.x + node.width, node.y + node.height),
        transformedPoint(matrix, node.x, node.y + node.height),
      ];
      context.beginPath();
      corners.forEach((point, index) => {
        const x = point.x * scale;
        const y = point.y * scale;
        if (index === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      });
      context.closePath();
      context.setLineDash([6, 4]);
      context.lineWidth = 1;
      context.strokeStyle = 'rgba(216,82,50,.9)';
      context.stroke();
      context.setLineDash([]);
    }
  }
  context.restore();
}

function renderProjectToCanvas(canvas, time, options = {}) {
  if (!state.project) return;
  const scale = Number(options.scale) || 1;
  const transparent = options.transparent ?? state.project.paperStyle.transparent;
  const backgroundColor = options.backgroundColor || state.project.paperStyle.backgroundColor;
  const overlays = Boolean(options.overlays);
  const editing = Boolean(options.editing);
  const preview = Boolean(options.preview);
  const width = Math.max(1, Math.round(state.project.width * scale));
  const height = Math.max(1, Math.round(state.project.height * scale));
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const context = canvas.getContext('2d', { alpha: true });
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, width, height);
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  if (!transparent) {
    context.fillStyle = backgroundColor;
    context.fillRect(0, 0, width, height);
  }

  const matrixCache = new Map();
  const style = state.project.paperStyle;
  const shadowsEnabled = style.shadowEnabled && (!preview || state.previewShadow);

  for (const id of state.project.drawOrder || []) {
    const node = state.nodeMap.get(id);
    const image = state.imageMap.get(id);
    if (!node || !image || !isStructurallyVisible(node)) continue;
    const opacity = effectiveOpacity(node);
    if (opacity <= 0.001) continue;
    const matrix = getWorldMatrix(node, time, editing, matrixCache);

    context.save();
    context.setTransform(
      matrix.a * scale,
      matrix.b * scale,
      matrix.c * scale,
      matrix.d * scale,
      matrix.e * scale,
      matrix.f * scale,
    );
    context.globalAlpha = opacity;
    context.globalCompositeOperation = canvasBlendMode(node.blendMode);

    if (shadowsEnabled) {
      const depth = Math.max(0, Number(node.depth) || 0);
      const zLift = Math.max(0, Number(node.zIndex) || 0) * 0.015;
      const depthFactor = depth * Number(style.depthGain || 0) + zLift;
      context.shadowColor = `rgba(45, 36, 27, ${clamp(Number(style.shadowOpacity) || 0, 0, 0.9)})`;
      context.shadowBlur = Math.max(0, (Number(style.shadowBlur) + depthFactor) * scale);
      context.shadowOffsetX = (Number(style.shadowOffsetX) + depthFactor * 0.22) * scale;
      context.shadowOffsetY = (Number(style.shadowOffsetY) + depthFactor * 0.32) * scale;
    } else {
      context.shadowColor = 'transparent';
      context.shadowBlur = 0;
      context.shadowOffsetX = 0;
      context.shadowOffsetY = 0;
    }

    context.drawImage(image, node.x, node.y, node.width, node.height);
    context.restore();
  }

  if (Number(style.grain) > 0) {
    context.save();
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.globalCompositeOperation = 'source-atop';
    context.globalAlpha = clamp(Number(style.grain), 0, 0.18);
    context.fillStyle = getNoisePattern(context);
    context.fillRect(0, 0, width, height);
    context.restore();
  }

  if (overlays) drawOverlay(context, time, scale, matrixCache, editing);
}

function renderStage() {
  if (!state.project) return;
  renderProjectToCanvas(refs.stageCanvas, state.time, {
    scale: 1,
    transparent: state.project.paperStyle.transparent,
    backgroundColor: state.project.paperStyle.backgroundColor,
    overlays: true,
    editing: state.jointPlacementMode,
    preview: true,
  });
  refs.currentTimeLabel.textContent = state.time.toFixed(2);
  refs.timelineSlider.value = String(state.time);
  state.renderRequested = false;
}

function animationLoop(now) {
  const deltaSeconds = Math.min(0.05, (now - state.lastFrameTime) / 1000);
  state.lastFrameTime = now;
  if (state.project && state.playing && !state.jointPlacementMode && !state.exportRunning) {
    state.time = mod(state.time + deltaSeconds, state.loopDuration);
    state.renderRequested = true;
  }
  if (state.renderRequested) renderStage();
  requestAnimationFrame(animationLoop);
}

function nodeIcon(node) {
  if (node.type === 'group') return '▰';
  if (node.type === 'marker') return '●';
  return '◇';
}

function renderLayerTree() {
  refs.layerTree.innerHTML = '';
  if (!state.project) {
    refs.layerTree.innerHTML = '<div class="empty-list">파일을 가져오면 레이어가 표시됩니다.</div>';
    return;
  }

  const createBranch = parent => {
    const list = document.createElement('ul');
    list.className = 'layer-branch';
    list.setAttribute('role', 'group');

    for (const node of parent.children || []) {
      const item = document.createElement('li');
      item.className = 'layer-node';
      item.dataset.nodeId = node.id;

      const row = document.createElement('div');
      row.className = 'layer-row';
      if (node.id === state.selectedId) row.classList.add('selected');
      if (node.type === 'marker') row.classList.add('marker-row');
      if (!isStructurallyVisible(node)) row.classList.add('muted');
      row.setAttribute('role', 'treeitem');
      row.setAttribute('aria-selected', node.id === state.selectedId ? 'true' : 'false');

      const expander = document.createElement('button');
      expander.type = 'button';
      expander.className = 'layer-expander';
      if (node.type === 'group' && node.children.length) {
        expander.textContent = node.collapsed ? '▸' : '▾';
        expander.addEventListener('click', event => {
          event.stopPropagation();
          node.collapsed = !node.collapsed;
          renderLayerTree();
        });
      } else {
        expander.classList.add('placeholder');
        expander.textContent = '';
      }

      const visibility = document.createElement('input');
      visibility.type = 'checkbox';
      visibility.className = 'layer-visibility';
      visibility.checked = node.type === 'marker' ? false : node.visible !== false;
      visibility.disabled = node.type === 'marker';
      visibility.title = node.type === 'marker' ? '관절 마커는 렌더링하지 않습니다.' : '표시 전환';
      visibility.addEventListener('click', event => event.stopPropagation());
      visibility.addEventListener('change', () => {
        node.visible = visibility.checked;
        renderLayerTree();
        renderInspector();
        requestRender();
      });

      const label = document.createElement('div');
      label.className = 'layer-label';
      const icon = document.createElement('span');
      icon.className = `layer-label-icon ${node.type === 'group' ? 'group' : ''} ${node.type === 'marker' ? 'joint' : ''}`.trim();
      icon.textContent = nodeIcon(node);
      const name = document.createElement('span');
      name.className = 'layer-name';
      name.textContent = node.name;
      name.title = node.path || node.name;
      label.append(icon, name);

      const badges = document.createElement('div');
      badges.className = 'layer-badges';
      if (node.hasJoint) {
        const badge = document.createElement('button');
        badge.type = 'button';
        badge.className = `tiny-badge joint ${node.jointVisible === false ? 'joint-hidden' : ''}`.trim();
        badge.textContent = node.jointVisible === false ? 'J×' : 'J';
        badge.title = node.jointVisible === false ? '이 관절점 표시' : '이 관절점 숨기기';
        badge.setAttribute('aria-label', badge.title);
        badge.addEventListener('click', event => {
          event.stopPropagation();
          node.jointVisible = node.jointVisible === false;
          if (node.jointVisible) {
            state.showJoints = true;
            refs.showJointsToggle.checked = true;
          }
          renderLayerTree();
          if (node.id === state.selectedId) renderInspector();
          requestRender();
        });
        badges.append(badge);
      }
      if (node.motion?.enabled && node.motion.type !== 'none') {
        const badge = document.createElement('span');
        badge.className = 'tiny-badge motion';
        badge.textContent = 'M';
        badge.title = '움직임 사용';
        badges.append(badge);
      }
      if (node.type === 'marker' && node.jointTargetId) {
        const badge = document.createElement('span');
        badge.className = 'tiny-badge joint';
        badge.textContent = '→';
        badges.append(badge);
      }

      row.append(expander, visibility, label, badges);
      row.addEventListener('click', () => {
        if (node.type === 'marker' && node.jointTargetId && state.nodeMap.has(node.jointTargetId)) {
          selectNode(node.jointTargetId);
        } else {
          selectNode(node.id);
        }
      });
      item.append(row);
      if (node.type === 'group' && !node.collapsed && node.children.length) item.append(createBranch(node));
      list.append(item);
    }
    return list;
  };

  refs.layerTree.append(createBranch(state.project.root));
  updateJointVisibilityControls();
}

function selectNode(id) {
  if (!state.nodeMap.has(id)) return;
  state.selectedId = id;
  cancelJointPlacement(false);
  renderLayerTree();
  renderInspector();
  requestRender();
}

function nodeIsDescendant(nodeId, possibleAncestorId) {
  let current = state.nodeMap.get(nodeId);
  const visited = new Set();
  while (current?.parentId) {
    if (visited.has(current.id)) return false;
    visited.add(current.id);
    if (current.parentId === possibleAncestorId) return true;
    current = state.nodeMap.get(current.parentId);
  }
  return false;
}

function wouldCreateMotionCycle(node, parentId) {
  if (!parentId) return false;
  if (parentId === node.id) return true;
  let current = state.nodeMap.get(parentId);
  const visited = new Set();
  while (current) {
    if (current.id === node.id) return true;
    if (visited.has(current.id)) return true;
    visited.add(current.id);
    const nextId = current.motionParentId || current.parentId;
    current = nextId ? state.nodeMap.get(nextId) : null;
  }
  return false;
}

function populateMotionParentSelect(node) {
  refs.motionParentSelect.innerHTML = '';
  const base = document.createElement('option');
  base.value = '';
  base.textContent = '폴더 구조만 사용';
  refs.motionParentSelect.append(base);

  const candidates = [...state.nodeMap.values()]
    .filter(candidate => candidate.id !== 'root' && candidate.id !== node.id && candidate.type !== 'marker')
    .filter(candidate => !nodeIsDescendant(candidate.id, node.id))
    .sort((a, b) => (a.path || a.name).localeCompare(b.path || b.name, 'ko', { numeric: true }));

  for (const candidate of candidates) {
    const option = document.createElement('option');
    option.value = candidate.id;
    option.textContent = `${candidate.type === 'group' ? '▰' : '◇'} ${candidate.path || candidate.name}`;
    option.disabled = wouldCreateMotionCycle(node, candidate.id);
    refs.motionParentSelect.append(option);
  }
  refs.motionParentSelect.value = node.motionParentId || '';
}

function markerSourceName(node) {
  if (!node.jointSourceId) return null;
  return state.nodeMap.get(node.jointSourceId)?.name || null;
}

function motionAmplitudeConfig(type) {
  if (type === 'breath') return { label: '강도', min: 0, max: 12, step: 0.1, unit: '%' };
  if (type === 'bob' || type === 'float') return { label: '거리', min: 0, max: 80, step: 0.5, unit: 'px' };
  return { label: '각도', min: 0, max: 30, step: 0.1, unit: '°' };
}

function updateMotionAmplitudeUi(node) {
  const config = motionAmplitudeConfig(node.motion.type);
  refs.amplitudeLabel.textContent = config.label;
  refs.motionAmplitudeInput.min = String(config.min);
  refs.motionAmplitudeInput.max = String(config.max);
  refs.motionAmplitudeInput.step = String(config.step);
  node.motion.amplitude = clamp(Number(node.motion.amplitude) || 0, config.min, config.max);
  refs.motionAmplitudeInput.value = String(node.motion.amplitude);
  refs.motionAmplitudeOutput.textContent = `${node.motion.amplitude.toFixed(1)}${config.unit}`;
}

function renderInspector() {
  const node = state.selectedId ? state.nodeMap.get(state.selectedId) : null;
  refs.noSelectionInspector.hidden = Boolean(node);
  refs.selectionInspector.hidden = !node;
  if (!node) {
    updateProjectControls();
    return;
  }

  refs.selectedIcon.textContent = nodeIcon(node);
  refs.selectedType.textContent = node.type.toUpperCase();
  refs.selectedNameInput.value = node.name;
  refs.selectedPath.textContent = node.path || node.name;
  refs.selectedVisibleInput.checked = node.visible !== false;
  refs.selectedOpacityInput.value = String(Math.round(node.opacity * 100));
  refs.selectedOpacityOutput.textContent = `${Math.round(node.opacity * 100)}%`;
  refs.positionFields.hidden = node.type === 'group';
  refs.selectedXInput.value = String(Number(node.x.toFixed?.(2) ?? node.x));
  refs.selectedYInput.value = String(Number(node.y.toFixed?.(2) ?? node.y));
  populateMotionParentSelect(node);

  refs.selectedJointVisibleInput.checked = node.jointVisible !== false;
  refs.selectedJointVisibleInput.disabled = !node.hasJoint;
  refs.pivotXInput.value = String(Number(node.pivotX.toFixed(2)));
  refs.pivotYInput.value = String(Number(node.pivotY.toFixed(2)));
  const sourceName = markerSourceName(node);
  refs.jointStatusBadge.textContent = node.hasJoint ? (sourceName ? '자동 감지' : '직접 지정') : '없음';
  refs.jointStatusBadge.classList.toggle('active', node.hasJoint);
  refs.jointHelperText.textContent = node.hasJoint
    ? sourceName
      ? `‘${sourceName}’의 점을 기준으로 자동 연결되었습니다.`
      : '캔버스에서 직접 지정한 회전축입니다.'
    : '관절이 없으면 기본적으로 움직이지 않습니다.';

  refs.motionEnabledInput.checked = Boolean(node.motion.enabled);
  refs.motionTypeSelect.value = node.motion.type;
  refs.motionPeriodInput.value = String(node.motion.period);
  refs.motionPeriodOutput.textContent = `${node.motion.period.toFixed(1)}s`;
  refs.motionPhaseInput.value = String(node.motion.phase);
  refs.motionPhaseOutput.textContent = node.motion.phase.toFixed(2);
  refs.motionEasingSelect.value = node.motion.easing;
  updateMotionAmplitudeUi(node);

  refs.clearJointButton.disabled = !node.hasJoint;
  refs.pasteSettingsButton.disabled = !state.copiedSettings;
  refs.copyMotionButton.disabled = node.type === 'marker';
  refs.pasteMotionButton.disabled = !state.copiedMotion || node.type === 'marker';
  const parent = state.nodeMap.get(node.parentId);
  const index = parent?.children?.findIndex(child => child.id === node.id) ?? -1;
  refs.moveLayerUpButton.disabled = !parent || index <= 0;
  refs.moveLayerDownButton.disabled = !parent || index < 0 || index >= parent.children.length - 1;
  updateProjectControls();
}

function selectedNode() {
  return state.selectedId ? state.nodeMap.get(state.selectedId) : null;
}

function recomputeGroupBoundsClient(node = state.project?.root) {
  if (!node) return null;
  const bounds = [];
  for (const child of node.children || []) {
    if (child.type === 'group') {
      const childBounds = recomputeGroupBoundsClient(child);
      if (childBounds) bounds.push(childBounds);
    } else if (child.type === 'layer') {
      bounds.push([child.x, child.y, child.x + child.width, child.y + child.height]);
    }
  }
  if (!bounds.length) return null;
  const left = Math.min(...bounds.map(item => item[0]));
  const top = Math.min(...bounds.map(item => item[1]));
  const right = Math.max(...bounds.map(item => item[2]));
  const bottom = Math.max(...bounds.map(item => item[3]));
  if (node.type === 'group') {
    node.x = left;
    node.y = top;
    node.width = right - left;
    node.height = bottom - top;
    if (!node.hasJoint) {
      node.pivotX = node.width / 2;
      node.pivotY = node.height / 2;
    }
  }
  return [left, top, right, bottom];
}

function moveSelected(delta) {
  const node = selectedNode();
  if (!node || !node.parentId) return;
  const parent = state.nodeMap.get(node.parentId);
  const index = parent.children.findIndex(child => child.id === node.id);
  const next = index + delta;
  if (index < 0 || next < 0 || next >= parent.children.length) return;
  [parent.children[index], parent.children[next]] = [parent.children[next], parent.children[index]];
  recomputeDrawOrder();
  renderLayerTree();
  renderInspector();
  requestRender();
}

function beginJointPlacement() {
  const node = selectedNode();
  if (!node || node.type === 'marker') return;
  state.jointPlacementMode = true;
  state.playing = false;
  refs.playPauseButton.textContent = '▶';
  refs.jointPlacementHint.hidden = false;
  refs.stageCanvas.classList.add('placing-joint');
  refs.stageMessage.textContent = `‘${node.name}’의 관절 위치를 캔버스에서 클릭하세요.`;
  requestRender();
}

function cancelJointPlacement(showMessage = true) {
  if (!state.jointPlacementMode) return;
  state.jointPlacementMode = false;
  refs.jointPlacementHint.hidden = true;
  refs.stageCanvas.classList.remove('placing-joint');
  if (showMessage) refs.stageMessage.textContent = '관절점 지정을 취소했습니다.';
  requestRender();
}

function applyJointAtCanvasPoint(event) {
  if (!state.jointPlacementMode) return;
  const node = selectedNode();
  if (!node) return;
  const rect = refs.stageCanvas.getBoundingClientRect();
  const x = (event.clientX - rect.left) * (refs.stageCanvas.width / rect.width);
  const y = (event.clientY - rect.top) * (refs.stageCanvas.height / rect.height);
  node.pivotX = x - node.x;
  node.pivotY = y - node.y;
  node.hasJoint = true;
  node.jointVisible = true;
  state.showJoints = true;
  refs.showJointsToggle.checked = true;
  node.jointSourceId = null;
  if (node.motion.type === 'none') node.motion.type = 'hinge';
  node.motion.enabled = true;
  cancelJointPlacement(false);
  refs.stageMessage.textContent = `‘${node.name}’ 관절을 (${node.pivotX.toFixed(1)}, ${node.pivotY.toFixed(1)})에 지정했습니다.`;
  renderLayerTree();
  renderInspector();
  requestRender();
}

function applyProjectStyleToControls() {
  if (!state.project) return;
  const style = state.project.paperStyle;
  refs.shadowEnabledInput.checked = Boolean(style.shadowEnabled);
  refs.shadowOpacityInput.value = String(Math.round(style.shadowOpacity * 100));
  refs.shadowOpacityOutput.textContent = `${Math.round(style.shadowOpacity * 100)}%`;
  refs.shadowBlurInput.value = String(style.shadowBlur);
  refs.shadowBlurOutput.textContent = Number(style.shadowBlur).toFixed(1);
  refs.shadowXInput.value = String(style.shadowOffsetX);
  refs.shadowYInput.value = String(style.shadowOffsetY);
  refs.depthGainInput.value = String(style.depthGain);
  refs.depthGainOutput.textContent = Number(style.depthGain).toFixed(2);
  refs.grainInput.value = String(style.grain * 100);
  refs.grainOutput.textContent = `${(style.grain * 100).toFixed(1)}%`;
  refs.backgroundColorInput.value = style.backgroundColor;
  refs.backgroundColorText.value = style.backgroundColor;
  refs.transparentPreviewInput.checked = Boolean(style.transparent);
  refs.exportTransparentInput.checked = Boolean(style.transparent);
}

function validHexColor(value) {
  return /^#[0-9a-f]{6}$/i.test(value);
}

function updateFormatCards() {
  const supportFor = value => {
    if (!state.capabilities) return true;
    if (value === 'webp') return Boolean(state.capabilities.animatedWebP);
    if (value === 'webp-still') return Boolean(state.capabilities.webP);
    if (value === 'apng') return Boolean(state.capabilities.apng);
    return true;
  };

  let checkedUnsupported = false;
  $$('.format-card').forEach(card => {
    const radio = $('input[type="radio"]', card);
    const supported = supportFor(radio.value);
    radio.disabled = !supported;
    if (radio.checked && !supported) checkedUnsupported = true;
    card.classList.toggle('unavailable', !supported);
    card.classList.toggle('selected', radio.checked && supported);
    if (!supported) {
      card.style.opacity = '0.48';
      card.title = radio.value.startsWith('webp')
        ? '이 브라우저에서 WebP 프레임 인코딩을 사용할 수 없습니다.'
        : '이 브라우저에서 APNG 압축을 사용할 수 없습니다.';
    } else {
      card.style.opacity = '';
      card.title = '';
    }
  });

  if (checkedUnsupported) {
    const fallback = $$('input[name="exportFormat"]').find(radio => !radio.disabled && radio.value === 'gif')
      || $$('input[name="exportFormat"]').find(radio => !radio.disabled);
    if (fallback) fallback.checked = true;
    $$('.format-card').forEach(card => {
      const radio = $('input[type="radio"]', card);
      card.classList.toggle('selected', radio.checked && !radio.disabled);
    });
  }
  updateExportEstimate();
}

function selectedExportFormat() {
  return $('input[name="exportFormat"]:checked')?.value || 'webp';
}

function updateExportEstimate() {
  const fps = clamp(Number(refs.exportFpsInput.value) || 20, 1, 60);
  const duration = clamp(Number(refs.exportDurationInput.value) || 2.4, 0.2, 12);
  const scale = clamp(Number(refs.exportScaleSelect.value) || 1, 0.25, 2);
  const format = selectedExportFormat();
  const animated = ['webp', 'apng', 'gif'].includes(format);
  const frameCount = animated ? Math.max(2, Math.round(fps * duration)) : 1;
  refs.exportFrameCount.textContent = `${frameCount}장`;
  if (state.project) {
    refs.exportPixelSize.textContent = `${Math.round(state.project.width * scale)} × ${Math.round(state.project.height * scale)}`;
  } else {
    refs.exportPixelSize.textContent = '— × —';
  }
  refs.exportQualityInput.disabled = !format.startsWith('webp');
}

function canvasToBlob(canvas, type = 'image/png', quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error(`${type} 이미지를 만들지 못했습니다.`));
    }, type, quality);
  });
}

function nextPaint() {
  return new Promise(resolve => requestAnimationFrame(() => resolve()));
}

const STATIC_LIMITS = Object.freeze({
  zipBytes: 300 * 1024 * 1024,
  zipExpandedBytes: 600 * 1024 * 1024,
  zipFiles: 600,
  projectBytes: 400 * 1024 * 1024,
  layers: 500,
  dimension: 12000,
  totalPixels: 320_000_000,
  maxExportFrames: 240,
  maxExportPixels: 150_000_000,
});

const IMPORT_IMAGE_PATTERN = /\.(png|jpe?g|webp|gif|bmp)$/i;

function byteView(value) {
  if (value instanceof Uint8Array) return value;
  if (value instanceof ArrayBuffer) return new Uint8Array(value);
  if (ArrayBuffer.isView(value)) return new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
  return new Uint8Array(value);
}

function concatBytes(parts) {
  const normalized = parts.map(byteView);
  const total = normalized.reduce((sum, part) => sum + part.byteLength, 0);
  const output = new Uint8Array(total);
  let offset = 0;
  for (const part of normalized) {
    output.set(part, offset);
    offset += part.byteLength;
  }
  return output;
}

function asciiBytes(value) {
  const output = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index += 1) output[index] = value.charCodeAt(index) & 0xff;
  return output;
}

function u16le(value) {
  return new Uint8Array([value & 0xff, (value >>> 8) & 0xff]);
}

function u32le(value) {
  return new Uint8Array([
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff,
  ]);
}

function writeU24LE(target, offset, value) {
  target[offset] = value & 0xff;
  target[offset + 1] = (value >>> 8) & 0xff;
  target[offset + 2] = (value >>> 16) & 0xff;
}

function writeU16BE(target, offset, value) {
  target[offset] = (value >>> 8) & 0xff;
  target[offset + 1] = value & 0xff;
}

function writeU32BE(target, offset, value) {
  target[offset] = (value >>> 24) & 0xff;
  target[offset + 1] = (value >>> 16) & 0xff;
  target[offset + 2] = (value >>> 8) & 0xff;
  target[offset + 3] = value & 0xff;
}

let crcTable = null;
function getCrcTable() {
  if (crcTable) return crcTable;
  crcTable = new Uint32Array(256);
  for (let value = 0; value < 256; value += 1) {
    let current = value;
    for (let bit = 0; bit < 8; bit += 1) {
      current = (current & 1) ? (0xedb88320 ^ (current >>> 1)) : (current >>> 1);
    }
    crcTable[value] = current >>> 0;
  }
  return crcTable;
}

function crc32(bytes) {
  const table = getCrcTable();
  let crc = 0xffffffff;
  for (const value of byteView(bytes)) crc = table[(crc ^ value) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function mimeForPath(path) {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'application/octet-stream';
}

function normalizeRelativePath(rawPath) {
  const clean = String(rawPath || '').replaceAll('\\', '/').replace(/^\/+/, '').replaceAll('\0', '');
  const parts = clean.split('/').filter(part => part && part !== '.');
  if (!parts.length || parts.some(part => part === '..')) throw new Error(`안전하지 않은 경로입니다: ${rawPath}`);
  return parts.join('/');
}

function decodeZipName(nameBytes, flags, extraBytes) {
  const utf8 = new TextDecoder('utf-8', { fatal: false });
  const extra = byteView(extraBytes);
  for (let offset = 0; offset + 4 <= extra.length;) {
    const view = new DataView(extra.buffer, extra.byteOffset + offset, extra.length - offset);
    const id = view.getUint16(0, true);
    const size = view.getUint16(2, true);
    if (offset + 4 + size > extra.length) break;
    if (id === 0x7075 && size >= 5 && extra[offset + 4] === 1) {
      return utf8.decode(extra.subarray(offset + 9, offset + 4 + size));
    }
    offset += 4 + size;
  }

  const decodedUtf8 = utf8.decode(nameBytes);
  if ((flags & 0x0800) || !decodedUtf8.includes('\ufffd')) return decodedUtf8;
  try {
    return new TextDecoder('euc-kr', { fatal: false }).decode(nameBytes);
  } catch {
    return decodedUtf8;
  }
}

async function decompressDeflateRaw(data) {
  if (!('DecompressionStream' in window)) {
    throw new Error('이 브라우저는 ZIP 압축 해제를 지원하지 않습니다. 압축 스트림 API를 지원하는 최신 데스크톱 브라우저를 사용하세요.');
  }
  let stream;
  try {
    stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  } catch (error) {
    throw new Error(`ZIP 압축 스트림을 열지 못했습니다: ${error.message}`);
  }
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

async function readZipImageRecords(file) {
  if (file.size > STATIC_LIMITS.zipBytes) throw new Error('ZIP 파일은 300MB 이하여야 합니다.');
  const bytes = new Uint8Array(await file.arrayBuffer());
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const minimumEocd = 22;
  let eocdOffset = -1;
  const searchStart = Math.max(0, bytes.length - minimumEocd - 0xffff);
  for (let offset = bytes.length - minimumEocd; offset >= searchStart; offset -= 1) {
    if (view.getUint32(offset, true) === 0x06054b50) {
      eocdOffset = offset;
      break;
    }
  }
  if (eocdOffset < 0) throw new Error('올바른 ZIP 중앙 디렉터리를 찾지 못했습니다.');

  const diskNumber = view.getUint16(eocdOffset + 4, true);
  const directoryDisk = view.getUint16(eocdOffset + 6, true);
  const entriesOnDisk = view.getUint16(eocdOffset + 8, true);
  const totalEntries = view.getUint16(eocdOffset + 10, true);
  const directorySize = view.getUint32(eocdOffset + 12, true);
  const directoryOffset = view.getUint32(eocdOffset + 16, true);
  if (diskNumber || directoryDisk || entriesOnDisk !== totalEntries) throw new Error('분할 ZIP은 지원하지 않습니다.');
  if (totalEntries === 0xffff || directorySize === 0xffffffff || directoryOffset === 0xffffffff) {
    throw new Error('ZIP64 형식은 지원하지 않습니다. 일반 ZIP으로 다시 압축해 주세요.');
  }
  if (totalEntries > STATIC_LIMITS.zipFiles) throw new Error(`ZIP 안의 파일은 최대 ${STATIC_LIMITS.zipFiles}개까지 지원합니다.`);
  if (directoryOffset + directorySize > bytes.length) throw new Error('ZIP 중앙 디렉터리 범위가 손상되었습니다.');

  const entries = [];
  const warnings = [];
  let expandedBytes = 0;
  let offset = directoryOffset;
  for (let index = 0; index < totalEntries; index += 1) {
    if (offset + 46 > bytes.length || view.getUint32(offset, true) !== 0x02014b50) {
      throw new Error('ZIP 파일 목록이 손상되었습니다.');
    }
    const flags = view.getUint16(offset + 8, true);
    const method = view.getUint16(offset + 10, true);
    const expectedCrc = view.getUint32(offset + 16, true);
    const compressedSize = view.getUint32(offset + 20, true);
    const uncompressedSize = view.getUint32(offset + 24, true);
    const nameLength = view.getUint16(offset + 28, true);
    const extraLength = view.getUint16(offset + 30, true);
    const commentLength = view.getUint16(offset + 32, true);
    const localOffset = view.getUint32(offset + 42, true);
    const recordEnd = offset + 46 + nameLength + extraLength + commentLength;
    if (recordEnd > bytes.length) throw new Error('ZIP 파일 이름 영역이 손상되었습니다.');

    const nameBytes = bytes.subarray(offset + 46, offset + 46 + nameLength);
    const extraBytes = bytes.subarray(offset + 46 + nameLength, offset + 46 + nameLength + extraLength);
    let path = decodeZipName(nameBytes, flags, extraBytes).replaceAll('\\', '/');
    offset = recordEnd;

    if (!path || path.endsWith('/') || path.startsWith('__MACOSX/') || path.split('/').some(part => part === '.DS_Store')) continue;
    try {
      path = normalizeRelativePath(path);
    } catch {
      warnings.push(`안전하지 않은 경로를 건너뛰었습니다: ${path}`);
      continue;
    }
    if (!IMPORT_IMAGE_PATTERN.test(path)) continue;
    if (flags & 0x0001) {
      warnings.push(`암호화된 파일을 건너뛰었습니다: ${path}`);
      continue;
    }
    if (![0, 8].includes(method)) {
      warnings.push(`지원하지 않는 ZIP 압축 방식이라 건너뛰었습니다: ${path}`);
      continue;
    }
    if (compressedSize === 0xffffffff || uncompressedSize === 0xffffffff || localOffset === 0xffffffff) {
      throw new Error('ZIP64 항목은 지원하지 않습니다.');
    }
    expandedBytes += uncompressedSize;
    if (expandedBytes > STATIC_LIMITS.zipExpandedBytes) throw new Error('ZIP 압축 해제 크기가 600MB 제한을 넘습니다.');
    entries.push({ path, flags, method, expectedCrc, compressedSize, uncompressedSize, localOffset });
  }

  const records = [];
  let actualExpandedBytes = 0;
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index];
    refs.busyDetail.textContent = `ZIP 이미지 압축 해제 ${index + 1} / ${entries.length}`;
    const local = entry.localOffset;
    if (local + 30 > bytes.length || view.getUint32(local, true) !== 0x04034b50) throw new Error(`ZIP 항목이 손상되었습니다: ${entry.path}`);
    const localNameLength = view.getUint16(local + 26, true);
    const localExtraLength = view.getUint16(local + 28, true);
    const dataStart = local + 30 + localNameLength + localExtraLength;
    const dataEnd = dataStart + entry.compressedSize;
    if (dataEnd > bytes.length) throw new Error(`ZIP 데이터 범위가 손상되었습니다: ${entry.path}`);
    const compressed = bytes.subarray(dataStart, dataEnd);
    const decoded = entry.method === 0 ? compressed.slice() : await decompressDeflateRaw(compressed);
    actualExpandedBytes += decoded.length;
    if (actualExpandedBytes > STATIC_LIMITS.zipExpandedBytes) throw new Error('실제 ZIP 압축 해제 크기가 600MB 제한을 넘습니다.');
    if (entry.uncompressedSize && decoded.length !== entry.uncompressedSize) throw new Error(`압축 해제 크기가 맞지 않습니다: ${entry.path}`);
    if (crc32(decoded) !== entry.expectedCrc) throw new Error(`CRC 검증에 실패했습니다: ${entry.path}`);
    records.push({ path: entry.path, blob: new Blob([decoded], { type: mimeForPath(entry.path) }) });
    if (index % 4 === 0) await nextPaint();
  }
  if (!records.length) throw new Error('ZIP 안에서 PNG, JPEG, WebP, GIF 또는 BMP 이미지를 찾지 못했습니다.');
  return { records, warnings };
}

function imageStem(filename) {
  const base = String(filename).split('/').pop() || filename;
  const dot = base.lastIndexOf('.');
  return dot > 0 ? base.slice(0, dot) : base;
}

function extractPositionFromName(filename) {
  const stem = imageStem(filename);
  const match = stem.match(/^(.*)@(-?\d+),(-?\d+)$/);
  if (!match) return { displayName: stem, x: 0, y: 0 };
  return { displayName: match[1] || stem, x: Number(match[2]), y: Number(match[3]) };
}

function isJointMarkerName(name) {
  let stem = String(name || '').trim().replace(/^\d+[\s_.-]*/, '');
  const lower = stem.toLocaleLowerCase('ko');
  return stem.startsWith('*')
    || lower.startsWith('[joint]')
    || lower.startsWith('@joint')
    || lower.startsWith('__joint__')
    || stem.startsWith('[관절]')
    || stem.startsWith('@관절');
}

function naturalCompare(left, right) {
  return String(left).localeCompare(String(right), 'ko', { numeric: true, sensitivity: 'base' });
}

function makeNodeId(prefix) {
  const random = crypto.randomUUID ? crypto.randomUUID().replaceAll('-', '').slice(0, 12) : Math.random().toString(16).slice(2, 14);
  return `${prefix}_${random}`;
}

function motionDefaults(hasJoint = false) {
  return {
    type: hasJoint ? 'hinge' : 'none',
    enabled: hasJoint,
    amplitude: hasJoint ? 4 : 2,
    period: 2.4,
    phase: 0,
    easing: 'sineInOut',
  };
}

function createImportedGroup(name, path, parentId, depth) {
  return {
    id: makeNodeId('group'), type: 'group', name, path, parentId, children: [], visible: true, opacity: 1,
    x: 0, y: 0, width: 0, height: 0, pivotX: 0, pivotY: 0, hasJoint: false, jointVisible: true, jointSourceId: null,
    motionParentId: null, motion: motionDefaults(false), depth,
  };
}

function createImportedLayer(record, parentId, depth, shiftX, shiftY) {
  const x = record.x + shiftX;
  const y = record.y + shiftY;
  const marker = record.marker;
  const node = {
    id: makeNodeId(marker ? 'marker' : 'layer'),
    type: marker ? 'marker' : 'layer',
    name: record.displayName,
    path: record.path,
    parentId,
    children: [],
    assetUrl: record.assetUrl,
    assetName: record.assetName || record.path.split('/').pop(),
    assetKey: record.assetKey || record.path,
    assetMime: record.assetMime || mimeForPath(record.path),
    assetOriginalWidth: record.width,
    assetOriginalHeight: record.height,
    visible: !marker,
    opacity: 1,
    blendMode: 'normal',
    x,
    y,
    width: record.width,
    height: record.height,
    pivotX: record.width / 2,
    pivotY: record.height / 2,
    hasJoint: false,
    jointVisible: true,
    jointSourceId: null,
    jointTargetId: null,
    motionParentId: null,
    motion: motionDefaults(false),
    depth,
    marker,
  };
  if (record.markerPoint) {
    node.markerPointX = record.markerPoint.x;
    node.markerPointY = record.markerPoint.y;
  }
  return node;
}

function loadBrowserImage(url, name = '이미지') {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error(`브라우저가 이미지를 읽지 못했습니다: ${name}`));
    image.src = url;
  });
}

function alphaWeightedCentroid(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth || image.width;
  canvas.height = image.naturalHeight || image.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0);
  const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
  let total = 0;
  let weightedX = 0;
  let weightedY = 0;
  let minX = canvas.width;
  let minY = canvas.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < canvas.height; y += 1) {
    for (let x = 0; x < canvas.width; x += 1) {
      const alpha = pixels[(y * canvas.width + x) * 4 + 3];
      if (alpha <= 4) continue;
      total += alpha;
      weightedX += x * alpha;
      weightedY += y * alpha;
      if (x < minX) minX = x;
      if (y < minY) minY = y;
      if (x > maxX) maxX = x;
      if (y > maxY) maxY = y;
    }
  }
  if (total > 0) return { x: weightedX / total, y: weightedY / total };
  if (maxX >= 0) return { x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  return { x: canvas.width / 2, y: canvas.height / 2 };
}

function computeImportedGroupBounds(node) {
  const bounds = [];
  for (const child of node.children || []) {
    if (child.type === 'group') {
      const childBounds = computeImportedGroupBounds(child);
      if (childBounds) bounds.push(childBounds);
    } else if (child.type === 'layer') {
      bounds.push([child.x, child.y, child.x + child.width, child.y + child.height]);
    }
  }
  if (!bounds.length) {
    node.x = 0; node.y = 0; node.width = 0; node.height = 0; node.pivotX = 0; node.pivotY = 0;
    return null;
  }
  const left = Math.min(...bounds.map(item => item[0]));
  const top = Math.min(...bounds.map(item => item[1]));
  const right = Math.max(...bounds.map(item => item[2]));
  const bottom = Math.max(...bounds.map(item => item[3]));
  node.x = Math.floor(left);
  node.y = Math.floor(top);
  node.width = Math.ceil(right - left);
  node.height = Math.ceil(bottom - top);
  node.pivotX = (right - left) / 2;
  node.pivotY = (bottom - top) / 2;
  return [left, top, right, bottom];
}

function bindImportedJointMarkers(group, warnings) {
  const children = group.children || [];
  for (let index = 0; index < children.length; index += 1) {
    const child = children[index];
    if (child.type === 'group') bindImportedJointMarkers(child, warnings);
    if (child.type !== 'marker') continue;
    const target = children.slice(index + 1).find(candidate => ['layer', 'group'].includes(candidate.type));
    if (!target) {
      warnings.push(`관절 레이어 ‘${child.name}’ 아래에서 적용할 그림을 찾지 못했습니다.`);
      continue;
    }
    const globalX = child.x + Number(child.markerPointX ?? child.width / 2);
    const globalY = child.y + Number(child.markerPointY ?? child.height / 2);
    target.pivotX = globalX - Number(target.x || 0);
    target.pivotY = globalY - Number(target.y || 0);
    target.hasJoint = true;
    target.jointVisible = true;
    target.jointSourceId = child.id;
    target.motion = motionDefaults(true);
    child.jointTargetId = target.id;
  }
}

function stripCommonTopFolder(records) {
  const split = records.map(record => normalizeRelativePath(record.path).split('/'));
  if (!split.length || split.some(parts => parts.length < 2)) return { records, commonRoot: null };
  const first = split[0][0];
  if (!split.every(parts => parts[0] === first)) return { records, commonRoot: null };
  return {
    commonRoot: first,
    records: records.map((record, index) => ({ ...record, path: split[index].slice(1).join('/') })),
  };
}

async function buildImageProject(inputRecords, requestedName, sourceType, initialWarnings = []) {
  const warnings = [...initialWarnings];
  let records = inputRecords
    .filter(record => record?.blob && IMPORT_IMAGE_PATTERN.test(record.path || ''))
    .map(record => ({ ...record, path: normalizeRelativePath(record.path) }));
  if (!records.length) throw new Error('지원되는 이미지 파일을 찾지 못했습니다.');
  if (records.length > STATIC_LIMITS.layers) throw new Error(`레이어는 최대 ${STATIC_LIMITS.layers}개까지 지원합니다.`);

  const stripped = stripCommonTopFolder(records);
  records = stripped.records.sort((a, b) => naturalCompare(a.path, b.path));
  const projectName = stripped.commonRoot || requestedName || 'image-layers';
  const objectUrls = [];
  const loaded = [];
  let totalPixels = 0;
  try {
    for (let index = 0; index < records.length; index += 1) {
      const record = records[index];
      refs.busyDetail.textContent = `이미지 분석 ${index + 1} / ${records.length}`;
      const assetUrl = URL.createObjectURL(record.blob);
      objectUrls.push(assetUrl);
      const image = await loadBrowserImage(assetUrl, record.path);
      const width = image.naturalWidth || image.width;
      const height = image.naturalHeight || image.height;
      if (!width || !height) throw new Error(`이미지 크기를 확인할 수 없습니다: ${record.path}`);
      if (width > STATIC_LIMITS.dimension || height > STATIC_LIMITS.dimension) {
        throw new Error(`이미지 한 변은 ${STATIC_LIMITS.dimension.toLocaleString()}px 이하여야 합니다: ${record.path}`);
      }
      totalPixels += width * height;
      if (totalPixels > STATIC_LIMITS.totalPixels) throw new Error('레이어 전체 픽셀 수가 브라우저 안전 제한을 넘었습니다.');
      const position = extractPositionFromName(record.path.split('/').pop());
      const marker = isJointMarkerName(position.displayName);
      loaded.push({
        path: record.path,
        parts: record.path.split('/'),
        displayName: position.displayName,
        x: position.x,
        y: position.y,
        width,
        height,
        assetUrl,
        assetName: record.path.split('/').pop(),
        assetKey: record.path,
        assetMime: record.blob.type || mimeForPath(record.path),
        marker,
        markerPoint: marker ? alphaWeightedCentroid(image) : null,
      });
      if (index % 3 === 0) await nextPaint();
    }

    const minX = Math.min(0, ...loaded.map(record => record.x));
    const minY = Math.min(0, ...loaded.map(record => record.y));
    const shiftX = -minX;
    const shiftY = -minY;
    let canvasWidth = 1;
    let canvasHeight = 1;
    const root = createImportedGroup(projectName, '', null, 0);
    root.id = 'root';
    const groups = new Map([['', root]]);

    for (const record of loaded) {
      const folders = record.parts.slice(0, -1);
      let parent = root;
      for (let depth = 1; depth <= folders.length; depth += 1) {
        const path = folders.slice(0, depth).join('/');
        if (!groups.has(path)) {
          const group = createImportedGroup(folders[depth - 1], path, parent.id, depth);
          parent.children.push(group);
          groups.set(path, group);
        }
        parent = groups.get(path);
      }
      const node = createImportedLayer(record, parent.id, folders.length + 1, shiftX, shiftY);
      parent.children.push(node);
      canvasWidth = Math.max(canvasWidth, node.x + node.width);
      canvasHeight = Math.max(canvasHeight, node.y + node.height);
    }

    const sortGroup = group => {
      group.children.sort((a, b) => naturalCompare(a.path || a.name, b.path || b.name));
      group.children.filter(child => child.type === 'group').forEach(sortGroup);
    };
    sortGroup(root);
    computeImportedGroupBounds(root);
    bindImportedJointMarkers(root, warnings);

    return {
      sessionId: `browser-${Date.now()}`,
      name: imageStem(projectName),
      sourceType,
      width: Math.max(1, Math.ceil(canvasWidth)),
      height: Math.max(1, Math.ceil(canvasHeight)),
      root,
      warnings,
      paperStyle: { ...DEFAULT_PAPER_STYLE },
      _objectUrls: objectUrls,
    };
  } catch (error) {
    objectUrls.forEach(url => URL.revokeObjectURL(url));
    throw error;
  }
}

function makePngChunk(type, payload) {
  const typeBytes = asciiBytes(type);
  const data = byteView(payload);
  const output = new Uint8Array(12 + data.length);
  writeU32BE(output, 0, data.length);
  output.set(typeBytes, 4);
  output.set(data, 8);
  writeU32BE(output, 8 + data.length, crc32(concatBytes([typeBytes, data])));
  return output;
}

async function compressZlib(data) {
  if (!('CompressionStream' in window)) throw new Error('이 브라우저는 APNG 압축을 지원하지 않습니다.');
  const stream = new Blob([data]).stream().pipeThrough(new CompressionStream('deflate'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

class ApngEncoder {
  constructor(width, height, frameCount) {
    this.width = width;
    this.height = height;
    this.frameCount = frameCount;
    this.sequence = 0;
    const ihdr = new Uint8Array(13);
    writeU32BE(ihdr, 0, width);
    writeU32BE(ihdr, 4, height);
    ihdr[8] = 8;
    ihdr[9] = 6;
    const actl = new Uint8Array(8);
    writeU32BE(actl, 0, frameCount);
    writeU32BE(actl, 4, 0);
    this.parts = [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      makePngChunk('IHDR', ihdr),
      makePngChunk('acTL', actl),
    ];
  }

  async addFrame(rgba, delayMs, frameIndex) {
    const stride = this.width * 4;
    const raw = new Uint8Array((stride + 1) * this.height);
    for (let y = 0; y < this.height; y += 1) {
      const rawOffset = y * (stride + 1);
      raw[rawOffset] = 0;
      raw.set(rgba.subarray(y * stride, (y + 1) * stride), rawOffset + 1);
    }
    const compressed = await compressZlib(raw);
    const fctl = new Uint8Array(26);
    writeU32BE(fctl, 0, this.sequence++);
    writeU32BE(fctl, 4, this.width);
    writeU32BE(fctl, 8, this.height);
    writeU32BE(fctl, 12, 0);
    writeU32BE(fctl, 16, 0);
    writeU16BE(fctl, 20, clamp(Math.round(delayMs), 1, 65535));
    writeU16BE(fctl, 22, 1000);
    fctl[24] = 0;
    fctl[25] = 0;
    this.parts.push(makePngChunk('fcTL', fctl));
    if (frameIndex === 0) {
      this.parts.push(makePngChunk('IDAT', compressed));
    } else {
      const fdat = new Uint8Array(4 + compressed.length);
      writeU32BE(fdat, 0, this.sequence++);
      fdat.set(compressed, 4);
      this.parts.push(makePngChunk('fdAT', fdat));
    }
  }

  finish() {
    this.parts.push(makePngChunk('IEND', new Uint8Array()));
    return new Blob(this.parts, { type: 'image/png' });
  }
}

function buildGifQuantizer(rgba) {
  const binCount = 32 * 32 * 32;
  const counts = new Uint32Array(binCount);
  const sumsRed = new Float64Array(binCount);
  const sumsGreen = new Float64Array(binCount);
  const sumsBlue = new Float64Array(binCount);

  for (let offset = 0; offset < rgba.length; offset += 4) {
    if (rgba[offset + 3] < 128) continue;
    const bin = ((rgba[offset] >>> 3) << 10) | ((rgba[offset + 1] >>> 3) << 5) | (rgba[offset + 2] >>> 3);
    counts[bin] += 1;
    sumsRed[bin] += rgba[offset];
    sumsGreen[bin] += rgba[offset + 1];
    sumsBlue[bin] += rgba[offset + 2];
  }

  const frequentBins = [];
  for (let bin = 0; bin < binCount; bin += 1) {
    if (counts[bin]) frequentBins.push(bin);
  }
  frequentBins.sort((a, b) => counts[b] - counts[a]);

  const colors = [];
  for (const bin of frequentBins.slice(0, 39)) {
    const count = counts[bin];
    colors.push([
      Math.round(sumsRed[bin] / count),
      Math.round(sumsGreen[bin] / count),
      Math.round(sumsBlue[bin] / count),
    ]);
  }

  const cubeLevels = [0, 51, 102, 153, 204, 255];
  for (const red of cubeLevels) {
    for (const green of cubeLevels) {
      for (const blue of cubeLevels) colors.push([red, green, blue]);
    }
  }

  const missingColors = Math.max(0, 255 - colors.length);
  for (let value = 0; value < missingColors; value += 1) {
    const gray = Math.round((value * 255) / Math.max(1, missingColors - 1));
    colors.push([gray, gray, gray]);
  }
  colors.length = 255;

  const palette = new Uint8Array(256 * 3);
  colors.forEach((color, index) => {
    const paletteOffset = (index + 1) * 3;
    palette[paletteOffset] = color[0];
    palette[paletteOffset + 1] = color[1];
    palette[paletteOffset + 2] = color[2];
  });

  const lookup = new Uint16Array(binCount);
  const ready = new Uint8Array(binCount);
  const indexForBin = bin => {
    if (ready[bin]) return lookup[bin];
    const red = Math.round((((bin >>> 10) & 31) * 255) / 31);
    const green = Math.round((((bin >>> 5) & 31) * 255) / 31);
    const blue = Math.round(((bin & 31) * 255) / 31);
    let bestIndex = 1;
    let bestDistance = Infinity;
    for (let colorIndex = 0; colorIndex < colors.length; colorIndex += 1) {
      const color = colors[colorIndex];
      const dr = red - color[0];
      const dg = green - color[1];
      const db = blue - color[2];
      const distance = dr * dr * 3 + dg * dg * 4 + db * db * 2;
      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = colorIndex + 1;
        if (distance === 0) break;
      }
    }
    lookup[bin] = bestIndex;
    ready[bin] = 1;
    return bestIndex;
  };

  return { palette, indexForBin };
}

function quantizeGifFrame(rgba, quantizer) {
  const pixels = new Uint8Array(rgba.length / 4);
  for (let source = 0, target = 0; source < rgba.length; source += 4, target += 1) {
    if (rgba[source + 3] < 128) {
      pixels[target] = 0;
      continue;
    }
    const bin = ((rgba[source] >>> 3) << 10) | ((rgba[source + 1] >>> 3) << 5) | (rgba[source + 2] >>> 3);
    pixels[target] = quantizer.indexForBin(bin);
  }
  return pixels;
}

function gifLzwEncode(indices, minimumCodeSize = 8) {
  const clearCode = 1 << minimumCodeSize;
  const endCode = clearCode + 1;
  let nextCode = endCode + 1;
  let codeSize = minimumCodeSize + 1;
  const dictionary = new Map();
  const bytes = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const writeCode = code => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>>= 8;
      bitCount -= 8;
    }
  };

  const reset = () => {
    dictionary.clear();
    nextCode = endCode + 1;
    codeSize = minimumCodeSize + 1;
  };

  writeCode(clearCode);
  if (!indices.length) {
    writeCode(endCode);
  } else {
    let prefix = indices[0];
    for (let index = 1; index < indices.length; index += 1) {
      const symbol = indices[index];
      const key = (prefix << 8) | symbol;
      const found = dictionary.get(key);
      if (found !== undefined) {
        prefix = found;
        continue;
      }
      writeCode(prefix);
      if (nextCode < 4096) {
        dictionary.set(key, nextCode);
        nextCode += 1;
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize += 1;
      } else {
        writeCode(clearCode);
        reset();
      }
      prefix = symbol;
    }
    writeCode(prefix);
    writeCode(endCode);
  }
  if (bitCount > 0) bytes.push(bitBuffer & 0xff);

  const blocks = [];
  for (let offset = 0; offset < bytes.length; offset += 255) {
    const size = Math.min(255, bytes.length - offset);
    blocks.push(new Uint8Array([size]));
    blocks.push(new Uint8Array(bytes.slice(offset, offset + size)));
  }
  blocks.push(new Uint8Array([0]));
  return concatBytes(blocks);
}

class GifEncoder {
  constructor(width, height) {
    this.width = width;
    this.height = height;
    this.parts = null;
    this.quantizer = null;
  }

  initialize(rgba) {
    this.quantizer = buildGifQuantizer(rgba);
    this.parts = [
      asciiBytes('GIF89a'),
      u16le(this.width),
      u16le(this.height),
      new Uint8Array([0xf7, 0x00, 0x00]),
      this.quantizer.palette,
      new Uint8Array([0x21, 0xff, 0x0b]),
      asciiBytes('NETSCAPE2.0'),
      new Uint8Array([0x03, 0x01, 0x00, 0x00, 0x00]),
    ];
  }

  addFrame(rgba, delayMs) {
    if (!this.parts) this.initialize(rgba);
    const delay = clamp(Math.round(delayMs / 10), 1, 65535);
    const indices = quantizeGifFrame(rgba, this.quantizer);
    this.parts.push(
      new Uint8Array([0x21, 0xf9, 0x04, 0x09]),
      u16le(delay),
      new Uint8Array([0x00, 0x00]),
      new Uint8Array([0x2c]),
      u16le(0), u16le(0), u16le(this.width), u16le(this.height),
      new Uint8Array([0x00, 0x08]),
      gifLzwEncode(indices, 8),
    );
  }

  finish() {
    this.parts.push(new Uint8Array([0x3b]));
    return new Blob(this.parts, { type: 'image/gif' });
  }
}

function makeWebPChunk(type, payload) {
  const data = byteView(payload);
  const output = new Uint8Array(8 + data.length + (data.length & 1));
  output.set(asciiBytes(type), 0);
  output.set(u32le(data.length), 4);
  output.set(data, 8);
  return output;
}

function extractWebPFrameChunks(bytes) {
  const data = byteView(bytes);
  if (data.length < 12 || String.fromCharCode(...data.subarray(0, 4)) !== 'RIFF' || String.fromCharCode(...data.subarray(8, 12)) !== 'WEBP') {
    throw new Error('브라우저가 올바른 WebP 프레임을 만들지 못했습니다.');
  }
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const chunks = [];
  let hasBitstream = false;
  for (let offset = 12; offset + 8 <= data.length;) {
    const type = String.fromCharCode(...data.subarray(offset, offset + 4));
    const size = view.getUint32(offset + 4, true);
    const paddedEnd = offset + 8 + size + (size & 1);
    if (paddedEnd > data.length) throw new Error('WebP 프레임 청크가 손상되었습니다.');
    if (type === 'ALPH' || type === 'VP8 ' || type === 'VP8L') {
      chunks.push(data.slice(offset, paddedEnd));
      if (type === 'VP8 ' || type === 'VP8L') hasBitstream = true;
    }
    offset = paddedEnd;
  }
  if (!hasBitstream) throw new Error('WebP 비트스트림을 찾지 못했습니다.');
  return chunks;
}

function parseHexColor(value) {
  const match = String(value || '').match(/^#([0-9a-f]{6})$/i);
  if (!match) return { r: 244, g: 239, b: 230 };
  return {
    r: parseInt(match[1].slice(0, 2), 16),
    g: parseInt(match[1].slice(2, 4), 16),
    b: parseInt(match[1].slice(4, 6), 16),
  };
}

function buildAnimatedWebP(width, height, frameChunks, delayMs, transparent, backgroundColor) {
  const vp8x = new Uint8Array(10);
  vp8x[0] = 0x02 | (transparent ? 0x10 : 0x00);
  writeU24LE(vp8x, 4, width - 1);
  writeU24LE(vp8x, 7, height - 1);
  const background = parseHexColor(backgroundColor);
  const anim = new Uint8Array([background.b, background.g, background.r, transparent ? 0 : 255, 0, 0]);
  const chunks = [makeWebPChunk('VP8X', vp8x), makeWebPChunk('ANIM', anim)];

  for (const subchunks of frameChunks) {
    const frameHeader = new Uint8Array(16);
    writeU24LE(frameHeader, 0, 0);
    writeU24LE(frameHeader, 3, 0);
    writeU24LE(frameHeader, 6, width - 1);
    writeU24LE(frameHeader, 9, height - 1);
    writeU24LE(frameHeader, 12, clamp(Math.round(delayMs), 1, 0xffffff));
    frameHeader[15] = 0x02;
    chunks.push(makeWebPChunk('ANMF', concatBytes([frameHeader, ...subchunks])));
  }

  const chunkBytes = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const header = concatBytes([asciiBytes('RIFF'), u32le(4 + chunkBytes), asciiBytes('WEBP')]);
  return new Blob([header, ...chunks], { type: 'image/webp' });
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1800);
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(reader.error || new Error('이미지 데이터를 읽지 못했습니다.'));
    reader.readAsDataURL(blob);
  });
}

async function nodeAssetAsDataUrl(node) {
  if (!node?.assetUrl) throw new Error(`‘${node?.name || '레이어'}’의 이미지 데이터가 없습니다.`);
  const response = await fetch(node.assetUrl);
  if (!response.ok && response.status !== 0) throw new Error(`‘${node.name}’ 이미지를 프로젝트에 포함하지 못했습니다.`);
  const sourceBlob = await response.blob();
  const type = sourceBlob.type || node.assetMime || 'image/png';
  const blob = sourceBlob.type ? sourceBlob : sourceBlob.slice(0, sourceBlob.size, type);
  return blobToDataUrl(blob);
}

function cloneProjectNodeMetadata(node) {
  const output = {
    id: node.id,
    type: node.type,
    name: node.name,
    path: node.path || '',
    parentId: node.parentId || null,
    visible: node.visible !== false,
    opacity: clamp(Number(node.opacity ?? 1), 0, 1),
    blendMode: node.blendMode || 'normal',
    x: Number(node.x) || 0,
    y: Number(node.y) || 0,
    width: Math.max(0, Number(node.width) || 0),
    height: Math.max(0, Number(node.height) || 0),
    pivotX: Number(node.pivotX) || 0,
    pivotY: Number(node.pivotY) || 0,
    hasJoint: Boolean(node.hasJoint),
    jointVisible: node.jointVisible !== false,
    jointSourceId: node.jointSourceId || null,
    jointTargetId: node.jointTargetId || null,
    motionParentId: node.motionParentId || null,
    motion: structuredClone(node.motion || DEFAULT_MOTION),
    depth: Number(node.depth) || 0,
    collapsed: Boolean(node.collapsed),
    marker: Boolean(node.marker),
    children: [],
  };
  if (Number.isFinite(Number(node.markerPointX))) output.markerPointX = Number(node.markerPointX);
  if (Number.isFinite(Number(node.markerPointY))) output.markerPointY = Number(node.markerPointY);
  if (node.type === 'layer') {
    output.assetName = node.assetName || node.name;
    output.assetKey = node.assetKey || node.path || node.assetName || node.name;
    output.assetMime = node.assetMime || '';
    output.assetOriginalWidth = Number(node.assetOriginalWidth) || Number(node.width) || 0;
    output.assetOriginalHeight = Number(node.assetOriginalHeight) || Number(node.height) || 0;
  }
  return output;
}

async function serializeProjectNode(node, progress) {
  const output = cloneProjectNodeMetadata(node);
  if (node.type === 'layer') {
    progress.done += 1;
    refs.busyDetail.textContent = `이미지 포함 ${progress.done} / ${progress.total}`;
    output.assetData = await nodeAssetAsDataUrl(node);
    if (progress.done % 2 === 0) await nextPaint();
  }
  for (const child of node.children || []) output.children.push(await serializeProjectNode(child, progress));
  return output;
}

async function saveProjectFile() {
  if (!state.project) {
    showToast('저장할 프로젝트가 없습니다.', 'warning');
    return;
  }
  if (state.exportRunning) return;

  setBusy(true, '프로젝트 파일 만드는 중', '레이어 이미지를 프로젝트 안에 포함하고 있습니다.');
  try {
    const progress = { done: 0, total: countNodes('layer') };
    const root = await serializeProjectNode(state.project.root, progress);
    refs.busyDetail.textContent = '관절과 움직임 설정을 정리하고 있습니다.';
    const payload = {
      format: PROJECT_FILE_FORMAT,
      formatVersion: PROJECT_FILE_VERSION,
      appVersion: APP_VERSION,
      savedAt: new Date().toISOString(),
      project: {
        name: state.project.name,
        sourceType: state.project.sourceType || 'images',
        width: state.project.width,
        height: state.project.height,
        warnings: Array.isArray(state.project.warnings) ? state.project.warnings : [],
        paperStyle: structuredClone(state.project.paperStyle || DEFAULT_PAPER_STYLE),
        root,
      },
      view: captureEditorView(),
      exportSettings: captureExportSettings(),
    };
    const text = JSON.stringify(payload);
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    if (blob.size > STATIC_LIMITS.projectBytes) {
      throw new Error(`프로젝트 파일이 ${(STATIC_LIMITS.projectBytes / 1024 / 1024).toFixed(0)}MB 제한을 넘습니다.`);
    }
    downloadBlob(blob, `${sanitizeFilename(state.project.name)}.paperjoint.json`);
    showToast(`이미지 ${progress.total}개를 포함한 프로젝트를 저장했습니다.`, 'success');
  } catch (error) {
    console.error(error);
    showToast(error.message || '프로젝트를 저장하지 못했습니다.', 'error');
  } finally {
    setBusy(false);
  }
}

function allowedProjectImageDataUrl(value) {
  return /^data:image\/(?:png|jpe?g|webp|gif|bmp|x-ms-bmp|svg\+xml)(?:;[^,]*)?,/i.test(String(value || ''));
}

function dataUrlMime(value) {
  const match = /^data:([^;,]+)/i.exec(String(value || ''));
  return match ? match[1].toLowerCase() : '';
}

function projectString(value, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function reviveProjectNode(raw, parentId, context, depth = 0) {
  if (!raw || typeof raw !== 'object') throw new Error('프로젝트 레이어 구조가 올바르지 않습니다.');
  const type = ['group', 'layer', 'marker'].includes(raw.type) ? raw.type : null;
  if (!type) throw new Error('지원하지 않는 프로젝트 노드 형식이 있습니다.');
  const id = projectString(raw.id).trim();
  if (!id) throw new Error('ID가 없는 프로젝트 노드가 있습니다.');
  if (context.ids.has(id)) throw new Error(`중복된 레이어 ID가 있습니다: ${id}`);
  context.ids.add(id);
  context.nodeCount += 1;
  if (context.nodeCount > STATIC_LIMITS.layers * 4 + 100) throw new Error('프로젝트 노드 수가 안전 제한을 넘습니다.');

  const width = Math.max(0, Number(raw.width) || 0);
  const height = Math.max(0, Number(raw.height) || 0);
  if (width > STATIC_LIMITS.dimension || height > STATIC_LIMITS.dimension) {
    throw new Error(`레이어 크기가 ${STATIC_LIMITS.dimension.toLocaleString()}px 제한을 넘습니다.`);
  }

  const node = {
    id,
    type,
    name: projectString(raw.name, type === 'group' ? '그룹' : '레이어'),
    path: projectString(raw.path),
    parentId,
    children: [],
    visible: raw.visible !== false,
    opacity: clamp(Number(raw.opacity ?? 1), 0, 1),
    blendMode: projectString(raw.blendMode, 'normal'),
    x: Number(raw.x) || 0,
    y: Number(raw.y) || 0,
    width,
    height,
    pivotX: Number.isFinite(Number(raw.pivotX)) ? Number(raw.pivotX) : width / 2,
    pivotY: Number.isFinite(Number(raw.pivotY)) ? Number(raw.pivotY) : height / 2,
    hasJoint: Boolean(raw.hasJoint),
    jointVisible: raw.jointVisible !== false,
    jointSourceId: projectString(raw.jointSourceId) || null,
    jointTargetId: projectString(raw.jointTargetId) || null,
    motionParentId: projectString(raw.motionParentId) || null,
    motion: raw.motion && typeof raw.motion === 'object' ? structuredClone(raw.motion) : { ...DEFAULT_MOTION },
    depth: Number.isFinite(Number(raw.depth)) ? Number(raw.depth) : depth,
    collapsed: Boolean(raw.collapsed),
    marker: Boolean(raw.marker || type === 'marker'),
  };

  if (Number.isFinite(Number(raw.markerPointX))) node.markerPointX = Number(raw.markerPointX);
  if (Number.isFinite(Number(raw.markerPointY))) node.markerPointY = Number(raw.markerPointY);

  if (type === 'layer') {
    const assetData = raw.assetData || (allowedProjectImageDataUrl(raw.assetUrl) ? raw.assetUrl : '');
    if (!allowedProjectImageDataUrl(assetData)) throw new Error(`‘${node.name}’의 포함 이미지가 없거나 지원되지 않습니다.`);
    context.layerCount += 1;
    if (context.layerCount > STATIC_LIMITS.layers) throw new Error(`레이어는 최대 ${STATIC_LIMITS.layers}개까지 지원합니다.`);
    node.assetUrl = assetData;
    node.assetName = projectString(raw.assetName, node.name);
    node.assetKey = projectString(raw.assetKey, node.path || node.assetName || node.name);
    node.assetMime = projectString(raw.assetMime, dataUrlMime(assetData));
    node.assetOriginalWidth = Number(raw.assetOriginalWidth) || width;
    node.assetOriginalHeight = Number(raw.assetOriginalHeight) || height;
  }

  const rawChildren = Array.isArray(raw.children) ? raw.children : [];
  for (const child of rawChildren) node.children.push(reviveProjectNode(child, id, context, depth + 1));
  return node;
}

function prepareProjectPayload(payload) {
  if (!payload || typeof payload !== 'object' || payload.format !== PROJECT_FILE_FORMAT) {
    throw new Error('Paper Joint Studio 프로젝트 파일이 아닙니다.');
  }
  const version = Number(payload.formatVersion) || 0;
  if (version < 1 || version > PROJECT_FILE_VERSION) {
    throw new Error(`지원하지 않는 프로젝트 버전입니다: ${version || '알 수 없음'}`);
  }
  const rawProject = payload.project;
  if (!rawProject || typeof rawProject !== 'object') throw new Error('프로젝트 본문이 없습니다.');
  const width = Math.max(1, Number(rawProject.width) || 0);
  const height = Math.max(1, Number(rawProject.height) || 0);
  if (!width || !height || width > STATIC_LIMITS.dimension || height > STATIC_LIMITS.dimension) {
    throw new Error('프로젝트 캔버스 크기가 올바르지 않습니다.');
  }

  const context = { ids: new Set(), nodeCount: 0, layerCount: 0 };
  const rawRoot = rawProject.root;
  if (!rawRoot || typeof rawRoot !== 'object') throw new Error('프로젝트 루트 레이어가 없습니다.');
  const rootInput = { ...rawRoot, id: 'root', type: 'group' };
  const root = reviveProjectNode(rootInput, null, context, 0);

  const visit = node => {
    if (node.motionParentId && !context.ids.has(node.motionParentId)) node.motionParentId = null;
    if (node.jointSourceId && !context.ids.has(node.jointSourceId)) node.jointSourceId = null;
    if (node.jointTargetId && !context.ids.has(node.jointTargetId)) node.jointTargetId = null;
    for (const child of node.children || []) visit(child);
  };
  visit(root);

  return {
    manifest: {
      sessionId: `project-${Date.now()}`,
      name: projectString(rawProject.name, 'paper-joint-project'),
      sourceType: 'project',
      originalSourceType: projectString(rawProject.sourceType),
      width,
      height,
      warnings: Array.isArray(rawProject.warnings) ? rawProject.warnings.filter(value => typeof value === 'string').slice(0, 100) : [],
      paperStyle: rawProject.paperStyle && typeof rawProject.paperStyle === 'object'
        ? { ...DEFAULT_PAPER_STYLE, ...rawProject.paperStyle }
        : { ...DEFAULT_PAPER_STYLE },
      root,
    },
    view: payload.view && typeof payload.view === 'object' ? payload.view : null,
    exportSettings: payload.exportSettings && typeof payload.exportSettings === 'object' ? payload.exportSettings : null,
  };
}

async function importProjectFile(file) {
  if (!file) return;
  if (file.size > STATIC_LIMITS.projectBytes) {
    showToast(`프로젝트 파일은 ${(STATIC_LIMITS.projectBytes / 1024 / 1024).toFixed(0)}MB 이하여야 합니다.`, 'error');
    return;
  }
  setBusy(true, `${file.name} 불러오는 중`, '프로젝트 구조와 포함 이미지를 확인하고 있습니다.');
  try {
    let payload;
    try {
      payload = JSON.parse(await file.text());
    } catch {
      throw new Error('프로젝트 JSON을 해석하지 못했습니다. 파일이 손상되지 않았는지 확인하세요.');
    }
    const prepared = prepareProjectPayload(payload);
    await activateProject(prepared.manifest, {
      cloneManifest: false,
      view: prepared.view,
      exportSettings: prepared.exportSettings,
    });
    refs.batchReplaceResult.hidden = true;
    showToast(`${file.name} 프로젝트를 불러왔습니다.`, 'success');
  } catch (error) {
    console.error(error);
    showToast(error.message || '프로젝트를 불러오지 못했습니다.', 'error');
  } finally {
    setBusy(false);
  }
}

function totalNaturalImagePixels(excludedNodeId = null) {
  let total = 0;
  for (const [id, image] of state.imageMap.entries()) {
    if (id === excludedNodeId) continue;
    total += (image.naturalWidth || image.width || 0) * (image.naturalHeight || image.height || 0);
  }
  return total;
}

async function replaceLayerImage(node, file, options = {}) {
  if (!node || node.type !== 'layer') throw new Error('이미지를 교체할 그림 레이어를 선택하세요.');
  if (!file || !IMPORT_IMAGE_PATTERN.test(file.name)) throw new Error('PNG, JPEG, WebP, GIF 또는 BMP 이미지만 교체할 수 있습니다.');

  const newUrl = URL.createObjectURL(file);
  let image;
  try {
    image = await loadBrowserImage(newUrl, file.name);
    const width = image.naturalWidth || image.width;
    const height = image.naturalHeight || image.height;
    if (!width || !height) throw new Error(`이미지 크기를 확인할 수 없습니다: ${file.name}`);
    if (width > STATIC_LIMITS.dimension || height > STATIC_LIMITS.dimension) {
      throw new Error(`이미지 한 변은 ${STATIC_LIMITS.dimension.toLocaleString()}px 이하여야 합니다: ${file.name}`);
    }
    if (totalNaturalImagePixels(node.id) + width * height > STATIC_LIMITS.totalPixels) {
      throw new Error('교체 후 레이어 전체 픽셀 수가 브라우저 안전 제한을 넘습니다.');
    }
  } catch (error) {
    URL.revokeObjectURL(newUrl);
    throw error;
  }

  const oldUrl = node.assetUrl;
  node.assetUrl = newUrl;
  node.assetName = file.name;
  node.assetMime = file.type || mimeForPath(file.name);
  node.assetOriginalWidth = image.naturalWidth || image.width;
  node.assetOriginalHeight = image.naturalHeight || image.height;
  state.imageMap.set(node.id, image);
  state.objectUrls.add(newUrl);
  if (typeof oldUrl === 'string' && oldUrl.startsWith('blob:') && state.objectUrls.has(oldUrl)) {
    state.objectUrls.delete(oldUrl);
    URL.revokeObjectURL(oldUrl);
  }
  requestRender();
  if (!options.silent) {
    renderInspector();
    showToast(`‘${node.name}’의 그림을 ${file.name}(으)로 교체했습니다.`, 'success');
  }
}

function requestSelectedImageReplacement() {
  const node = selectedNode();
  if (!node || node.type !== 'layer') {
    showToast('먼저 교체할 그림 레이어를 선택하세요.', 'warning');
    return;
  }
  state.pendingReplaceNodeId = node.id;
  refs.replaceImageInput.value = '';
  refs.replaceImageInput.click();
}

function normalizedMatchValue(value) {
  const text = String(value || '').replaceAll('\\', '/').trim();
  return (text.normalize ? text.normalize('NFKC') : text).toLocaleLowerCase('ko');
}

function matchBaseName(value) {
  const normalized = normalizedMatchValue(value);
  return normalized.split('/').pop() || normalized;
}

function matchStem(value) {
  return matchBaseName(value).replace(/\.[^.]+$/, '');
}

function replacementMatchScore(file, node) {
  const filePath = normalizedMatchValue(file.webkitRelativePath || file.name);
  const fileBase = matchBaseName(filePath);
  const fileStem = matchStem(fileBase);
  const candidates = [node.assetKey, node.assetName, node.path, node.name].filter(Boolean);
  let score = 0;
  for (const candidate of candidates) {
    const candidatePath = normalizedMatchValue(candidate);
    const candidateBase = matchBaseName(candidatePath);
    const candidateStem = matchStem(candidateBase);
    if (candidatePath === filePath) score = Math.max(score, 120);
    if (candidatePath.endsWith(`/${filePath}`)) score = Math.max(score, 115);
    if (candidateBase === fileBase) score = Math.max(score, 100);
    if (candidateStem === fileStem) score = Math.max(score, 80);
  }
  if (normalizedMatchValue(node.name) === fileStem) score = Math.max(score, 75);
  return score;
}

function findReplacementTarget(file, layers, usedIds) {
  const scored = layers
    .filter(node => !usedIds.has(node.id))
    .map(node => ({ node, score: replacementMatchScore(file, node) }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return { status: 'unmatched', node: null };
  const topScore = scored[0].score;
  const top = scored.filter(item => item.score === topScore);
  if (top.length !== 1) return { status: 'ambiguous', node: null };
  return { status: 'matched', node: top[0].node };
}

async function batchReplaceImages(fileList) {
  const files = [...fileList].filter(file => IMPORT_IMAGE_PATTERN.test(file.name));
  if (!state.project || !files.length) {
    showToast(files.length ? '먼저 프로젝트를 불러오세요.' : '교체할 이미지 파일이 없습니다.', 'warning');
    return;
  }
  const layers = [...state.nodeMap.values()].filter(node => node.type === 'layer');
  const usedIds = new Set();
  let replaced = 0;
  let unmatched = 0;
  let ambiguous = 0;
  let failed = 0;
  setBusy(true, '여러 이미지 교체 중', '파일명과 프로젝트 레이어를 비교하고 있습니다.');
  try {
    for (let index = 0; index < files.length; index += 1) {
      const file = files[index];
      refs.busyDetail.textContent = `이미지 교체 ${index + 1} / ${files.length}`;
      const match = findReplacementTarget(file, layers, usedIds);
      if (match.status === 'unmatched') {
        unmatched += 1;
        continue;
      }
      if (match.status === 'ambiguous') {
        ambiguous += 1;
        continue;
      }
      try {
        await replaceLayerImage(match.node, file, { silent: true });
        usedIds.add(match.node.id);
        replaced += 1;
      } catch (error) {
        console.error(error);
        failed += 1;
      }
      if (index % 2 === 0) await nextPaint();
    }
  } finally {
    setBusy(false);
  }
  renderLayerTree();
  renderInspector();
  requestRender();
  const parts = [`교체 ${replaced}개`, `일치 없음 ${unmatched}개`, `중복 후보 ${ambiguous}개`];
  if (failed) parts.push(`실패 ${failed}개`);
  refs.batchReplaceResult.textContent = parts.join(' · ');
  refs.batchReplaceResult.hidden = false;
  showToast(replaced ? `${replaced}개 레이어의 이미지를 교체했습니다.` : '파일명과 일치하는 레이어를 찾지 못했습니다.', replaced ? 'success' : 'warning');
}


async function exportProject() {
  if (!state.project || state.exportRunning) {
    if (!state.project) showToast('먼저 프로젝트를 불러오세요.', 'warning');
    return;
  }

  const format = selectedExportFormat();
  if (format === 'webp' && !state.capabilities?.animatedWebP) {
    showToast('이 브라우저는 WebP 프레임 인코딩을 지원하지 않습니다.', 'error');
    return;
  }
  if (format === 'webp-still' && !state.capabilities?.webP) {
    showToast('이 브라우저는 WebP 저장을 지원하지 않습니다.', 'error');
    return;
  }
  if (format === 'apng' && !state.capabilities?.apng) {
    showToast('이 브라우저는 APNG 압축을 지원하지 않습니다.', 'error');
    return;
  }

  const fps = clamp(Math.round(Number(refs.exportFpsInput.value) || 20), 1, 60);
  const duration = clamp(Number(refs.exportDurationInput.value) || state.loopDuration, 0.2, 12);
  const scale = clamp(Number(refs.exportScaleSelect.value) || 1, 0.25, 2);
  const quality = clamp(Math.round(Number(refs.exportQualityInput.value) || 90), 1, 100);
  const animated = ['webp', 'apng', 'gif'].includes(format);
  const frameCount = animated ? Math.max(2, Math.round(fps * duration)) : 1;
  const outputWidth = Math.max(1, Math.round(state.project.width * scale));
  const outputHeight = Math.max(1, Math.round(state.project.height * scale));
  if (outputWidth > STATIC_LIMITS.dimension || outputHeight > STATIC_LIMITS.dimension) {
    showToast(`출력 이미지 한 변은 ${STATIC_LIMITS.dimension.toLocaleString()}px 이하여야 합니다.`, 'error');
    return;
  }
  if (frameCount > STATIC_LIMITS.maxExportFrames) {
    showToast(`브라우저 내보내기는 최대 ${STATIC_LIMITS.maxExportFrames}프레임까지 지원합니다.`, 'error');
    return;
  }
  if (outputWidth * outputHeight * frameCount > STATIC_LIMITS.maxExportPixels) {
    showToast('출력 크기 × 프레임 수가 브라우저 안전 제한을 넘습니다. 배율, FPS 또는 길이를 줄여 주세요.', 'error');
    return;
  }

  state.exportRunning = true;
  const previousPlaying = state.playing;
  state.playing = false;
  refs.playPauseButton.textContent = '▶';
  refs.exportButton.disabled = true;
  refs.exportProgress.hidden = false;
  refs.exportProgressBar.style.width = '0%';
  refs.exportProgressText.textContent = '프레임 준비 중…';

  const renderCanvas = document.createElement('canvas');
  renderCanvas.width = outputWidth;
  renderCanvas.height = outputHeight;
  const renderContext = renderCanvas.getContext('2d', { willReadFrequently: true });
  const delayMs = 1000 / fps;
  const transparent = refs.exportTransparentInput.checked;
  let apngEncoder = null;
  let gifEncoder = null;
  const webpFrames = [];
  let outputBlob = null;

  try {
    if (format === 'apng') apngEncoder = new ApngEncoder(outputWidth, outputHeight, frameCount);
    if (format === 'gif') gifEncoder = new GifEncoder(outputWidth, outputHeight);

    for (let index = 0; index < frameCount; index += 1) {
      const frameTime = animated ? index / fps : state.time;
      renderProjectToCanvas(renderCanvas, frameTime, {
        scale,
        transparent,
        backgroundColor: state.project.paperStyle.backgroundColor,
        overlays: false,
        editing: false,
        preview: false,
      });

      if (format === 'png') {
        outputBlob = await canvasToBlob(renderCanvas, 'image/png');
      } else if (format === 'webp-still') {
        outputBlob = await canvasToBlob(renderCanvas, 'image/webp', quality / 100);
      } else if (format === 'webp') {
        const frameBlob = await canvasToBlob(renderCanvas, 'image/webp', quality / 100);
        webpFrames.push(extractWebPFrameChunks(new Uint8Array(await frameBlob.arrayBuffer())));
      } else {
        const imageData = renderContext.getImageData(0, 0, outputWidth, outputHeight).data;
        if (format === 'apng') await apngEncoder.addFrame(imageData, delayMs, index);
        if (format === 'gif') gifEncoder.addFrame(imageData, delayMs);
      }

      const progress = ((index + 1) / frameCount) * 88;
      refs.exportProgressBar.style.width = `${progress}%`;
      refs.exportProgressText.textContent = `프레임 처리 ${index + 1} / ${frameCount}`;
      if (index % 2 === 0) await nextPaint();
    }

    refs.exportProgressBar.style.width = '92%';
    refs.exportProgressText.textContent = `${format.toUpperCase()} 파일 조립 중…`;
    if (format === 'apng') outputBlob = apngEncoder.finish();
    if (format === 'gif') outputBlob = gifEncoder.finish();
    if (format === 'webp') {
      outputBlob = buildAnimatedWebP(
        outputWidth,
        outputHeight,
        webpFrames,
        delayMs,
        transparent,
        state.project.paperStyle.backgroundColor,
      );
    }
    if (!outputBlob) throw new Error('출력 파일을 만들지 못했습니다.');

    const extension = format === 'apng' || format === 'png' ? 'png' : format === 'webp-still' ? 'webp' : format;
    const filename = `${sanitizeFilename(refs.exportFilenameInput.value || state.project.name)}.${extension}`;
    downloadBlob(outputBlob, filename);
    refs.exportProgressBar.style.width = '100%';
    refs.exportProgressText.textContent = '저장 파일을 만들었습니다.';
    showToast(`${extension.toUpperCase()} 파일을 저장했습니다.`, 'success');
  } catch (error) {
    console.error(error);
    showToast(error.message || '내보내기에 실패했습니다.', 'error');
  } finally {
    state.exportRunning = false;
    state.playing = previousPlaying;
    refs.playPauseButton.textContent = state.playing ? 'Ⅱ' : '▶';
    refs.exportButton.disabled = false;
    window.setTimeout(() => {
      if (!state.exportRunning) refs.exportProgress.hidden = true;
    }, 1800);
    requestRender();
  }
}

async function importSingleFile(file) {
  if (!file) return;
  if (!/\.zip$/i.test(file.name)) {
    if (IMPORT_IMAGE_PATTERN.test(file.name)) {
      await importImageFiles([file], false);
      return;
    }
    showToast('정적 버전은 ZIP과 일반 이미지 파일을 지원합니다. PSD·CLIP은 지원하지 않습니다.', 'error');
    return;
  }

  setBusy(true, `${file.name} 불러오는 중`, 'ZIP 폴더 구조와 관절 마커를 브라우저에서 분석하고 있습니다.');
  try {
    const { records, warnings } = await readZipImageRecords(file);
    const manifest = await buildImageProject(records, imageStem(file.name), 'zip', warnings);
    await activateProject(manifest);
    showToast(`${file.name}을 불러왔습니다.`, 'success');
  } catch (error) {
    console.error(error);
    showToast(error.message || 'ZIP을 가져오지 못했습니다.', 'error');
  } finally {
    setBusy(false);
  }
}

async function importImageFiles(fileList, useRelativePath) {
  const originalFiles = [...fileList];
  const files = originalFiles.filter(file => IMPORT_IMAGE_PATTERN.test(file.name));
  if (!files.length) {
    showToast('PNG, JPEG, WebP, GIF 또는 BMP 이미지를 찾지 못했습니다.', 'warning');
    return;
  }
  const paths = files.map(file => useRelativePath && file.webkitRelativePath ? file.webkitRelativePath : file.name);
  const firstParts = paths[0].replaceAll('\\', '/').split('/');
  const projectName = useRelativePath && firstParts.length > 1 ? firstParts[0] : 'image-layers';
  const warnings = originalFiles.length > files.length ? [`지원되지 않는 파일 ${originalFiles.length - files.length}개를 건너뛰었습니다.`] : [];
  setBusy(true, `${files.length}개 레이어 불러오는 중`, '폴더 구조를 그룹으로 만들고 관절점을 찾고 있습니다.');
  try {
    const records = files.map((file, index) => ({ path: paths[index], blob: file }));
    const manifest = await buildImageProject(records, projectName, useRelativePath ? 'folder' : 'images', warnings);
    await activateProject(manifest);
    showToast(`${files.length}개 이미지를 레이어로 불러왔습니다.`, 'success');
  } catch (error) {
    console.error(error);
    showToast(error.message || '이미지를 가져오지 못했습니다.', 'error');
  } finally {
    setBusy(false);
  }
}

function svgData(width, height, body) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" shape-rendering="geometricPrecision">
    ${body}
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function sampleLayer({ id, name, x, y, width, height, assetUrl, pivotX, pivotY, hasJoint = false, motion, motionParentId = null, depth = 1 }) {
  return {
    id,
    type: 'layer',
    name,
    path: `샘플/${name}`,
    parentId: 'root',
    children: [],
    assetUrl,
    assetName: `${id}.svg`,
    assetKey: `sample/${id}.svg`,
    assetMime: 'image/svg+xml',
    assetOriginalWidth: width,
    assetOriginalHeight: height,
    visible: true,
    opacity: 1,
    blendMode: 'normal',
    x, y, width, height,
    pivotX: pivotX ?? width / 2,
    pivotY: pivotY ?? height / 2,
    hasJoint,
    jointVisible: true,
    jointSourceId: null,
    motionParentId,
    motion: { ...DEFAULT_MOTION, ...(motion || {}) },
    depth,
  };
}

function createSampleManifest() {
  // 의도적으로 원, 직선, 사각형만 사용한 기하학적 스틱맨 샘플이다.
  // 완성 캐릭터를 흉내 내기보다 회전축과 움직임 부모 구조를 한눈에 보여준다.
  const PAPER = '#fffaf0';
  const INK = '#2f2d29';
  const JOINT = '#d85f3e';

  const head = svgData(160, 170, `
    <circle cx="80" cy="70" r="58" fill="${PAPER}" stroke="${INK}" stroke-width="8"/>
    <line x1="80" y1="128" x2="80" y2="165" stroke="${INK}" stroke-width="14" stroke-linecap="round"/>
    <line x1="80" y1="128" x2="80" y2="165" stroke="${PAPER}" stroke-width="6" stroke-linecap="round"/>
    <circle cx="80" cy="165" r="10" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
  `);

  const torso = svgData(180, 260, `
    <rect x="30" y="0" width="120" height="235" fill="${PAPER}" stroke="${INK}" stroke-width="8"/>
    <circle cx="30" cy="45" r="10" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
    <circle cx="150" cy="45" r="10" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
    <circle cx="65" cy="235" r="10" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
    <circle cx="115" cy="235" r="10" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
  `);

  const leftArm = svgData(160, 290, `
    <line x1="145" y1="20" x2="45" y2="255" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
    <line x1="145" y1="20" x2="45" y2="255" stroke="${PAPER}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="145" cy="20" r="11" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
  `);

  const rightArm = svgData(160, 290, `
    <line x1="15" y1="20" x2="115" y2="255" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
    <line x1="15" y1="20" x2="115" y2="255" stroke="${PAPER}" stroke-width="18" stroke-linecap="round"/>
    <circle cx="15" cy="20" r="11" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
  `);

  const leftLeg = svgData(140, 270, `
    <line x1="125" y1="20" x2="45" y2="235" stroke="${INK}" stroke-width="32" stroke-linecap="round"/>
    <line x1="125" y1="20" x2="45" y2="235" stroke="${PAPER}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="125" cy="20" r="11" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
    <line x1="25" y1="247" x2="65" y2="247" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
    <line x1="25" y1="247" x2="65" y2="247" stroke="${PAPER}" stroke-width="8" stroke-linecap="round"/>
  `);

  const rightLeg = svgData(140, 270, `
    <line x1="15" y1="20" x2="95" y2="235" stroke="${INK}" stroke-width="32" stroke-linecap="round"/>
    <line x1="15" y1="20" x2="95" y2="235" stroke="${PAPER}" stroke-width="20" stroke-linecap="round"/>
    <circle cx="15" cy="20" r="11" fill="${JOINT}" stroke="${INK}" stroke-width="5"/>
    <line x1="75" y1="247" x2="115" y2="247" stroke="${INK}" stroke-width="18" stroke-linecap="round"/>
    <line x1="75" y1="247" x2="115" y2="247" stroke="${PAPER}" stroke-width="8" stroke-linecap="round"/>
  `);

  const body = sampleLayer({
    id: 'sample_torso', name: '몸통 · 사각형', x: 230, y: 230, width: 180, height: 260, assetUrl: torso,
    pivotX: 90, pivotY: 235, hasJoint: false,
    motion: { type: 'breath', enabled: true, amplitude: 1.2, period: 2.6, phase: 0, easing: 'sineInOut' }, depth: 2,
  });
  const headNode = sampleLayer({
    id: 'sample_head', name: '머리 · 원', x: 240, y: 65, width: 160, height: 170, assetUrl: head,
    pivotX: 80, pivotY: 165, hasJoint: true, motionParentId: body.id,
    motion: { type: 'hinge', enabled: true, amplitude: 3.2, period: 2.6, phase: 0.08, easing: 'sineInOut' }, depth: 3,
  });
  const leftArmNode = sampleLayer({
    id: 'sample_left_arm', name: '왼팔 · 직선', x: 115, y: 255, width: 160, height: 290, assetUrl: leftArm,
    pivotX: 145, pivotY: 20, hasJoint: true, motionParentId: body.id,
    motion: { type: 'hinge', enabled: true, amplitude: 6.5, period: 2.6, phase: 0.12, easing: 'sineInOut' }, depth: 1.4,
  });
  const rightArmNode = sampleLayer({
    id: 'sample_right_arm', name: '오른팔 · 직선', x: 365, y: 255, width: 160, height: 290, assetUrl: rightArm,
    pivotX: 15, pivotY: 20, hasJoint: true, motionParentId: body.id,
    motion: { type: 'hinge', enabled: true, amplitude: 6.5, period: 2.6, phase: 0.62, easing: 'sineInOut' }, depth: 1.4,
  });
  const leftLegNode = sampleLayer({
    id: 'sample_left_leg', name: '왼다리 · 직선', x: 170, y: 445, width: 140, height: 270, assetUrl: leftLeg,
    pivotX: 125, pivotY: 20, hasJoint: true, motionParentId: body.id,
    motion: { type: 'hinge', enabled: true, amplitude: 2.4, period: 2.6, phase: 0.05, easing: 'sineInOut' }, depth: 1,
  });
  const rightLegNode = sampleLayer({
    id: 'sample_right_leg', name: '오른다리 · 직선', x: 330, y: 445, width: 140, height: 270, assetUrl: rightLeg,
    pivotX: 15, pivotY: 20, hasJoint: true, motionParentId: body.id,
    motion: { type: 'hinge', enabled: true, amplitude: 2.4, period: 2.6, phase: 0.55, easing: 'sineInOut' }, depth: 1,
  });

  return {
    sessionId: 'sample',
    name: '스틱맨 샘플',
    sourceType: 'sample',
    width: 640,
    height: 760,
    warnings: [],
    paperStyle: {
      ...DEFAULT_PAPER_STYLE,
      transparent: false,
      backgroundColor: '#f2eee6',
      shadowOpacity: 0.22,
      shadowBlur: 7,
      shadowOffsetX: 5,
      shadowOffsetY: 7,
      grain: 0.012,
    },
    root: {
      id: 'root', type: 'group', name: '스틱맨 샘플', path: '', parentId: null, children: [
        headNode,
        body,
        leftArmNode,
        rightArmNode,
        leftLegNode,
        rightLegNode,
      ],
      visible: true, opacity: 1, x: 0, y: 0, width: 640, height: 760,
      pivotX: 320, pivotY: 380, hasJoint: false, motionParentId: null,
      motion: { ...DEFAULT_MOTION }, depth: 0,
    },
  };
}

async function loadSample() {
  setBusy(true, '스틱맨 샘플 준비 중', '단순한 종이 막대와 관절을 조립하고 있습니다.');
  try {
    await activateProject(createSampleManifest());
    showToast('스틱맨 샘플을 불러왔습니다.', 'success');
  } finally {
    setBusy(false);
  }
}

async function checkServerStatus() {
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 2;
  let webP = false;
  try {
    webP = canvas.toDataURL('image/webp').startsWith('data:image/webp');
  } catch {
    webP = false;
  }

  let apng = false;
  try {
    if ('CompressionStream' in window) {
      new CompressionStream('deflate');
      apng = true;
    }
  } catch {
    apng = false;
  }

  let zip = false;
  try {
    if ('DecompressionStream' in window) {
      new DecompressionStream('deflate-raw');
      zip = true;
    }
  } catch {
    zip = false;
  }

  state.capabilities = {
    ok: true,
    version: APP_VERSION,
    webP,
    animatedWebP: webP,
    apng,
    gif: true,
    zip,
  };

  const notes = [];
  if (!zip) notes.push('ZIP 압축 해제 미지원');
  if (!apng) notes.push('APNG 미지원');
  if (!webP) notes.push('WebP 미지원');
  refs.serverStatusDot.className = notes.length ? 'status-dot warning' : 'status-dot online';
  refs.serverStatusText.textContent = notes.length
    ? `브라우저 내 로컬 처리 · ${notes.join(' · ')}`
    : '브라우저 내 로컬 처리 · 파일 전송 없음';
  refs.openFileButton.disabled = !zip;
  updateFormatCards();
}

function bindEvents() {
  refs.openFileButton.addEventListener('click', () => refs.fileInput.click());
  refs.openFolderButton.addEventListener('click', () => refs.folderInput.click());
  refs.openImagesButton.addEventListener('click', () => refs.imagesInput.click());
  const openProjectPicker = () => {
    refs.projectInput.value = '';
    refs.projectInput.click();
  };
  refs.loadProjectButton.addEventListener('click', openProjectPicker);
  refs.loadProjectPanelButton.addEventListener('click', openProjectPicker);
  refs.saveProjectButton.addEventListener('click', saveProjectFile);
  refs.saveProjectPanelButton.addEventListener('click', saveProjectFile);
  refs.fileInput.addEventListener('change', async () => {
    const [file] = refs.fileInput.files;
    refs.fileInput.value = '';
    await importSingleFile(file);
  });
  refs.folderInput.addEventListener('change', async () => {
    const files = [...refs.folderInput.files];
    refs.folderInput.value = '';
    await importImageFiles(files, true);
  });
  refs.imagesInput.addEventListener('change', async () => {
    const files = [...refs.imagesInput.files];
    refs.imagesInput.value = '';
    await importImageFiles(files, false);
  });
  refs.projectInput.addEventListener('change', async () => {
    const [file] = refs.projectInput.files;
    refs.projectInput.value = '';
    await importProjectFile(file);
  });
  refs.replaceSelectedImageButton.addEventListener('click', requestSelectedImageReplacement);
  refs.replaceSelectedImagePanelButton.addEventListener('click', requestSelectedImageReplacement);
  refs.replaceImageInput.addEventListener('change', async () => {
    const [file] = refs.replaceImageInput.files;
    refs.replaceImageInput.value = '';
    const nodeId = state.pendingReplaceNodeId;
    state.pendingReplaceNodeId = null;
    const node = nodeId ? state.nodeMap.get(nodeId) : null;
    if (!file || !node) return;
    setBusy(true, '레이어 이미지 교체 중', `${file.name}을(를) 불러오고 있습니다.`);
    try {
      await replaceLayerImage(node, file);
    } catch (error) {
      console.error(error);
      showToast(error.message || '이미지를 교체하지 못했습니다.', 'error');
    } finally {
      setBusy(false);
    }
  });
  refs.batchReplaceImagesButton.addEventListener('click', () => {
    refs.batchReplaceImagesInput.value = '';
    refs.batchReplaceImagesInput.click();
  });
  refs.batchReplaceImagesInput.addEventListener('change', async () => {
    const files = [...refs.batchReplaceImagesInput.files];
    refs.batchReplaceImagesInput.value = '';
    await batchReplaceImages(files);
  });
  ['dragenter', 'dragover'].forEach(type => refs.stageScroll.addEventListener(type, event => {
    event.preventDefault();
    if (!state.exportRunning) refs.stageScroll.classList.add('drop-active');
  }));
  ['dragleave', 'drop'].forEach(type => refs.stageScroll.addEventListener(type, event => {
    event.preventDefault();
    refs.stageScroll.classList.remove('drop-active');
  }));
  refs.stageScroll.addEventListener('drop', async event => {
    if (state.exportRunning) return;
    const files = [...event.dataTransfer.files];
    const projectFile = files.find(file => /(?:\.paperjoint)?\.json$/i.test(file.name));
    const zipFile = files.find(file => /\.zip$/i.test(file.name));
    if (projectFile) await importProjectFile(projectFile);
    else if (zipFile) await importSingleFile(zipFile);
    else await importImageFiles(files, false);
  });
  refs.sampleButton.addEventListener('click', loadSample);
  refs.emptySampleButton.addEventListener('click', loadSample);
  refs.helpButton.addEventListener('click', () => openModal(refs.helpModal));
  $$('[data-close-modal]').forEach(button => button.addEventListener('click', () => closeModal($(`#${button.dataset.closeModal}`))));
  $$('.modal-backdrop').forEach(backdrop => backdrop.addEventListener('click', event => {
    if (event.target === backdrop) closeModal(backdrop);
  }));

  $$('.inspector-tab').forEach(button => button.addEventListener('click', () => {
    $$('.inspector-tab').forEach(tab => tab.classList.toggle('active', tab === button));
    $$('.inspector-panel').forEach(panel => panel.classList.toggle('active', panel.dataset.panel === button.dataset.tab));
  }));

  refs.collapseAllButton.addEventListener('click', () => {
    for (const node of state.nodeMap.values()) if (node.type === 'group' && node.id !== 'root') node.collapsed = true;
    renderLayerTree();
  });
  refs.expandAllButton.addEventListener('click', () => {
    for (const node of state.nodeMap.values()) if (node.type === 'group') node.collapsed = false;
    renderLayerTree();
  });

  refs.showJointsToggle.addEventListener('change', () => { state.showJoints = refs.showJointsToggle.checked; requestRender(); });
  refs.showAllJointsButton.addEventListener('click', () => setAllJointVisibility(true));
  refs.hideAllJointsButton.addEventListener('click', () => setAllJointVisibility(false));
  refs.showBoundsToggle.addEventListener('change', () => { state.showBounds = refs.showBoundsToggle.checked; requestRender(); });
  refs.onionShadowToggle.addEventListener('change', () => { state.previewShadow = refs.onionShadowToggle.checked; requestRender(); });

  refs.playPauseButton.addEventListener('click', () => {
    if (!state.project) return;
    cancelJointPlacement(false);
    state.playing = !state.playing;
    refs.playPauseButton.textContent = state.playing ? 'Ⅱ' : '▶';
    requestRender();
  });
  refs.restartButton.addEventListener('click', () => { state.time = 0; requestRender(); });
  refs.timelineSlider.addEventListener('input', () => {
    state.playing = false;
    refs.playPauseButton.textContent = '▶';
    state.time = Number(refs.timelineSlider.value) || 0;
    requestRender();
  });

  refs.zoomSlider.addEventListener('input', () => { state.zoom = Number(refs.zoomSlider.value) / 100; updateCanvasCssSize(); });
  refs.zoomOutButton.addEventListener('click', () => { state.zoom = clamp(state.zoom - 0.1, 0.2, 1.8); updateCanvasCssSize(); });
  refs.zoomInButton.addEventListener('click', () => { state.zoom = clamp(state.zoom + 0.1, 0.2, 1.8); updateCanvasCssSize(); });
  refs.fitButton.addEventListener('click', fitCanvasToView);
  refs.stageCanvas.addEventListener('pointerdown', applyJointAtCanvasPoint);

  refs.selectedNameInput.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.name = refs.selectedNameInput.value.trim() || node.name;
    renderLayerTree(); renderInspector();
  });
  refs.selectedVisibleInput.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.visible = refs.selectedVisibleInput.checked;
    renderLayerTree(); requestRender();
  });
  refs.selectedOpacityInput.addEventListener('input', () => {
    const node = selectedNode(); if (!node) return;
    node.opacity = Number(refs.selectedOpacityInput.value) / 100;
    refs.selectedOpacityOutput.textContent = `${Math.round(node.opacity * 100)}%`;
    requestRender();
  });
  const updatePosition = () => {
    const node = selectedNode(); if (!node || node.type === 'group') return;
    node.x = Number(refs.selectedXInput.value) || 0;
    node.y = Number(refs.selectedYInput.value) || 0;
    recomputeGroupBoundsClient();
    requestRender();
  };
  refs.selectedXInput.addEventListener('change', updatePosition);
  refs.selectedYInput.addEventListener('change', updatePosition);
  refs.motionParentSelect.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    const value = refs.motionParentSelect.value || null;
    if (value && wouldCreateMotionCycle(node, value)) {
      showToast('움직임 부모가 순환 구조를 만들 수 없습니다.', 'error');
      populateMotionParentSelect(node);
      return;
    }
    node.motionParentId = value;
    requestRender();
  });

  refs.moveLayerUpButton.addEventListener('click', () => moveSelected(-1));
  refs.moveLayerDownButton.addEventListener('click', () => moveSelected(1));
  refs.duplicateSettingsButton.addEventListener('click', () => {
    const node = selectedNode(); if (!node) return;
    state.copiedSettings = {
      hasJoint: node.hasJoint,
      jointVisible: node.jointVisible !== false,
      pivotX: node.pivotX,
      pivotY: node.pivotY,
      motion: structuredClone(node.motion),
      opacity: node.opacity,
    };
    refs.pasteSettingsButton.disabled = false;
    showToast('관절·움직임·불투명도 설정을 복사했습니다.', 'success');
  });
  refs.pasteSettingsButton.addEventListener('click', () => {
    const node = selectedNode(); if (!node || !state.copiedSettings) return;
    if (node.jointSourceId) {
      const marker = state.nodeMap.get(node.jointSourceId);
      if (marker) marker.jointTargetId = null;
    }
    node.hasJoint = state.copiedSettings.hasJoint;
    node.jointVisible = state.copiedSettings.jointVisible !== false;
    node.pivotX = state.copiedSettings.pivotX;
    node.pivotY = state.copiedSettings.pivotY;
    node.motion = structuredClone(state.copiedSettings.motion);
    node.opacity = state.copiedSettings.opacity;
    node.jointSourceId = null;
    normalizeMotion(node);
    updateLoopDuration(); renderLayerTree(); renderInspector(); requestRender();
    showToast('전체 설정을 붙여넣었습니다.', 'success');
  });
  refs.copyMotionButton.addEventListener('click', () => {
    const node = selectedNode(); if (!node || node.type === 'marker') return;
    state.copiedMotion = structuredClone(node.motion);
    refs.pasteMotionButton.disabled = false;
    showToast('움직임 설정만 복사했습니다.', 'success');
  });
  refs.pasteMotionButton.addEventListener('click', () => {
    const node = selectedNode(); if (!node || node.type === 'marker' || !state.copiedMotion) return;
    node.motion = structuredClone(state.copiedMotion);
    normalizeMotion(node);
    updateLoopDuration(); renderLayerTree(); renderInspector(); requestRender();
    showToast('관절과 부모 연결은 유지하고 움직임만 붙여넣었습니다.', 'success');
  });

  refs.selectedJointVisibleInput.addEventListener('change', () => {
    const node = selectedNode(); if (!node || !node.hasJoint) return;
    node.jointVisible = refs.selectedJointVisibleInput.checked;
    if (node.jointVisible) {
      state.showJoints = true;
      refs.showJointsToggle.checked = true;
    }
    renderLayerTree(); renderInspector(); requestRender();
  });

  refs.pivotXInput.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.pivotX = Number(refs.pivotXInput.value) || 0;
    if (!node.hasJoint) node.jointVisible = true;
    node.hasJoint = true; node.jointSourceId = null;
    state.showJoints = true; refs.showJointsToggle.checked = true;
    renderLayerTree(); renderInspector(); requestRender();
  });
  refs.pivotYInput.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.pivotY = Number(refs.pivotYInput.value) || 0;
    if (!node.hasJoint) node.jointVisible = true;
    node.hasJoint = true; node.jointSourceId = null;
    state.showJoints = true; refs.showJointsToggle.checked = true;
    renderLayerTree(); renderInspector(); requestRender();
  });
  refs.placeJointButton.addEventListener('click', beginJointPlacement);
  refs.centerJointButton.addEventListener('click', () => {
    const node = selectedNode(); if (!node) return;
    node.pivotX = node.width / 2; node.pivotY = node.height / 2; node.hasJoint = true; node.jointVisible = true; node.jointSourceId = null;
    state.showJoints = true; refs.showJointsToggle.checked = true;
    if (node.motion.type === 'none') node.motion.type = 'hinge';
    node.motion.enabled = true;
    renderLayerTree(); renderInspector(); requestRender();
  });
  refs.clearJointButton.addEventListener('click', () => {
    const node = selectedNode(); if (!node) return;
    if (node.jointSourceId) {
      const marker = state.nodeMap.get(node.jointSourceId);
      if (marker) marker.jointTargetId = null;
    }
    node.hasJoint = false; node.jointSourceId = null;
    if (node.motion.type === 'hinge') { node.motion.type = 'none'; node.motion.enabled = false; }
    renderLayerTree(); renderInspector(); updateLoopDuration(); requestRender();
  });

  refs.motionEnabledInput.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.motion.enabled = refs.motionEnabledInput.checked && node.motion.type !== 'none';
    renderLayerTree(); updateLoopDuration(); requestRender();
  });
  refs.motionTypeSelect.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.motion.type = refs.motionTypeSelect.value;
    node.motion.enabled = node.motion.type !== 'none';
    if (node.motion.type === 'hinge' && !node.hasJoint) {
      node.pivotX = node.width / 2; node.pivotY = node.height / 2;
    }
    updateMotionAmplitudeUi(node); renderInspector(); renderLayerTree(); updateLoopDuration(); requestRender();
  });
  refs.motionAmplitudeInput.addEventListener('input', () => {
    const node = selectedNode(); if (!node) return;
    node.motion.amplitude = Number(refs.motionAmplitudeInput.value) || 0;
    updateMotionAmplitudeUi(node); requestRender();
  });
  refs.motionPeriodInput.addEventListener('input', () => {
    const node = selectedNode(); if (!node) return;
    node.motion.period = Number(refs.motionPeriodInput.value) || 2.4;
    refs.motionPeriodOutput.textContent = `${node.motion.period.toFixed(1)}s`;
    updateLoopDuration(); requestRender();
  });
  refs.motionPhaseInput.addEventListener('input', () => {
    const node = selectedNode(); if (!node) return;
    node.motion.phase = Number(refs.motionPhaseInput.value) || 0;
    refs.motionPhaseOutput.textContent = node.motion.phase.toFixed(2);
    requestRender();
  });
  refs.motionEasingSelect.addEventListener('change', () => {
    const node = selectedNode(); if (!node) return;
    node.motion.easing = refs.motionEasingSelect.value;
    requestRender();
  });

  const styleChange = () => { if (state.project) requestRender(); };
  refs.shadowEnabledInput.addEventListener('change', () => {
    if (!state.project) return; state.project.paperStyle.shadowEnabled = refs.shadowEnabledInput.checked; styleChange();
  });
  refs.shadowOpacityInput.addEventListener('input', () => {
    if (!state.project) return; state.project.paperStyle.shadowOpacity = Number(refs.shadowOpacityInput.value) / 100;
    refs.shadowOpacityOutput.textContent = `${refs.shadowOpacityInput.value}%`; styleChange();
  });
  refs.shadowBlurInput.addEventListener('input', () => {
    if (!state.project) return; state.project.paperStyle.shadowBlur = Number(refs.shadowBlurInput.value);
    refs.shadowBlurOutput.textContent = Number(refs.shadowBlurInput.value).toFixed(1); styleChange();
  });
  refs.shadowXInput.addEventListener('change', () => { if (state.project) { state.project.paperStyle.shadowOffsetX = Number(refs.shadowXInput.value) || 0; styleChange(); } });
  refs.shadowYInput.addEventListener('change', () => { if (state.project) { state.project.paperStyle.shadowOffsetY = Number(refs.shadowYInput.value) || 0; styleChange(); } });
  refs.depthGainInput.addEventListener('input', () => {
    if (!state.project) return; state.project.paperStyle.depthGain = Number(refs.depthGainInput.value);
    refs.depthGainOutput.textContent = Number(refs.depthGainInput.value).toFixed(2); styleChange();
  });
  refs.grainInput.addEventListener('input', () => {
    if (!state.project) return; state.project.paperStyle.grain = Number(refs.grainInput.value) / 100;
    refs.grainOutput.textContent = `${Number(refs.grainInput.value).toFixed(1)}%`; styleChange();
  });
  refs.backgroundColorInput.addEventListener('input', () => {
    if (!state.project) return; state.project.paperStyle.backgroundColor = refs.backgroundColorInput.value;
    refs.backgroundColorText.value = refs.backgroundColorInput.value; styleChange();
  });
  refs.backgroundColorText.addEventListener('change', () => {
    if (!state.project || !validHexColor(refs.backgroundColorText.value)) {
      if (state.project) refs.backgroundColorText.value = state.project.paperStyle.backgroundColor;
      return;
    }
    state.project.paperStyle.backgroundColor = refs.backgroundColorText.value;
    refs.backgroundColorInput.value = refs.backgroundColorText.value; styleChange();
  });
  refs.transparentPreviewInput.addEventListener('change', () => {
    if (!state.project) return; state.project.paperStyle.transparent = refs.transparentPreviewInput.checked;
    styleChange();
  });
  refs.resetPaperStyleButton.addEventListener('click', () => {
    if (!state.project) return;
    state.project.paperStyle = { ...DEFAULT_PAPER_STYLE };
    applyProjectStyleToControls(); requestRender();
  });

  $$('input[name="exportFormat"]').forEach(radio => radio.addEventListener('change', updateFormatCards));
  [refs.exportFpsInput, refs.exportDurationInput, refs.exportScaleSelect].forEach(input => input.addEventListener('input', updateExportEstimate));
  refs.exportQualityInput.addEventListener('input', () => { refs.exportQualityOutput.textContent = refs.exportQualityInput.value; });
  refs.exportButton.addEventListener('click', exportProject);

  window.addEventListener('resize', () => { if (state.project) requestAnimationFrame(fitCanvasToView); });
  window.addEventListener('keydown', event => {
    const tag = document.activeElement?.tagName;
    const isEditingField = ['INPUT', 'SELECT', 'TEXTAREA'].includes(tag);
    if (event.key === 'Escape') {
      cancelJointPlacement(true);
      $$('.modal-backdrop').forEach(modal => { if (!modal.hidden) closeModal(modal); });
    }
    if (event.code === 'Space' && !isEditingField && state.project) {
      event.preventDefault();
      refs.playPauseButton.click();
    }
  });
}

window.addEventListener('beforeunload', () => {
  state.objectUrls.forEach(url => URL.revokeObjectURL(url));
});

bindEvents();
updateProjectControls();
updateJointVisibilityControls();
checkServerStatus();
updateFormatCards();
updateExportEstimate();
requestAnimationFrame(animationLoop);
