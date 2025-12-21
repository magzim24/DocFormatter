// src/components/UI/TextBackgroundColorTools/TextBackgroundColorTools.jsx
import React, { useState, useRef } from 'react';
import classes from './TextBackgroundColorTools.module.css';
import arrowIcon from "../../../assets/icons/arrow.svg";
import fillIcon from "../../../assets/icons/fillIcon.svg";
import { useEditor } from '../../../hooks/SuperDocContext';
import { useClickOutside } from '../../../hooks/useClickOutside';

const colors = [
  // Ряд 1 (тёмные)
  '#000000', '#434343', '#666666', '#999999', '#b7b7b7', '#cccccc', '#d9d9d9', '#efefef', '#f3f3f3', '#ffffff',
  // Ряд 2
  '#980000', '#ff0000', '#ff9900', '#ffff00', '#00ff00', '#00ffff', '#4a86e8', '#0000ff', '#9900ff', '#ff00ff',
  // Ряд 3
  '#e6b8af', '#f4cccc', '#fce5cd', '#fff2cc', '#d9ead3', '#d0e0e3', '#c9daf8', '#cfe2f3', '#d9d2e9', '#ead1dc',
  // Ряд 4
  '#dd7e6b', '#ea9999', '#f9cb9c', '#ffe599', '#b6d7a8', '#a2c4c9', '#a4c2f4', '#9fc5e8', '#b4a7d6', '#d5a6bd',
  // Ряд 5
  '#cc4125', '#e06666', '#f6b26b', '#ffd966', '#93c47d', '#76a5af', '#6d9eeb', '#6fa8dc', '#8e7cc3', '#c27ba0',
  // Ряд 6
  '#a61c00', '#cc0000', '#e69138', '#f1c232', '#6aa84f', '#45818e', '#3c78d8', '#3d85c6', '#674ea7', '#a64d79',
];

export default function TextBackgroundColorTools() {
    const { currentBackgroundColor, applyTextBackgroundColor } = useEditor(); // Предполагаем, что в SuperDocContext есть currentBackgroundColor и applyTextBackgroundColor
    const [isOpen, setIsOpen] = useState(false);

    const wrapperRef = useRef(null);
    useClickOutside(wrapperRef, () => setIsOpen(false));

    // Текущий цвет фона (fallback на белый или прозрачный при mixed или авто)
    const displayColor = /^#[0-9A-F]{6}$/i.test(currentBackgroundColor)
        ? currentBackgroundColor
        : '#FFFFFF';

    
    const handleColorClick = (color) => {
        applyTextBackgroundColor(color);
        setIsOpen(false);
    };

    const handleAuto = () => {
        applyTextBackgroundColor(''); // Удаляем фон
        setIsOpen(false);
    };

    return (
        <div className={classes.wrapper} ref={wrapperRef}>
        <div
            className={classes.trigger}
            onClick={() => setIsOpen(!isOpen)}
        >
            <div className={classes.icon_wrapper}>
                <span className={classes.a_icon}><img style={{ width: "18px", height: "18px" }} src={fillIcon} alt="" /></span>
                <div className={classes.color_bar} style={{ backgroundColor: displayColor }} />
            </div>
            <button className={classes.icon_btn}>
                <img src={arrowIcon} alt="▼" className={classes.arrow} />
            </button>
        </div>

        {isOpen && (
            <div className={classes.dropdown}>
            <div className={classes.palette}>
                {colors.map((color) => (
                <div
                    key={color}
                    className={classes.color_circle_wrapper}
                    onClick={() => handleColorClick(color)}
                    title={color.toUpperCase()}
                >
                    <div
                    className={classes.color_circle}
                    style={{ backgroundColor: color }}
                    />
                </div>
                ))}
            </div>
            </div>
        )}
        </div>
    );
}