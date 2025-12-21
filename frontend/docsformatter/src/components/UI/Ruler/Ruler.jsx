// src/components/Ruler/SimpleRuler.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import classes from './Ruler.module.css';
import { useEditor } from '../../../hooks/SuperDocContext';

const PAGE_WIDTH_CM = 21;
const CM_TO_PX = 37.8;

export default function SimpleRuler() {
  const [indicatorPos, setIndicatorPos] = useState(null);
  const { editorRef } = useEditor();

  // Поля страницы
  const [pageLeftMargin, setPageLeftMargin] = useState(3);
  const [pageRightMargin, setPageRightMargin] = useState(2);
  const [pageTopMargin, setPageTopMargin] = useState(2);
  const [pageBottomMargin, setPageBottomMargin] = useState(2);

  // Отступы абзацев (относительно полей)
  const [paragraphLeftIndent, setParagraphLeftIndent] = useState(0);
  const [paragraphFirstLineIndent, setParagraphFirstLineIndent] = useState(0);
  const [paragraphRightIndent, setParagraphRightIndent] = useState(0);

  // Смешанные значения
  const [mixedIndents, setMixedIndents] = useState({
    left: false,
    firstLine: false,
    right: false,
  });

  const [dragging, setDragging] = useState(null);
  const [dragStartX, setDragStartX] = useState(0);
  const [dragStartValue, setDragStartValue] = useState(0);
  const rulerRef = useRef(null);

  const cmToPx = useCallback((cm) => cm * CM_TO_PX, []);
  const pxToCm = useCallback((px) => px / CM_TO_PX, []);
  const snapToQuarter = (cm) => Math.round(cm * 4) / 4;

  // Обновление полей страницы
  const updatePageMargins = useCallback(() => {
    const editorEl = document.querySelector('.editor-element');
    if (!editorEl) return;

    const style = window.getComputedStyle(editorEl);
    const leftMarginCm = pxToCm(parseFloat(style.paddingLeft) || 0);
    const rightMarginCm = pxToCm(parseFloat(style.paddingRight) || 0);

    setPageLeftMargin(leftMarginCm);
    setPageRightMargin(rightMarginCm);

    const header = document.querySelector('.pagination-section-header');
    const footer = document.querySelector('.pagination-section-footer');

    if (header) {
      const hStyle = window.getComputedStyle(header);
      setPageTopMargin(pxToCm(parseFloat(hStyle.height) || 0));
    }

    if (footer) {
      const fStyle = window.getComputedStyle(footer);
      const height = parseFloat(fStyle.height) || 0;
      const marginBottom = parseFloat(fStyle.marginBottom) || 0;
      setPageBottomMargin(pxToCm(height + marginBottom));
    }
  }, [pxToCm]);

  // Обновление отступов абзацев
  // Обновление отступов абзацев (ИСПРАВЛЕННАЯ ВЕРСИЯ)
const updateIndentsFromEditor = useCallback(() => {
  const editor = editorRef.current?.activeEditor;
  if (!editor || !editor.view) return;

  const { state } = editor.view;
  const { from, to, empty } = state.selection;

  const selectedBlocks = [];

  // Собираем блоки в выделении
  state.doc.nodesBetween(from, to, (node, pos) => {
    if (node.isBlock && ['paragraph', 'heading', 'list_item'].includes(node.type.name)) {
      selectedBlocks.push({ node, pos });
    }
    return true;
  });

  // Если выделение пустое — берём блок под курсором (ИСПРАВЛЕНИЕ: безопасно)
  if (selectedBlocks.length === 0 && empty) {
    const $pos = state.doc.resolve(from);
    
    // ИСПРАВЛЕНИЕ: Проверяем, не находимся ли в root (from === 0 или depth === 0)
    if (from === 0 || $pos.depth === 0) {
      // Fallback: берём первый дочерний блок root
      const firstChildPos = 0; // Позиция перед первым ребёнком root
      const firstChild = state.doc.maybeChild(0); // Первый ребёнок root
      if (firstChild && firstChild.isBlock && ['paragraph', 'heading', 'list_item'].includes(firstChild.type.name)) {
        selectedBlocks.push({ node: firstChild, pos: firstChildPos });
      }
    } else {
      // Безопасно получаем родителя без before(depth)
      const parent = $pos.parent;
      const parentOffset = $pos.parentOffset; // Оffset внутри родителя
      const parentPos = $pos.pos - parentOffset; // Позиция начала родителя (безопасно)
      
      if (parent.isBlock && ['paragraph', 'heading', 'list_item'].includes(parent.type.name)) {
        selectedBlocks.push({ node: parent, pos: parentPos });
      }
    }
  }

  if (selectedBlocks.length === 0) {
    // Fallback на дефолтные значения, если ничего не нашли (пустой документ)
    setParagraphLeftIndent(0);
    setParagraphFirstLineIndent(0);
    setParagraphRightIndent(0);
    setMixedIndents({ left: false, firstLine: false, right: false });
    return;
  }

  const leftValues = new Set();
  const firstLineValues = new Set();
  const rightValues = new Set();

  selectedBlocks.forEach(({ pos }) => {
    const domNode = editor.view.nodeDOM(pos);
    if (!domNode) return;

    const style = window.getComputedStyle(domNode);
    const parsePx = (v) => parseFloat(v) || 0;

    const marginLeft = pxToCm(parsePx(style.marginLeft));
    const textIndent = pxToCm(parsePx(style.textIndent));
    const marginRight = pxToCm(parsePx(style.marginRight));

    leftValues.add(Number(marginLeft.toFixed(2)));
    firstLineValues.add(Number(textIndent.toFixed(2)));
    rightValues.add(Number(marginRight.toFixed(2)));
  });

  // Устанавливаем значения только если они одинаковые
  setParagraphLeftIndent(leftValues.size === 1 ? Array.from(leftValues)[0] : 0);
  setParagraphFirstLineIndent(firstLineValues.size === 1 ? Array.from(firstLineValues)[0] : 0);
  setParagraphRightIndent(rightValues.size === 1 ? Array.from(rightValues)[0] : 0);

  setMixedIndents({
    left: leftValues.size > 1,
    firstLine: firstLineValues.size > 1,
    right: rightValues.size > 1,
  });
}, [editorRef, pxToCm]);

  // Применение изменений к редактору
  const applyIndentToSelection = useCallback((type, cmValue) => {
    const editor = editorRef.current?.activeEditor;
    if (!editor || !editor.view) return;

    const { state, dispatch } = editor.view;
    const { from, to } = state.selection;

    let tr = state.tr;
    let changed = false;

    state.doc.nodesBetween(from, to, (node, pos) => {
      if (node.isBlock && ['paragraph', 'heading', 'list_item'].includes(node.type.name)) {
        switch (type) {
          case 'left':
            tr = tr.setNodeAttribute(pos, 'marginLeft', `${cmValue}cm`);
            changed = true;
            break;
          case 'right':
            tr = tr.setNodeAttribute(pos, 'marginRight', `${cmValue}cm`);
            changed = true;
            break;
          case 'firstLine':
            tr = tr.setNodeAttribute(pos, 'textIndent', `${cmValue}cm`);
            changed = true;
            break;
          case 'pageLeftMargin':
            const container = document.querySelector('.editor-element');
            if (container) container.style.paddingLeft = `${cmValue}cm`;
            break;
          case 'pageRightMargin':
            const container2 = document.querySelector('.editor-element');
            if (container2) container2.style.paddingRight = `${cmValue}cm`;
            break;
        }
      }
      return true;
    });

    if (changed && tr.docChanged) {
      dispatch(tr);
    }

    setTimeout(() => {
      updateIndentsFromEditor();
      updatePageMargins();
    }, 0);
  }, [editorRef, updateIndentsFromEditor, updatePageMargins]);

  const handleMouseDown = (type, e) => {
    e.preventDefault();
    e.stopPropagation();

    if (!rulerRef.current) return;

    const rect = rulerRef.current.getBoundingClientRect();
    const startX = e.clientX - rect.left;

    let startValue = 0;
    switch (type) {
      case 'left': startValue = paragraphLeftIndent; break;
      case 'firstLine': startValue = paragraphFirstLineIndent; break;
      case 'right': startValue = paragraphRightIndent; break;
      case 'pageLeftMargin': startValue = pageLeftMargin; break;
      case 'pageRightMargin': startValue = pageRightMargin; break;
    }

    setDragStartX(startX);
    setDragStartValue(startValue);
    setDragging(type);
  };

  const handleMouseMove = useCallback((e) => {
    if (!dragging || !rulerRef.current) return;

    const rect = rulerRef.current.getBoundingClientRect();
    const currentX = e.clientX - rect.left;
    const deltaCm = pxToCm(currentX - dragStartX);

    let newValue = snapToQuarter(Math.max(0, dragStartValue + deltaCm));

    const textAreaLeft = pageLeftMargin;
    const textAreaRight = PAGE_WIDTH_CM - pageRightMargin;
    const textAreaWidth = textAreaRight - textAreaLeft;

    switch (dragging) {
      case 'left':
        const maxLeft = textAreaWidth - paragraphRightIndent - 0.5;
        newValue = Math.min(maxLeft, Math.max(0, newValue));
        setParagraphLeftIndent(newValue);
        break;
      case 'firstLine':
        const minFirst = -paragraphLeftIndent;
        newValue = Math.max(minFirst, newValue);
        setParagraphFirstLineIndent(newValue);
        break;
      case 'right':
        const maxRight = textAreaWidth - paragraphLeftIndent - 0.5;
        newValue = Math.min(maxRight, Math.max(0, newValue));
        setParagraphRightIndent(newValue);
        break;
      case 'pageLeftMargin':
        const maxPageLeft = PAGE_WIDTH_CM - pageRightMargin - 2;
        newValue = Math.min(maxPageLeft, Math.max(0.5, newValue));
        setPageLeftMargin(newValue);
        break;
      case 'pageRightMargin':
        const maxPageRight = PAGE_WIDTH_CM - pageLeftMargin - 2;
        newValue = Math.min(maxPageRight, Math.max(0.5, newValue));
        setPageRightMargin(newValue);
        break;
    }

    setIndicatorPos(e.clientX);
  }, [dragging, dragStartX, dragStartValue, pageLeftMargin, pageRightMargin, paragraphLeftIndent, paragraphRightIndent, pxToCm]);

  const handleMouseUp = useCallback(() => {
    if (!dragging) return;

    switch (dragging) {
      case 'left':
        applyIndentToSelection('left', paragraphLeftIndent);
        break;
      case 'firstLine':
        applyIndentToSelection('firstLine', paragraphFirstLineIndent);
        break;
      case 'right':
        applyIndentToSelection('right', paragraphRightIndent);
        break;
      case 'pageLeftMargin':
        applyIndentToSelection('pageLeftMargin', pageLeftMargin);
        break;
      case 'pageRightMargin':
        applyIndentToSelection('pageRightMargin', pageRightMargin);
        break;
    }

    setDragging(null);
    setIndicatorPos(null);
    setDragStartX(0);
    setDragStartValue(0);
  }, [dragging, paragraphLeftIndent, paragraphFirstLineIndent, paragraphRightIndent, pageLeftMargin, pageRightMargin, applyIndentToSelection]);

  /* useEffect(() => {
    if (dragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'ew-resize';
    }
    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
    };
  }, [dragging, handleMouseMove, handleMouseUp]); */

  useEffect(() => {
    const editor = editorRef.current?.activeEditor;
    if (!editor) return;

    updatePageMargins();
    updateIndentsFromEditor();

    const handleUpdate = () => {
      updatePageMargins();
      updateIndentsFromEditor();
    };

    editor.on('transaction', handleUpdate);
    editor.on('selectionUpdate', handleUpdate);
    window.addEventListener('resize', updatePageMargins);

    return () => {
      editor.off('transaction', handleUpdate);
      editor.off('selectionUpdate', handleUpdate);
      window.removeEventListener('resize', updatePageMargins);
    };
  }, [editorRef.current?.activeEditor, updatePageMargins, updateIndentsFromEditor]);

  // Генерация тиков с обязательными границами полей
  const generateTicks = () => {
    const ticks = [];
    const textAreaLeft = pageLeftMargin;
    const textAreaRight = PAGE_WIDTH_CM - pageRightMargin;

    for (let cm = 0; cm <= PAGE_WIDTH_CM; cm += 0.25) {
      const isInLeftMargin = cm < textAreaLeft;
      const isInRightMargin = cm > textAreaRight;
      const isInMargin = isInLeftMargin || isInRightMargin;

      const isMajor = Math.abs(cm % 1 - 0.5) < 0.01;
      const isMedium = Math.abs(cm % 0.5) < 0.01 && !isMajor;

      let label = null;
      const relativePos = cm - textAreaLeft;

      if (isMajor && !isInRightMargin) {
        if (Math.abs(relativePos) < 0.01) label = '0';
        else if (relativePos > 0) label = Math.round(relativePos);
      }

      ticks.push({ cm, isMajor, isMedium, label, isInMargin, relativePos });
    }

    // Добавляем точные границы полей (если их ещё нет)
    const addBoundary = (boundaryCm, isLeft = true) => {
      if (!ticks.some(t => Math.abs(t.cm - boundaryCm) < 0.01)) {
        const relativePos = boundaryCm - textAreaLeft;
        const label = Math.abs(relativePos) < 0.01 ? '0' : (isLeft ? null : Math.round(relativePos));
        ticks.push({
          cm: boundaryCm,
          isMajor: true,
          isMedium: false,
          label,
          isInMargin: isLeft ? true : false,
          relativePos,
        });
      }
    };

    addBoundary(textAreaLeft, true);
    addBoundary(textAreaRight, false);

    ticks.sort((a, b) => a.cm - b.cm);
    return ticks;
  };

  const ticks = generateTicks();

  // Позиции
  const pageLeftMarginPos = cmToPx(pageLeftMargin);
  const pageRightMarginPos = cmToPx(PAGE_WIDTH_CM - pageRightMargin + 0.25);

  const paragraphLeftIndentPos = cmToPx(pageLeftMargin + paragraphLeftIndent);
  const paragraphFirstLinePos = cmToPx(pageLeftMargin + paragraphLeftIndent + paragraphFirstLineIndent);
  const paragraphRightIndentPos = cmToPx(PAGE_WIDTH_CM - pageRightMargin - paragraphRightIndent);



  const textAreaWidth = PAGE_WIDTH_CM - pageLeftMargin - pageRightMargin;
  const availableTextWidth = textAreaWidth - paragraphLeftIndent - paragraphRightIndent;

  return (
    <div className={classes.ruler_container}>
      <div className={classes.ruler_outer}>
        <div className={classes.ruler} ref={rulerRef}>
          {/* Серые области полей */}
          <div className={`${classes.margin_area} ${classes.margin_area_left}`} style={{ width: cmToPx(pageLeftMargin) }} />
          <div className={`${classes.margin_area} ${classes.margin_area_right}`} style={{ left: pageRightMarginPos, width: cmToPx(pageRightMargin) }} />

          {/* Деления */}
          {ticks.map(({ cm, isMajor, isMedium, label, isInMargin }) => (
            <div
              key={`tick-${cm}`}
              className={isMajor ? classes.tick_major : isMedium ? classes.tick_medium : classes.tick_minor}
              style={{ left: cmToPx(cm) }}
            >
              {label !== null && (
                <span className={`${classes.tick_label} ${isInMargin ? classes.tick_label_margin : ''}`}>
                  {label}
                </span>
              )}
            </div>
          ))}

          {/* Текстовая область */}
          <div className={classes.text_area} style={{ left: pageLeftMarginPos, right: cmToPx(pageRightMargin) }} />

          {/* Индикатор перетаскивания */}
          {indicatorPos !== null && <div className={classes.drag_indicator} style={{ left: indicatorPos }} />}

          {/* Маркеры полей */}
          <div className={`${classes.margin_marker} ${classes.margin_marker_left}`} style={{ left: pageLeftMarginPos }} onMouseDown={(e) => handleMouseDown('pageLeftMargin', e)}  />
          <div className={`${classes.margin_marker} ${classes.margin_marker_right}`} style={{ left: pageRightMarginPos - cmToPx(0.25) }} onMouseDown={(e) => handleMouseDown('pageRightMargin', e)}  />

          {/* Маркеры отступов */}
          <div className={`${classes.indent_marker} ${classes.indent_marker_left}`} style={{ left: paragraphLeftIndentPos }} onMouseDown={(e) => handleMouseDown('left', e)} >
            <div className={classes.triangle_down} />
            {mixedIndents.left && <div className={classes.mixed_indicator}>?</div>}
          </div>

          <div className={`${classes.indent_marker} ${classes.indent_marker_firstline}`} style={{ left: paragraphFirstLinePos }} onMouseDown={(e) => handleMouseDown('firstLine', e)} >
            <div className={classes.triangle_up} />
            {mixedIndents.firstLine && <div className={classes.mixed_indicator}>?</div>}
          </div>

          {/* Объединённый маркер при нулевом отступе первой строки */}
          {Math.abs(paragraphFirstLineIndent) < 0.1 && (
            <div className={classes.combined_marker} style={{ left: paragraphLeftIndentPos }} onMouseDown={(e) => handleMouseDown('left', e)}  />
          )}

          <div className={`${classes.indent_marker} ${classes.indent_marker_right}`} style={{ left: paragraphRightIndentPos }} onMouseDown={(e) => handleMouseDown('right', e)} >
            <div className={classes.triangle_down} />
            {mixedIndents.right && <div className={classes.mixed_indicator}>?</div>}
          </div>
        </div>
      </div>

      <div className={classes.info}>
        <div className={classes.info_row}>
          <span className={classes.info_item}>
            <span className={classes.info_label}>Поля страницы:</span> Л: {pageLeftMargin.toFixed(2)}см • П: {pageRightMargin.toFixed(2)}см • В: {pageTopMargin.toFixed(2)}см • Н: {pageBottomMargin.toFixed(2)}см
          </span>
        </div>
        <div className={classes.info_row}>
          <span className={classes.info_item}>
            <span className={classes.info_label}>Отступы абзаца:</span>{' '}
            {mixedIndents.left ? '[Разные]' : `${paragraphLeftIndent.toFixed(2)}см`} • 
            {mixedIndents.firstLine ? '[Разные]' : `${paragraphFirstLineIndent.toFixed(2)}см`} (1-я строка) • 
            {mixedIndents.right ? '[Разные]' : `${paragraphRightIndent.toFixed(2)}см`}
          </span>
        </div>
      </div>
    </div>
  );
}