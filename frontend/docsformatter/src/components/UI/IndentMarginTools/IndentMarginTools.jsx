// src/components/UI/IndentMarginTools/IndentMarginTools.jsx
import React, { useEffect, useState, useRef } from 'react';
import classes from './IndentMarginTools.module.css';
import arrowIcon from "../../../assets/icons/arrow.svg";
import indentIcon from "../../../assets/icons/indent.svg"; // иконка отступов/полей
import { useEditor } from '../../../hooks/SuperDocContext';
import { useClickOutside } from '../../../hooks/useClickOutside';

export default function IndentMarginTools() {
  const { 
    currentLeftIndent, currentFirstLineIndent, currentRightIndent,
    currentPageLeftMargin, currentPageRightMargin, currentPageTopMargin, currentPageBottomMargin,
    applyParagraphIndent, applyPageMargin 
  } = useEditor(); // предполагаем, что эти значения есть в контексте

  const [isOpen, setIsOpen] = useState(false);
  const wrapperRef = useRef(null);
  useClickOutside(wrapperRef, () => setIsOpen(false));

  // Локальные значения для редактирования
  const [leftIndent, setLeftIndent] = useState(currentLeftIndent || 0);
  const [firstLineIndent, setFirstLineIndent] = useState(currentFirstLineIndent || 0);
  const [rightIndent, setRightIndent] = useState(currentRightIndent || 0);
  const [pageLeft, setPageLeft] = useState(currentPageLeftMargin || 2);
  const [pageRight, setPageRight] = useState(currentPageRightMargin || 2);
  const [pageTop, setPageTop] = useState(currentPageTopMargin || 2);
  const [pageBottom, setPageBottom] = useState(currentPageBottomMargin || 2);

  // Синхронизация при смене выделения
  useEffect(() => {
    setLeftIndent(currentLeftIndent || 0);
    setFirstLineIndent(currentFirstLineIndent || 0);
    setRightIndent(currentRightIndent || 0);
    setPageLeft(currentPageLeftMargin || 2);
    setPageRight(currentPageRightMargin || 2);
    setPageTop(currentPageTopMargin || 2);
    setPageBottom(currentPageBottomMargin || 2);
  }, [
    currentLeftIndent, currentFirstLineIndent, currentRightIndent,
    currentPageLeftMargin, currentPageRightMargin, currentPageTopMargin, currentPageBottomMargin
  ]);

  const handleApply = () => {
    applyParagraphIndent({ left: leftIndent, firstLine: firstLineIndent, right: rightIndent });
    applyPageMargin({ left: pageLeft, right: pageRight, top: pageTop, bottom: pageBottom });
    setIsOpen(false);
  };

  const snapToQuarter = (value) => Math.round(value * 4) / 4;

  return (
    <div className={classes.wrapper} ref={wrapperRef}>
      <div
        className={classes.trigger}
        onClick={() => setIsOpen(!isOpen)}
      >
        <img src={indentIcon} alt="Отступы и поля" className={classes.main_icon} />
        <img src={arrowIcon} alt="▼" className={classes.arrow} />
      </div>

      {isOpen && (
        <div className={classes.dropdown}>
          <div className={classes.section}>
            <h4 className={classes.section_title}>Отступы абзаца (см)</h4>
            <div className={classes.row}>
              <label>Слева:</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={leftIndent}
                onChange={(e) => setLeftIndent(snapToQuarter(parseFloat(e.target.value) || 0))}
                className={classes.input}
              />
            </div>
            <div className={classes.row}>
              <label>Первая строка:</label>
              <input
                type="number"
                step="0.25"
                value={firstLineIndent}
                onChange={(e) => setFirstLineIndent(snapToQuarter(parseFloat(e.target.value) || 0))}
                className={classes.input}
              />
            </div>
            <div className={classes.row}>
              <label>Справа:</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={rightIndent}
                onChange={(e) => setRightIndent(snapToQuarter(parseFloat(e.target.value) || 0))}
                className={classes.input}
              />
            </div>
          </div>

          <div className={classes.section}>
            <h4 className={classes.section_title}>Поля страницы (см)</h4>
            <div className={classes.row}>
              <label>Левое:</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={pageLeft}
                onChange={(e) => setPageLeft(snapToQuarter(parseFloat(e.target.value) || 2))}
                className={classes.input}
              />
            </div>
            <div className={classes.row}>
              <label>Правое:</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={pageRight}
                onChange={(e) => setPageRight(snapToQuarter(parseFloat(e.target.value) || 2))}
                className={classes.input}
              />
            </div>
            <div className={classes.row}>
              <label>Верхнее:</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={pageTop}
                onChange={(e) => setPageTop(snapToQuarter(parseFloat(e.target.value) || 2))}
                className={classes.input}
              />
            </div>
            <div className={classes.row}>
              <label>Нижнее:</label>
              <input
                type="number"
                step="0.25"
                min="0"
                value={pageBottom}
                onChange={(e) => setPageBottom(snapToQuarter(parseFloat(e.target.value) || 2))}
                className={classes.input}
              />
            </div>
          </div>

          <div className={classes.footer}>
            <button className={classes.apply_btn} onClick={handleApply}>
              Применить
            </button>
          </div>
        </div>
      )}
    </div>
  );
}