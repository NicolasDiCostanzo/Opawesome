import { fabric } from 'fabric';
import { canvasMaxSize, canvasMinSize } from '../constants/constants';
import { createTextBox } from './fonts-helper';

const TEXTBOX_EDGE_MARGIN = 5;

/**
 * Calculate canvas dimensions according to the images aspect ratio and the min and max canvas size defined
 * @param {number} imgWidth
 * @param {number} imgHeight
 * @returns Size of the canvas
 */
function computeCanvasSize(imgWidth, imgHeight) {
  let canvasWidth = imgWidth;
  let canvasHeight = imgHeight;
  const aspectRatio = imgWidth / imgHeight;

  const minSize = canvasMinSize();
  const maxSize = canvasMaxSize();

  if (imgWidth > maxSize || imgHeight > maxSize) {
    if (aspectRatio > 1) {
      canvasWidth = maxSize;
      canvasHeight = maxSize / aspectRatio;
    } else {
      canvasHeight = maxSize;
      canvasWidth = maxSize * aspectRatio;
    }
  } else if (imgWidth < minSize || imgHeight < minSize) {
    if (aspectRatio > 1) {
      canvasWidth = minSize;
      canvasHeight = minSize / aspectRatio;
    } else {
      canvasHeight = minSize;
      canvasWidth = minSize * aspectRatio;
    }
  }
  return { canvasWidth, canvasHeight };
}

function computedTextboxDistanceFromCanvasTopLeft(lastCanvasDimensions, textbox) {
  const lastCanvasWidth = lastCanvasDimensions.width;
  const lastCanvasHeight = lastCanvasDimensions.height;
  const newCanvasWidth = textbox.canvas.width;
  const newCanvasHeight = textbox.canvas.height;

  const leftRatio = textbox.left / lastCanvasWidth;
  const topRatio = textbox.top / lastCanvasHeight;

  let newLeft = leftRatio * newCanvasWidth;
  let newTop = topRatio * newCanvasHeight;

  newLeft = Math.max(0, Math.min(newLeft, newCanvasWidth - textbox.width));
  newTop = Math.max(0, Math.min(newTop, newCanvasHeight - textbox.height));

  return { left: newLeft, top: newTop };
}

/**
 * Reposition textboxes on the canvas when the canvas size changes
 * @param {*} lastCanvasDimensions - The canvas before the size change
 * @param {*} newCanvas - The canvas after the size change
 */
function repositionTextBoxesOnCanvas(lastCanvasDimensions, newCanvas) {
  newCanvas.getObjects().forEach((object) => {
    if (object.type === 'textbox') {
      const textBox = object;
      const textBoxDistanceFromCanvasTopLeft = computedTextboxDistanceFromCanvasTopLeft(lastCanvasDimensions, textBox);
      object.set({
        left: textBoxDistanceFromCanvasTopLeft.left,
        top: textBoxDistanceFromCanvasTopLeft.top,
      });

      object.setCoords();
    }
  });

  newCanvas.renderAll();
}

function applyImageOnCanvas(lastCanvasDimensions, canvas, image) {
  const imgWidth = image.width;
  const imgHeight = image.height;
  const { canvasWidth, canvasHeight } = computeCanvasSize(imgWidth, imgHeight);
  canvas.setWidth(canvasWidth);
  canvas.setHeight(canvasHeight);

  const scaleX = canvasWidth / imgWidth;
  const scaleY = canvasHeight / imgHeight;

  canvas.setBackgroundImage(image, canvas.renderAll.bind(canvas), {
    scaleX,
    scaleY,
  });

  if (lastCanvasDimensions) repositionTextBoxesOnCanvas(lastCanvasDimensions, canvas);
}

export function loadImageToCanvas(url, lastCanvasDimensions, canvas, callback) {
  fabric.Image.fromURL(url, (img) => {
    applyImageOnCanvas(lastCanvasDimensions, canvas, img);
    if (callback) callback();
  }, { crossOrigin: 'anonymous' });

  canvas.renderAll();
}

export function uploadCustomImage(lastCanvasDimensions, canvas, callback) {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = 'image/*';
  input.click();

  input.onchange = (e) => {
    const file = e.target.files[0];
    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target.result;
      img.onload = () => {
        const fabricImage = new fabric.Image(img);
        applyImageOnCanvas(lastCanvasDimensions, canvas, fabricImage);
        if (callback) callback();
      };
    };
    reader.readAsDataURL(file);
  };
}

