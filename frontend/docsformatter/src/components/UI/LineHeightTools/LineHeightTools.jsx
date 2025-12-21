// src/components/UI/LineHeightTools/LineHeightTools.jsx
import React, { useState, useEffect } from 'react';
import CustomSelect from '../../CustomSelect'; // тот же, что используется в FontSize
import classes from './LineHeightTools.module.css';
import arrowIcon from "../../../assets/icons/lineHeight.svg";
import { useEditor } from '../../../hooks/SuperDocContext';

const defaultOptions = [
  { title: '1.0', value: '1.0' },
  { title: '1.15', value: '1.15' },
  { title: '1.5', value: '1.5' },
  { title: '1.75', value: '1.75' },
  { title: '2.0', value: '2.0' },
  { title: '2.5', value: '2.5' },
  { title: '3.0', value: '3.0' },
];

export default function LineHeightTools({
  options = defaultOptions,
  defaultPlaceholder = '?',
}) {
  const { currentLineHeight, applyLineHeight } = useEditor(); // предполагаем, что в SuperDocContext есть эти значения/функции

  // Локальное значение для ввода вручную
  const [localValue, setLocalValue] = useState('');

  // Синхронизируем с текущим значением из редактора
  useEffect(() => {
    setLocalValue(currentLineHeight || '');
  }, [currentLineHeight]);

  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      const val = e.target.value.trim();
      if (val && !isNaN(val) && val !== currentLineHeight) {
        applyLineHeight(val); // передаём строку, как и в FontSize
      }
      e.target.blur();
    }
  };

  const handleChange = (e) => {
    // Разрешаем цифры и одну точку
    let val = e.target.value.replace(/[^\d.]/g, '');
    // Убираем лишние точки
    const parts = val.split('.');
    if (parts.length > 2) {
      val = parts[0] + '.' + parts.slice(1).join('');
    }
    setLocalValue(val);
  };

  const handleSelect = (e) => {
    let value =
      e.target.closest('[data-value]')?.dataset.value ||
      e.target.textContent?.trim() ||
      e.target.querySelector('.select-item-value-cont')?.textContent;

    if (value) {
      applyLineHeight(value);
    }
  };

  return (
    <div className={classes.field_wrapper}>
      <input
        type="text"
        inputMode="decimal"
        placeholder={localValue ? '' : defaultPlaceholder}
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
            'data-value': opt.value || opt.title,
          }))}
          defaultValue={<img src={arrowIcon} alt="▼" />}
        />
      )}
    </div>
  );
}