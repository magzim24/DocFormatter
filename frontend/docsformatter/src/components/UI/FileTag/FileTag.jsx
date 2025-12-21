// src/components/UI/FileTag/FileTag.jsx (новый компонент для тега файла с крестиком)
import React from 'react';
import classes from './FileTag.module.css';
import closeIcon from "../../../assets/icons/close.svg"; // иконка крестика (добавь в assets)

export default function FileTag({ fileName, onClose }) {
  if (!fileName) return null;

  return (
    <div className={classes.tag}>
      <span className={classes.file_name}>{fileName}</span>
      <img
        src={closeIcon}
        alt="Закрыть"
        className={classes.close_icon}
        onClick={onClose}
      />
    </div>
  );
}