export function capTextboxWidthToCanvas(textBox, canvas) {
  const maxWidth = canvas.width - 2 * TEXTBOX_EDGE_MARGIN;
  const scale = textBox.path ? Math.min(1, maxWidth / textBox.width) : 1;
  textBox.set('scaleX', scale);
  textBox.set('scaleY', scale);

  if (textBox.path) return;

  textBox.set('splitByGrapheme', false);
  textBox.set('width', Math.min(textBox.width, maxWidth));

  if (textBox.width > maxWidth) {
    textBox.set('splitByGrapheme', true);
    textBox.set('width', maxWidth);
  }
}

export function addTextFieldOnCanvas(canvas, selectedFont) {
  const textBox = createTextBox(selectedFont);
  capTextboxWidthToCanvas(textBox, canvas);
  canvas.add(textBox);
  textBox.centerH();
  textBox.centerV();
  canvas.setActiveObject(textBox);
  canvas.renderAll();
}

const clampToRange = (value, max) => Math.max(0, Math.min(value, max));

function selectionShift(values, size) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  if (max - min > size) return 0;
  if (min < 0) return -min;
  return Math.min(0, size - max);
}

function clampSelectionMembersToCanvas(selection, canvas) {
  const textBoxes = selection.getObjects().filter((object) => object.type === 'textbox');
  if (!textBoxes.length) return;

  const canvasCenters = () => {
    const matrix = selection.calcTransformMatrix();
    return textBoxes.map((textBox) => fabric.util.transformPoint(textBox.getCenterPoint(), matrix));
  };

  let centers = canvasCenters();
  const dx = selectionShift(centers.map((center) => center.x), canvas.width);
  const dy = selectionShift(centers.map((center) => center.y), canvas.height);

  if (dx || dy) {
    selection.set({ left: selection.left + dx, top: selection.top + dy });
    selection.setCoords();
    centers = canvasCenters();
  }

  const inverse = fabric.util.invertTransform(selection.calcTransformMatrix());
  textBoxes.forEach((textBox, index) => {
    const { x, y } = centers[index];
    const clamped = { x: clampToRange(x, canvas.width), y: clampToRange(y, canvas.height) };

    if (clamped.x === x && clamped.y === y) return;

    textBox.setPositionByOrigin(fabric.util.transformPoint(clamped, inverse), 'center', 'center');
    textBox.setCoords();
  });
}

export function clampTextboxCenterToCanvas(target, canvas) {
  if (target.type === 'activeSelection') {
    clampSelectionMembersToCanvas(target, canvas);
    return;
  }

  const center = target.getCenterPoint();
  const x = clampToRange(center.x, canvas.width);
  const y = clampToRange(center.y, canvas.height);

  if (x === center.x && y === center.y) return;

  target.setPositionByOrigin({ x, y }, 'center', 'center');
  target.setCoords();
}

function shiftToFit(start, size, canvasSize) {
  if (size > canvasSize) return 0;
  if (start < 0) return -start;
  return Math.min(0, canvasSize - (start + size));
}

function boundingRectInCanvas(rect, matrix) {
  const corners = [
    { x: rect.left, y: rect.top },
    { x: rect.left + rect.width, y: rect.top },
    { x: rect.left + rect.width, y: rect.top + rect.height },
    { x: rect.left, y: rect.top + rect.height },
  ].map((corner) => fabric.util.transformPoint(corner, matrix));
  return fabric.util.makeBoundingBoxFromPoints(corners);
}

export function pullTextboxInsideCanvas(textBox, canvas) {
  const matrix = textBox.group?.calcTransformMatrix();
  const rect = matrix ? boundingRectInCanvas(textBox.getBoundingRect(), matrix) : textBox.getBoundingRect();
  const dx = shiftToFit(rect.left, rect.width, canvas.width);
  const dy = shiftToFit(rect.top, rect.height, canvas.height);

  if (!dx && !dy) return;

  const shift = matrix ? fabric.util.transformPoint({ x: dx, y: dy }, fabric.util.invertTransform(matrix), true) : { x: dx, y: dy };
  textBox.set({ left: textBox.left + shift.x, top: textBox.top + shift.y });
  textBox.setCoords();
}

export function deleteSelectedTextBoxFromCanvas(canvas) {
  const activeObject = canvas.getActiveObject();
  
  if (!activeObject) return;
  
  if (activeObject.type === 'textbox') {
    canvas.remove(activeObject);
  } else if (activeObject.type === 'activeSelection') {
    const selectedObjects = activeObject.getObjects();
    const textboxesToDelete = selectedObjects.filter((obj) => obj.type === 'textbox');
    
    textboxesToDelete.forEach((textbox) => {
      canvas.remove(textbox);
    });
    
    canvas.discardActiveObject();
  }
  
  canvas.renderAll();
}

// eslint-disable-next-line camelcase
export { computedTextboxDistanceFromCanvasTopLeft as _test_textboxDistanceFromCanvasTopLeft };
