import React, { useState, useEffect } from 'react';
import CustomSelect from '../../CustomSelect';
import classes from "./FontFamily.module.css";
import arrowIcon from "../../../assets/icons/arrow.svg";
import { useEditor } from '../../../hooks/SuperDocContext';

export default function FontFamily({ 
  options = [], 
  defaultValue = "?" 
}) {
    const { currentFontFamily, applyFontFamily } = useEditor();

    const [localValue, setLocalValue] = useState('');

    useEffect(() => {
        setLocalValue(currentFontFamily || '');
    }, [currentFontFamily]);

    const handleSelect = (e) => {
        let value = e.target.closest('[data-value]')?.dataset.value
            || e.target.textContent?.trim()
            || e.target.querySelector('.select-item-value-cont')?.textContent;

        if (value) {
            applyFontFamily(value);
        }
    };

    return (
        <div className={classes.field_wrapper}>
            <span 
                className={classes.text_display}
                data-placeholder={defaultValue}
                onMouseDownCapture={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                }}
            >
                {localValue}
            </span>
            {options?.length > 0 && (
                <CustomSelect
                    options={options.map(opt => ({
                        ...opt,
                        func: handleSelect,
                        'data-value': opt.title
                    }))}
                    defaultValue={<img src={arrowIcon} alt="▼" />}
                />
            )}
        </div>
    );
}