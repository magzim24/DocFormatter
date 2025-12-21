
import React, { useState, useEffect } from 'react';
import CustomSelect from '../../CustomSelect';
import classes from "./FontSize.module.css";
import arrowIcon from "../../../assets/icons/arrow.svg";
import { useEditor } from '../../../hooks/SuperDocContext';

export default function FontSize({ 
  options = [], 
  defaultValue = "?" 
}) {
  const { currentFontSize, applyFontSize } = useEditor();

  // Локальное состояние только для ввода вручную
  const [localValue, setLocalValue] = useState('');

  // При изменении выделения — подставляем актуальный размер
  useEffect(() => {
    setLocalValue(currentFontSize || '');
  }, [currentFontSize]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      if (val && !isNaN(val) && val !== currentFontSize) {
        applyFontSize(val); // ? сюда теперь приходит просто число: "16"
      }
      e.target.blur();
    }
  };

  const handleChange = (e) => {
    const val = e.target.value.replace(/\D/g, ''); // оставляем только цифры
    setLocalValue(val);
  };

  const handleSelect = (e) => {
    let value = e.target.closest('[data-value]')?.dataset.value
      || e.target.textContent?.trim()
      || e.target.querySelector('.select-item-value-cont')?.textContent;

    if (value) {
      applyFontSize(value);
    }
  };

  return (
    <div className={classes.field_wrapper}>
      <input
        type="text"
        inputMode="numeric"
        placeholder={localValue ? '' : defaultValue}
        value={localValue}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        className={classes.number_input}
      />
      {options?.length > 0 && (
        <CustomSelect
          options={options.map(opt => ({
            ...opt,
            func: handleSelect,
            // чтобы потом легко вытащить значение
            'data-value': opt.title
          }))}
          defaultValue={<img src={arrowIcon} alt="?" />}
        />
      )}
    </div>
  );
}